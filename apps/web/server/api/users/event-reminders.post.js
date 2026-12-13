import mongoose from "mongoose";
import connectDB from "~~/server/utils/mongoose.js";
import { Event } from "~~/server/models/Events.js";
import { EventReminder } from "~~/server/models/EventReminder.js";
import { User } from "~~/server/models/User.js";
import { requireAuth } from "~~/server/utils/requireAuth.js";
import { getEventStartAt } from "~~/server/utils/eventReminders.js";

const REMINDER_LEAD_MS = 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
  await connectDB();
  const authUser = await requireAuth(event);
  if (authUser.role !== "user") {
    throw createError({
      statusCode: 403,
      statusMessage: "Only users can manage event reminders",
    });
  }

  const body = await readBody(event);
  const eventId = body?.eventId;
  const enabled = body?.enabled;
  if (!mongoose.isValidObjectId(eventId) || typeof enabled !== "boolean") {
    throw createError({
      statusCode: 400,
      statusMessage: "A valid event and reminder setting are required",
    });
  }

  const user = await User.findById(authUser.id).select("favoriteEvents");
  if (!user) {
    throw createError({ statusCode: 404, statusMessage: "User not found" });
  }
  const isSaved = user.favoriteEvents.some(
    (favoriteId) => String(favoriteId) === String(eventId),
  );
  if (enabled && !isSaved) {
    throw createError({
      statusCode: 400,
      statusMessage: "Save this event before setting a reminder",
    });
  }

  if (!enabled) {
    await EventReminder.updateOne(
      { user: user._id, event: eventId },
      { $set: { status: "cancelled", processingAt: null } },
    );
    return { success: true, enabled: false };
  }

  const savedEvent = await Event.findById(eventId).lean();
  if (!savedEvent) {
    throw createError({ statusCode: 404, statusMessage: "Event not found" });
  }
  if (
    ["pending", "cancelled", "inactive", "archived", "completed"].includes(
      savedEvent.status,
    )
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "Reminders are only available for upcoming events",
    });
  }

  const startAt = getEventStartAt(savedEvent);
  if (!startAt) {
    throw createError({
      statusCode: 400,
      statusMessage: "This event does not have a valid start time",
    });
  }
  const remindAt = new Date(startAt.getTime() - REMINDER_LEAD_MS);
  if (remindAt <= new Date()) {
    throw createError({
      statusCode: 400,
      statusMessage: "The reminder time has passed; reminders are set one hour before an event",
    });
  }

  const reminder = await EventReminder.findOneAndUpdate(
    { user: user._id, event: eventId },
    {
      $set: {
        remindAt,
        status: "pending",
        deliveryChannels: ["email", "inApp"],
        inAppSentAt: null,
        emailSentAt: null,
        sentAt: null,
        processingAt: null,
        nextAttemptAt: null,
        attempts: 0,
        lastError: "",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return {
    success: true,
    enabled: true,
    reminder: {
      eventId: String(reminder.event),
      status: reminder.status,
      remindAt: reminder.remindAt,
      sentAt: reminder.sentAt,
    },
  };
});
