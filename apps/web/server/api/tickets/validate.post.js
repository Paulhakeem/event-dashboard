import mongoose from "mongoose";
import connectDB from "../../utils/mongoose.js";
import { Ticket } from "../../models/Ticket.js";
import { Event, getEventStartEnd } from "../../models/Events.js";
import { requireAuth } from "../../utils/requireAuth.js";

const extractTicketCode = (value) => {
  const text = String(value || "").trim();
  if (!text) return "";
  const match = /TKT-[A-Z0-9]+/i.exec(text);
  return match ? match[0].toUpperCase() : text;
};

const resolveHolderName = (ticket) => {
  const parts = [ticket?.firstName, ticket?.lastName].filter(Boolean);
  return (
    String(ticket?.holderName || ticket?.name || "").trim() ||
    parts.join(" ").trim() ||
    [ticket?.userId?.firstName, ticket?.userId?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    String(ticket?.userEmail || "").trim() ||
    "Guest"
  );
};

export default defineEventHandler(async (event) => {
  const scanner = await requireAuth(event);
  if (!scanner || !["admin", "organiser"].includes(scanner.role)) {
    throw createError({
      statusCode: 403,
      statusMessage: "Staff access required",
    });
  }
  const body = await readBody(event);
  const ticketCode = extractTicketCode(body?.ticketCode);
  const eventId = body?.eventId;

  await connectDB();

  if (!ticketCode) {
    throw createError({
      statusCode: 400,
      statusMessage: "Ticket code is required",
    });
  }
  if (!mongoose.isValidObjectId(eventId)) {
    throw createError({ statusCode: 400, statusMessage: "Invalid event id" });
  }

  const eventFilter = { _id: eventId };
  if (scanner.role === "organiser") eventFilter.createdBy = scanner.id;
  const ticketEvent = await Event.findOne(eventFilter)
    .select("title date startDate endDate startTime endTime")
    .lean();
  if (!ticketEvent) {
    throw createError({
      statusCode: scanner.role === "organiser" ? 403 : 404,
      statusMessage:
        scanner.role === "organiser"
          ? "You can only scan tickets for your own events."
          : "Event not found",
    });
  }

  const existingTicket = await Ticket.findOne({
    ticketCode,
    eventId: ticketEvent._id,
  });
  if (!existingTicket) {
    throw createError({
      statusCode: 404,
      statusMessage: "Invalid ticket for the selected event",
    });
  }

  const ticketQuantity = Math.max(1, Number(existingTicket.quantity) || 1);
  const usedQuantity = Number(existingTicket.usedQuantity) || 0;

  if (
    existingTicket.used ||
    usedQuantity >= ticketQuantity ||
    existingTicket.status !== "active"
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: existingTicket.used || usedQuantity >= ticketQuantity
        ? "Ticket already used; ticket is inactive"
        : "Ticket is not active",
    });
  }

  const eventWindow = getEventStartEnd(ticketEvent);
  if (!eventWindow || eventWindow.end < new Date()) {
    await Ticket.updateOne(
      { _id: existingTicket._id, status: "active" },
      { $set: { status: "inactive" } },
    );
    throw createError({
      statusCode: 400,
      statusMessage: "Event has expired; ticket is inactive",
    });
  }

  const ticket = await Ticket.findOneAndUpdate(
    {
      _id: existingTicket._id,
      eventId: ticketEvent._id,
      used: false,
      status: "active",
      $expr: {
        $lt: [
          { $ifNull: ["$usedQuantity", 0] },
          { $ifNull: ["$quantity", 1] },
        ],
      },
    },
    [
      {
        $set: {
          usedQuantity: { $add: [{ $ifNull: ["$usedQuantity", 0] }, 1] },
          usedAt: new Date(),
        },
      },
      {
        $set: {
          used: {
            $gte: [
              "$usedQuantity",
              { $ifNull: ["$quantity", 1] },
            ],
          },
          status: {
            $cond: [
              { $gte: ["$usedQuantity", { $ifNull: ["$quantity", 1] }] },
              "inactive",
              "active",
            ],
          },
        },
      },
    ],
    { new: true },
  ).populate("userId", "firstName lastName");

  if (!ticket) {
    throw createError({
      statusCode: 400,
      statusMessage: "Ticket already used; ticket is inactive",
    });
  }

  return {
    message: "Ticket valid ✅ Entry allowed",
    ticket: {
      ticketCode: ticket.ticketCode,
      userName: resolveHolderName(ticket),
      companionName: ticket.companionName || "",
      eventName: ticket.eventName || ticketEvent.title,
      ticketType: ticket.ticketType,
      quantity: ticket.quantity || 1,
      usedQuantity: ticket.usedQuantity || 0,
      entriesRemaining: (ticket.quantity || 1) - (ticket.usedQuantity || 0),
      usedAt: ticket.usedAt,
    },
  };
});
