import connectDB from "../../utils/mongoose.js";
import axios from "axios";
import { TotalBooking } from "~~/server/models/totalBooking";
import { User } from "~~/server/models/User";
import { Event } from "~~/server/models/Events";
import { PendingPayment } from "~~/server/models/PendingPayment";
import { subscribeToEventUpdates } from "~~/server/utils/newsletter.js";
import nodemailer from "nodemailer";
import { Ticket } from "~~/server/models/Ticket";
import { generateTicketCode } from "~~/server/utils/generateTicketCode";
import PDFDocument from "pdfkit";
import QRCode from "qrcode"; // npm install qrcode
import { Notification } from "../../models/Notification";
import { getOptionalAuth } from "../../utils/requireAuth.js";
import { parseBody } from "../../utils/parseBody.js";

function bookingEmailTemplate({ preheader, eyebrow, heading, greeting, message, note }) {
  return `
    <!doctype html>
    <html lang="en">
      <body style="margin:0;padding:0;background:#eef2f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
        <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td align="center" style="padding:32px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 12px 32px rgba(19,40,75,0.12);">
                <tr>
                  <td style="background:#13284b;background:linear-gradient(135deg,#13284b 0%,#1e3a6b 100%);padding:30px 36px;text-align:center;">
                    <p style="margin:0;color:#f6c66f;font-size:12px;font-weight:700;letter-spacing:4px;">HAPPITWIN</p>
                    <p style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:1px;">EVENTS</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:40px 36px 28px;background:#ffffff;">
                    <p style="margin:0 0 10px;color:#b7791f;font-size:11px;font-weight:700;letter-spacing:2px;">${eyebrow}</p>
                    <h1 style="margin:0 0 20px;color:#13284b;font-size:28px;line-height:1.25;">${heading}</h1>
                    ${greeting ? `<p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.6;">${greeting}</p>` : ""}
                    <p style="margin:0 0 18px;color:#4b5563;font-size:15px;line-height:1.7;">${message}</p>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="background:#fff8e8;border-left:4px solid #d99a2b;border-radius:10px;padding:16px 18px;">
                          <p style="margin:0;color:#6b4a10;font-size:13px;line-height:1.6;">${note}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="background:#f8fafc;padding:20px 36px;text-align:center;color:#94a3b8;font-size:11px;line-height:1.6;">
                    Official communication from Happitwin Events.<br />
                    This message was sent automatically. Please do not reply.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

async function sendBookingEmails({
  config,
  booking,
  eventData,
  userData,
  ticketCount,
  attachments,
}) {
  const delivery = { attendee: false, admins: false, organiser: false };

  if (
    !config.smtpHost ||
    !config.smtpPort ||
    !config.emailUsername ||
    !config.emailPass
  ) {
    console.warn("SMTP is not fully configured; booking emails were not sent.");
    return delivery;
  }

  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort),
    secure: Number(config.smtpPort) === 465,
    auth: { user: config.emailUsername, pass: config.emailPass },
  });
  const from = `"Happitwin Events" <${config.emailUsername}>`;
  const holderName =
    `${userData.firstName || ""} ${userData.lastName || ""}`.trim() ||
    userData.email;
  const passCount = attachments.length;

  if (booking.attendeeEmailSentAt) {
    delivery.attendee = true;
  } else {
    try {
      await transporter.sendMail({
        from,
        to: userData.email,
        subject: `Booking Confirmed – ${eventData.title}`,
        html: bookingEmailTemplate({
          preheader: "Your Happitwin Events booking is confirmed.",
          eyebrow: "OFFICIAL BOOKING CONFIRMATION",
          heading: "You're all set!",
          greeting: `Hi ${holderName},`,
          message: `Your ${ticketCount} ${ticketCount === 1 ? "ticket" : "tickets"} with Happitwin Events ${ticketCount === 1 ? "has" : "have"} been confirmed. Your official ticket PDF${passCount === 1 ? " is" : "s are"} attached to this email.`,
          note: `Keep the attached PDF${passCount === 1 ? "" : "s"} handy. Event details, ticket codes and payment information are all included there, and the QR code${passCount === 1 ? "" : "s"} should be presented at the entrance.`,
        }),
        attachments,
      });
      const sentAt = new Date();
      await TotalBooking.updateOne(
        { _id: booking._id },
        { $set: { attendeeEmailSentAt: sentAt } },
      );
      booking.attendeeEmailSentAt = sentAt;
      delivery.attendee = true;
    } catch (emailError) {
      console.error("Failed to send booking confirmation to attendee:", {
        bookingId: booking._id,
        message: emailError.message,
      });
    }
  }

  if (booking.adminEmailSentAt) {
    delivery.admins = true;
  } else {
    try {
      const admins = await User.find({
        role: "admin",
        email: { $type: "string", $ne: "" },
      })
        .select("email")
        .lean();
      const adminEmails = admins.map((admin) => admin.email).filter(Boolean);

      if (!adminEmails.length) {
        console.error(
          "No admin email recipients are configured for booking notifications.",
          {
            bookingId: booking._id,
          },
        );
      } else {
        await transporter.sendMail({
          from,
          to: adminEmails,
          subject: `New Booking – ${eventData.title}`,
          html: bookingEmailTemplate({
            preheader: "A new booking was recorded on Happitwin Events.",
            eyebrow: "INTERNAL BOOKING NOTIFICATION",
            heading: "New Booking Recorded",
            greeting: "Hello Admin Team,",
            message: `A new booking has been completed on Happitwin Events. The attached ticket PDF${passCount === 1 ? "" : "s"} contain${passCount === 1 ? "s" : ""} the complete booking record.`,
            note: `Please use the attached PDF${passCount === 1 ? "" : "s"} for attendee, event, ticket and payment details. Sensitive booking information is intentionally not repeated in this email.`,
          }),
          attachments,
        });
        const sentAt = new Date();
        await TotalBooking.updateOne(
          { _id: booking._id },
          { $set: { adminEmailSentAt: sentAt } },
        );
        booking.adminEmailSentAt = sentAt;
        delivery.admins = true;
      }
    } catch (emailError) {
      console.error("Failed to send booking notification to admins:", {
        bookingId: booking._id,
        message: emailError.message,
      });
    }
  }

  if (booking.organiserEmailSentAt) {
    delivery.organiser = true;
  } else {
    try {
      // Only email the owner of the event that was booked. Both references
      // point at that event's creator; a mismatch means this booking does not
      // belong to the event's organiser, so no organiser email is sent.
      const eventOrganiserRef =
        eventData.createdBy?._id || eventData.createdBy || null;
      const bookingOrganiserRef =
        booking.organiserId?._id || booking.organiserId || null;

      if (!eventOrganiserRef) {
        console.error(
          "Event has no organiser; skipping organiser booking notification.",
          { bookingId: booking._id, eventId: eventData._id || null },
        );
      } else if (
        bookingOrganiserRef &&
        String(bookingOrganiserRef) !== String(eventOrganiserRef)
      ) {
        console.error(
          "Booking organiser does not match the event organiser; skipping organiser booking notification.",
          {
            bookingId: booking._id,
            eventId: eventData._id || null,
            bookingOrganiserId: bookingOrganiserRef,
            eventOrganiserId: eventOrganiserRef,
          },
        );
      } else {
        const organiser = await User.findById(eventOrganiserRef)
          .select("firstName lastName email")
          .lean();
        const organiserEmail = String(organiser?.email || "").trim();

        if (!organiserEmail) {
          console.error(
            "No organiser email is configured for booking notifications.",
            {
              bookingId: booking._id,
              organiserId: eventOrganiserRef,
            },
          );
        } else {
          const organiserName =
            `${organiser.firstName || ""} ${organiser.lastName || ""}`.trim() ||
            "Organiser";
          await transporter.sendMail({
            from,
            to: organiserEmail,
            subject: `New Booking – ${eventData.title}`,
            html: bookingEmailTemplate({
              preheader: "A new booking was completed for your event.",
              eyebrow: "ORGANISER BOOKING ALERT",
              heading: "New Booking for Your Event",
              greeting: `Hi ${organiserName},`,
              message: `Good news — a new booking has been completed for your event on Happitwin Events. The official ticket PDF${passCount === 1 ? " is" : "s are"} attached.`,
              note: `All attendee, ticket and payment details are included in the attached PDF${passCount === 1 ? "" : "s"}. Keep ${passCount === 1 ? "it" : "them"} for your records.`,
            }),
            attachments,
          });
          const sentAt = new Date();
          await TotalBooking.updateOne(
            { _id: booking._id },
            { $set: { organiserEmailSentAt: sentAt } },
          );
          booking.organiserEmailSentAt = sentAt;
          delivery.organiser = true;
        }
      }
    } catch (emailError) {
      console.error("Failed to send booking notification to organiser:", {
        bookingId: booking._id,
        message: emailError.message,
      });
    }
  }

  return delivery;
}

function getTicketUnitAmount(line, index) {
  const totalAmount = Math.round(Number(line.amount) || 0);
  const quantity = Math.floor(Number(line.quantity) || 0);
  const baseAmount = Math.floor(totalAmount / quantity);
  const remainder = totalAmount % quantity;
  return baseAmount + (index < remainder ? 1 : 0);
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const authUser = await getOptionalAuth(event);

  // Replaces readBody(): proxies/intermediaries that strip or rewrite the
  // Content-Type header make readBody() return {} and every field looks missing.
  const body = await parseBody(event);

  const { reference } = body;

  /* ── BASIC VALIDATION ─────────────────────────────────────── */
  if (typeof reference !== "string" || !reference.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: "A payment reference is required",
    });
  }

  await connectDB();

  /* ── RESOLVE SERVER-BOUND PENDING PAYMENT ─────────────────── */
  let pending = await PendingPayment.findOne({
    CheckoutRequestID: reference.trim(),
  });

  if (!pending) {
    throw createError({
      statusCode: 400,
      statusMessage: "No matching payment found for this account",
    });
  }

  // Logged-in callers must own the payment; guests prove ownership with the
  // email address the STK push was initiated for.
  const requesterEmail = String(
    authUser?.email || body.email || "",
  )
    .trim()
    .toLowerCase();
  const pendingEmail = String(pending.userEmail || "").toLowerCase();

  const ownsPending = authUser
    ? pending.userId
      ? String(pending.userId) === String(authUser.id || authUser._id)
      : pendingEmail === requesterEmail
    : !!requesterEmail && requesterEmail === pendingEmail;

  if (!ownsPending) {
    throw createError({
      statusCode: 400,
      statusMessage: "No matching payment found for this account",
    });
  }

  const pendingId = pending._id;

  if (pending.status === "pending" && pending.payheroReference) {
    const username = config.payheroUsername;
    const password = config.payheroPassword;

    if (username && password) {
      try {
        const authHeader = Buffer.from(`${username}:${password}`).toString(
          "base64",
        );
        const { data: transaction } = await axios.get(
          "https://backend.payhero.co.ke/api/v2/transaction-status",
          {
            params: { reference: pending.payheroReference },
            headers: { Authorization: `Basic ${authHeader}` },
            timeout: 10000,
          },
        );
        const providerStatus = String(transaction?.status || "").toUpperCase();

        if (providerStatus === "SUCCESS") {
          const receivedAmount = Number(
            transaction.amount ?? transaction.Amount ?? pending.amount,
          );
          const isAmountValid =
            Number.isFinite(receivedAmount) &&
            receivedAmount === Number(pending.amount);

          pending = await PendingPayment.findOneAndUpdate(
            { _id: pending._id, status: "pending" },
            {
              $set: {
                status: isAmountValid ? "confirmed" : "mismatch",
                resultCode: isAmountValid ? 0 : -1,
                resultDesc: isAmountValid
                  ? "Payment confirmed."
                  : "Payment amount does not match the expected amount.",
                callbackAmount: receivedAmount,
                transactionId:
                  transaction.provider_reference ||
                  transaction.third_party_reference ||
                  transaction.CheckoutRequestID ||
                  "",
                verifiedAt: new Date(),
              },
            },
            { new: true },
          );

          if (!pending) {
            pending = await PendingPayment.findOne({ _id: pendingId });
          }
        } else if (providerStatus === "FAILED") {
          const resultCode =
            transaction.result_code ??
            transaction.resultCode ??
            transaction.error_code ??
            transaction.errorCode ??
            (transaction.message?.includes("cancel") ? 1032 : undefined) ??
            -1;
          pending = await PendingPayment.findOneAndUpdate(
            { _id: pending._id, status: "pending" },
            {
              $set: {
                status: "failed",
                resultCode: resultCode,
                resultDesc:
                  transaction.message ||
                  transaction.result_description ||
                  transaction.error_message ||
                  "PayHero payment failed.",
                verifiedAt: new Date(),
              },
            },
            { new: true },
          );

          if (!pending) {
            pending = await PendingPayment.findOne({ _id: pendingId });
          }
        }
      } catch (statusError) {
        console.error("Transaction status lookup failed:", {
          reference: pending.CheckoutRequestID,
          status: statusError.response?.status || null,
          message:
            statusError.response?.data?.error_message ||
            statusError.message ||
            "Unknown PayHero status error.",
        });
      }
    }
  }

  if (!pending) {
    throw createError({
      statusCode: 404,
      statusMessage: "Payment record is no longer available.",
    });
  }

  if (pending.status === "failed") {
    const desc = (pending.resultDesc || "").toLowerCase();
    const cancelled = pending.resultCode === 1032;
    const insufficient =
      pending.resultCode === 1 ||
      desc.includes("insufficient") ||
      desc.includes("balance");

    let message = "Payment not successful. Please try again.";
    if (cancelled) {
      message = "STK has been cancelled";
    } else if (insufficient) {
      message =
        "Payment not successful. You do not have enough M-Pesa balance to complete this payment. Top up and try again.";
    } else if (pending.resultCode === 1037) {
      message =
        "Payment failed due to an incorrect M-Pesa PIN. Please try again.";
    }

    throw createError({
      statusCode: 400,
      statusMessage: message,
      data: { final: true },
    });
  }

  if (pending.status === "mismatch") {
    throw createError({
      statusCode: 400,
      statusMessage: "Payment amount mismatch",
      data: { final: true },
    });
  }

  /* ── FIND EVENT ───────────────────────────────────────────── */
  const eventData = await Event.findById(pending.eventId);
  if (!eventData) {
    throw createError({ statusCode: 404, statusMessage: "Event not found" });
  }

  if (
    pending.status !== "claimed" &&
    (eventData.status === "cancelled" || eventData.status === "completed")
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "This event is no longer available for booking",
    });
  }

  /* ── RESOLVE THE TICKET HOLDER ────────────────────────────── */
  // Names captured at checkout are authoritative; the account is only a fallback.
  const holderEmail = pending.userEmail;
  const registeredUser = pending.userId
    ? await User.findById(pending.userId)
    : await User.findOne({ email: holderEmail });
  const accountData = registeredUser?.toObject?.() || registeredUser || {};

  const userData = {
    ...accountData,
    firstName: String(pending.firstName || "").trim() || accountData.firstName || "",
    lastName: String(pending.lastName || "").trim() || accountData.lastName || "",
    email: holderEmail || accountData.email || "",
    _id: accountData._id || null,
  };

  /* ── TICKET LINES & PRICE FROM THE PENDING PAYMENT ─────────*/
  // Never derived from client-supplied ticketType/eventName — the amount was
  // fixed server-side when the STK push was initiated by this user.
  const expectedAmount = pending.amount;

  const eventTicketTypes = Array.isArray(eventData.customTickets)
    ? eventData.customTickets
    : [];

  const ticketLines = (
    Array.isArray(pending.tickets) && pending.tickets.length > 0
      ? pending.tickets
      : [
          {
            ticketType: pending.ticketType,
            quantity: pending.quantity,
            amount: pending.amount,
          },
        ]
  ).map((line) => {
    // pending.tickets may contain Mongoose subdocuments; spreading one does
    // not copy its schema fields, so read the values explicitly.
    const requestedType = String(line.ticketType || "").trim();
    const matchedType = eventTicketTypes.find(
      (ticket) =>
        String(ticket.name || ticket.ticketType || ticket.type || "")
          .trim()
          .toLowerCase() === requestedType.toLowerCase(),
    );

    return {
      ticketType: matchedType
        ? String(
            matchedType.name || matchedType.ticketType || matchedType.type,
          ).trim()
        : requestedType,
      quantity: Number(line.quantity) || 0,
      amount: Number(line.amount) || 0,
    };
  });

  const savedAttendees = Array.isArray(pending.attendees)
    ? pending.attendees.map((attendee) => ({
        ticketType: String(attendee.ticketType || "").trim(),
        attendeeName: String(attendee.attendeeName || "").trim(),
        companionName: String(attendee.companionName || "").trim(),
      }))
    : [];
  const buyerName =
    `${userData.firstName || ""} ${userData.lastName || ""}`.trim() ||
    userData.email;

  if (
    savedAttendees.length > 0 &&
    savedAttendees.length !==
      ticketLines.reduce((sum, line) => sum + line.quantity, 0)
  ) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "Attendee details do not match the confirmed ticket quantity. Please contact support.",
    });
  }

  const attendeeQueues = new Map();
  for (const attendee of savedAttendees) {
    const key = attendee.ticketType.toLowerCase();
    const queue = attendeeQueues.get(key) || [];
    queue.push(attendee);
    attendeeQueues.set(key, queue);
  }

  for (const line of ticketLines) {
    const queue = attendeeQueues.get(line.ticketType.toLowerCase());
    if (savedAttendees.length > 0 && (!queue || queue.length < line.quantity)) {
      throw createError({
        statusCode: 500,
        statusMessage:
          "Attendee details do not match the confirmed ticket types. Please contact support.",
      });
    }

    line.attendees =
      savedAttendees.length > 0
        ? queue.splice(0, line.quantity)
        : Array.from({ length: line.quantity }, () => ({
            ticketType: line.ticketType,
            attendeeName: buyerName,
            companionName: "",
          }));
  }

  if ([...attendeeQueues.values()].some((queue) => queue.length > 0)) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "Attendee details do not match the confirmed ticket types. Please contact support.",
    });
  }

  const ticketCount = ticketLines.reduce(
    (sum, line) => sum + Math.floor(Number(line.quantity) || 0),
    0,
  );

  const ticketSummary = ticketLines
    .map(
      (line) =>
        `${Math.floor(Number(line.quantity) || 0)} × ${line.ticketType}`,
    )
    .join(", ");

  // A confirmed payment must always produce at least one ticket; never save an
  // empty booking or email a confirmation without passes.
  if (ticketCount < 1) {
    throw createError({
      statusCode: 400,
      statusMessage:
        "No tickets were found for this payment. Please contact support.",
      data: { final: true },
    });
  }

  /* ── VERIFY PAYHERO PAYMENT CALLBACK ───────────────────────── */

  // A queued or pending request is not a completed payment.
  // Only the PayHero callback can mark the payment as confirmed.
  if (!["confirmed", "claimed"].includes(pending.status)) {
  if (pending.status === "pending") {
    throw createError({
      statusCode: 409,
      statusMessage:
        "Payment is still being processed. Please wait and try again.",
      data: { final: true },
    });
  }

    if (pending.status === "failed") {
      throw createError({
        statusCode: 400,
        statusMessage:
          pending.resultDesc || "Payment was unsuccessful. Please try again.",
        data: { final: true },
      });
    }

    if (pending.status === "mismatch") {
      throw createError({
        statusCode: 400,
        statusMessage: "Payment amount mismatch. Please contact support.",
        data: { final: true },
      });
    }

    throw createError({
      statusCode: 400,
      statusMessage: "Payment has not been confirmed by PayHero.",
      data: { final: true },
    });
  }

  /* ── VALIDATE THE CONFIRMED AMOUNT ─────────────────────────── */

  const paidAmount = Number(pending.callbackAmount);

  if (
    !Number.isFinite(expectedAmount) ||
    !Number.isFinite(paidAmount) ||
    expectedAmount <= 0 ||
    paidAmount !== expectedAmount
  ) {
    await PendingPayment.updateOne(
      {
        _id: pending._id,
        status: "confirmed",
      },
      {
        $set: {
          status: "mismatch",
          resultDesc:
            "PayHero payment amount does not match the expected booking amount.",
        },
      },
    );

    throw createError({
      statusCode: 400,
      statusMessage: "Payment amount mismatch. Please contact support.",
      data: { final: true },
    });
  }

  /* ── TRANSACTION REFERENCE ─────────────────────────────────── */

  const transactionId =
    pending.mpesaReceiptNumber || pending.transactionId || reference.trim();

  /* ── PREVENT DUPLICATE BOOKINGS ───────────────────────────── */
  const existingBooking = await TotalBooking.findOne({ reference });
  if (existingBooking) {
    if (pending.eventUpdatesOptIn && !existingBooking.eventUpdatesOptIn) {
      existingBooking.eventUpdatesOptIn = true;
      await TotalBooking.updateOne(
        { _id: existingBooking._id, eventUpdatesOptIn: { $ne: true } },
        { $set: { eventUpdatesOptIn: true } },
      );
    }
    if (
      existingBooking.eventUpdatesOptIn &&
      !existingBooking.eventUpdatesSubscriptionProcessedAt
    ) {
      await subscribeToEventUpdates(existingBooking.userEmail, "ticket_buyer");
      const processedAt = new Date();
      await TotalBooking.updateOne(
        {
          _id: existingBooking._id,
          eventUpdatesOptIn: true,
          eventUpdatesSubscriptionProcessedAt: null,
        },
        { $set: { eventUpdatesSubscriptionProcessedAt: processedAt } },
      );
      existingBooking.eventUpdatesSubscriptionProcessedAt = processedAt;
    }

    let savedTickets = await Ticket.find({
      bookingId: existingBooking._id,
    }).sort({ createdAt: 1 });

    // Repair bookings that were saved without their tickets (older versions
    // dropped the ticket line quantities, leaving quantity 0 and no passes).
    // The conditional update also makes the repair safe against concurrent
    // verification retries.
    if (savedTickets.length === 0 && ticketCount > 0) {
      const repairedBooking = await TotalBooking.findOneAndUpdate(
        { _id: existingBooking._id, quantity: { $lt: 1 } },
        {
          $set: {
            quantity: ticketCount,
            ticketType: ticketLines.map((line) => line.ticketType).join(", "),
          },
        },
        { new: true },
      );

      if (repairedBooking) {
        for (const line of ticketLines) {
          const lineCount = Math.floor(Number(line.quantity) || 0);
          if (lineCount < 1) continue;

          for (let index = 0; index < lineCount; index++) {
            let ticketCode;
            let created = false;

            for (let retries = 3; retries > 0; retries--) {
              ticketCode = generateTicketCode();
              const exists = await Ticket.findOne({ ticketCode });
              if (!exists) {
                created = true;
                break;
              }
            }

            if (!created) {
              throw createError({
                statusCode: 500,
                statusMessage: "Failed to generate unique ticket code",
              });
            }

            const attendee = line.attendees[index];
            const nameParts = attendee.attendeeName.split(/\s+/);
            await Ticket.create({
              ticketCode,
              eventName: eventData.title,
              eventId: eventData._id,
              userEmail: userData.email,
              userId: userData._id || null,
              firstName: nameParts.shift() || "",
              lastName: nameParts.join(" "),
              holderName: attendee.attendeeName,
              companionName: attendee.companionName,
              bookingId: existingBooking._id,
              ticketType: line.ticketType,
              quantity: 1,
              amount: getTicketUnitAmount(line, index),
            });
          }
        }
      }

      savedTickets = await Ticket.find({
        bookingId: existingBooking._id,
      }).sort({ createdAt: 1 });

      if (savedTickets.length > 0) {
        existingBooking.quantity = ticketCount;
        existingBooking.ticketType = ticketLines
          .map((line) => line.ticketType)
          .join(", ");
      }
    }

    const emailTickets = [];

    for (const ticket of savedTickets) {
      const ticketHolder =
        ticket.holderName ||
        `${ticket.firstName || userData.firstName || ""} ${ticket.lastName || userData.lastName || ""}`.trim();
      const qrPayload = [
        `Name: ${ticketHolder}`,
        ...(ticket.companionName
          ? [`Second attendee: ${ticket.companionName}`]
          : []),
        `Event: ${eventData.title}`,
        `Ticket type: ${ticket.ticketType}`,
        `Quantity: ${ticket.quantity || 1}`,
        `Ticket code: ${ticket.ticketCode}`,
      ].join("\n");
      const qrBuffer = await QRCode.toBuffer(qrPayload, {
        type: "png",
        width: 200,
        margin: 2,
        errorCorrectionLevel: "L",
        color: { dark: "#000000", light: "#ffffff" },
      });
      const pdfBuffer = await generateTicketPdf({
        eventTitle: eventData.title,
        eventDate: new Date(eventData.date).toDateString(),
        location: eventData.location,
        ticketCode: ticket.ticketCode,
        ticketType: ticket.ticketType,
        quantity: ticket.quantity || 1,
        amount: ticket.amount,
        reference: existingBooking.transactionId || transactionId,
        name: ticket.companionName
          ? `${ticketHolder} & ${ticket.companionName}`
          : ticketHolder,
        email: userData.email,
        qrBuffer,
      });
      emailTickets.push({ ticketCode: ticket.ticketCode, pdfBuffer });
    }

    const attachments = emailTickets.map((ticket) => ({
      filename: `ticket-${ticket.ticketCode}.pdf`,
      content: ticket.pdfBuffer,
      contentType: "application/pdf",
    }));
    const emailDelivery = await sendBookingEmails({
      config,
      booking: existingBooking,
      eventData,
      userData,
      ticketCount,
      attachments,
    });

    return {
      message: "Booking already confirmed",
      booking: existingBooking,
      emailDelivery,
      ticketPdfBase64: emailTickets[0]?.pdfBuffer.toString("base64"),
      ticketPdfs: emailTickets.map((ticket) => ({
        ticketCode: ticket.ticketCode,
        pdfBase64: ticket.pdfBuffer.toString("base64"),
      })),
    };
  }

  if (pending.status === "claimed") {
    throw createError({
      statusCode: 400,
      statusMessage: "Payment was claimed but its booking could not be found.",
      data: { final: true },
    });
  }

  /* ── CLAIM THIS CONFIRMED PAYMENT ONCE ────────────────────── */

  const claimed = await PendingPayment.findOneAndUpdate(
    {
      _id: pending._id,
      status: "confirmed",
    },
    {
      $set: {
        status: "claimed",
        claimedAt: new Date(),
      },
    },
    {
      new: true,
    },
  );

  if (!claimed) {
    throw createError({
      statusCode: 409,
      statusMessage:
        "This payment has already been processed or is being processed.",
    });
  }

  /* ── DECREMENT TICKET QUANTITY ATOMICALLY ─────────────────── */
  const stockByType = new Map();

  for (const line of ticketLines) {
    const quantity = Math.floor(Number(line.quantity) || 0);
    const ticketType = String(line.ticketType || "").trim();

    if (!ticketType || quantity < 1) continue;

    const key = ticketType.toLowerCase();
    const existing = stockByType.get(key);

    if (existing) existing.quantity += quantity;
    else stockByType.set(key, { ticketType, quantity });
  }

  const perTypeStock = [...stockByType.values()].filter((line) =>
    eventTicketTypes.some(
      (ticket) =>
        String(ticket.name || ticket.ticketType || ticket.type || "")
          .trim()
          .toLowerCase() === line.ticketType.toLowerCase(),
    ),
  );

  const availabilityFilters = perTypeStock.map((line) => ({
    customTickets: {
      $elemMatch: {
        name: line.ticketType,
        $or: [
          { availableQuantity: { $gte: line.quantity } },
          { availableQuantity: null, quantity: { $gte: line.quantity } },
        ],
      },
    },
  }));

  const stockUpdate =
    perTypeStock.length > 0
      ? [
          {
            $set: {
              TicketQuantity: { $subtract: ["$TicketQuantity", ticketCount] },
              customTickets: {
                $cond: [
                  { $isArray: "$customTickets" },
                  {
                    $map: {
                      input: "$customTickets",
                      as: "ticket",
                      in: {
                        $mergeObjects: [
                          "$$ticket",
                          {
                            availableQuantity: {
                              $subtract: [
                                {
                                  $ifNull: [
                                    "$$ticket.availableQuantity",
                                    "$$ticket.quantity",
                                  ],
                                },
                                {
                                  $sum: {
                                    $map: {
                                      input: {
                                        $filter: {
                                          input: {
                                            $literal: perTypeStock,
                                          },
                                          as: "stock",
                                          cond: {
                                            $eq: [
                                              {
                                                $toLower: {
                                                  $ifNull: [
                                                    "$$ticket.name",
                                                    "",
                                                  ],
                                                },
                                              },
                                              {
                                                $toLower:
                                                  "$$stock.ticketType",
                                              },
                                            ],
                                          },
                                        },
                                      },
                                      as: "stock",
                                      in: "$$stock.quantity",
                                    },
                                  },
                                },
                              ],
                            },
                          },
                        ],
                      },
                    },
                  },
                  "$customTickets",
                ],
              },
            },
          },
        ]
      : { $inc: { TicketQuantity: -ticketCount } };

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventData._id,
      TicketQuantity: { $gte: ticketCount },
      status: { $nin: ["cancelled", "completed"] },
      ...(availabilityFilters.length ? { $and: availabilityFilters } : {}),
    },
    stockUpdate,
    { new: true },
  );
  if (!updatedEvent) {
    throw createError({ statusCode: 400, statusMessage: "Tickets sold out" });
  }

  /* ── SAVE BOOKING ─────────────────────────────────────────── */
  const booking = await TotalBooking.create({
    eventName: eventData.title,
    userEmail: userData.email,
    eventUpdatesOptIn: pending.eventUpdatesOptIn === true,
    reference,
    status: "success",
    ticketType: ticketLines.map((line) => line.ticketType).join(", "),
    quantity: ticketCount,
    amount: expectedAmount,
    transactionId,
    mpesaReceiptNumber: pending.mpesaReceiptNumber,
    verifiedAt: pending.verifiedAt || new Date(),
    bookedAt: new Date(),
    createdBy: userData._id || null,
    organiserId: eventData.createdBy,
  });

  if (booking.eventUpdatesOptIn) {
    await subscribeToEventUpdates(booking.userEmail, "ticket_buyer");
    const processedAt = new Date();
    await TotalBooking.updateOne(
      { _id: booking._id, eventUpdatesSubscriptionProcessedAt: null },
      { $set: { eventUpdatesSubscriptionProcessedAt: processedAt } },
    );
    booking.eventUpdatesSubscriptionProcessedAt = processedAt;
  }

  /* ── GENERATE ONE UNIQUELY SCANNABLE TICKET PER ATTENDEE ───── */
  const tickets = [];

  for (const line of ticketLines) {
    const lineCount = Math.floor(Number(line.quantity) || 0);
    if (lineCount < 1) continue;

    for (let attendeeIndex = 0; attendeeIndex < lineCount; attendeeIndex++) {
      let ticketCode;
      let created = false;

      for (let retries = 3; retries > 0; retries--) {
        ticketCode = generateTicketCode();
        const exists = await Ticket.findOne({ ticketCode });
        if (!exists) {
          created = true;
          break;
        }
      }

      if (!created) {
        throw createError({
          statusCode: 500,
          statusMessage: "Failed to generate unique ticket code",
        });
      }

      const attendee = line.attendees[attendeeIndex];
      const nameParts = attendee.attendeeName.split(/\s+/);

      await Ticket.create({
        ticketCode,
        eventName: eventData.title,
        eventId: eventData._id,
        userEmail: userData.email,
        userId: userData._id || null,
        firstName: nameParts.shift() || "",
        lastName: nameParts.join(" "),
        holderName: attendee.attendeeName,
        companionName: attendee.companionName,
        bookingId: booking._id,
        ticketType: line.ticketType,
        quantity: 1,
        amount: getTicketUnitAmount(line, attendeeIndex),
      });

      const qrPayload = [
        `Name: ${attendee.attendeeName}`,
        ...(attendee.companionName
          ? [`Second attendee: ${attendee.companionName}`]
          : []),
        `Event: ${eventData.title}`,
        `Ticket type: ${line.ticketType}`,
        `Ticket code: ${ticketCode}`,
      ].join("\n");

      const qrBuffer = await QRCode.toBuffer(qrPayload, {
        type: "png",
        width: 200,
        margin: 2,
        errorCorrectionLevel: "L",
        color: { dark: "#000000", light: "#ffffff" },
      });

      const pdfBuffer = await generateTicketPdf({
        eventTitle: eventData.title,
        eventDate: new Date(eventData.date).toDateString(),
        location: eventData.location,
        ticketCode,
        ticketType: line.ticketType,
        quantity: 1,
        amount: getTicketUnitAmount(line, attendeeIndex),
        reference: transactionId,
        name: attendee.companionName
          ? `${attendee.attendeeName} & ${attendee.companionName}`
          : attendee.attendeeName,
        email: userData.email,
        qrBuffer,
      });

      tickets.push({ ticketCode, pdfBuffer });
    }
  }

  try {
    const bookerName =
      `${userData.firstName || ""} ${userData.lastName || ""}`.trim() ||
      userData.email;

    const notifications = [];

    // Guests have no account to notify; they get their confirmation by email.
    if (userData._id) {
      notifications.push({
        title: "Booking confirmed",
        message: `Your booking for "${eventData.title}" (${ticketSummary}) was confirmed successfully.`,
        recipientUser: userData._id,
        recipientRole: "user",
        event: eventData._id,
        meta: { type: "booking_confirmed", quantity: ticketCount },
        read: false,
      });
    }

    const bookingMeta = {
      type: "booking_created",
      bookerId: userData._id || null,
      bookerName,
      tickets: ticketLines.map((line) => ({
        ticketType: line.ticketType,
        quantity: Math.floor(Number(line.quantity) || 0),
      })),
      quantity: ticketCount,
      amount: expectedAmount,
    };

    notifications.push({
      title: "New event booking",
      message: `${bookerName} booked ${ticketSummary} for "${eventData.title}".`,
      recipientRole: "admin",
      event: eventData._id,
      meta: bookingMeta,
      read: false,
    });

    // Only the organiser who owns the booked event is notified.
    const eventOrganiserId =
      eventData.createdBy?._id || eventData.createdBy || null;

    if (eventOrganiserId) {
      notifications.push({
        title: "New Booking for Your Event",
        message: `${bookerName} booked ${ticketSummary} for "${eventData.title}".`,
        recipientUser: eventOrganiserId,
        recipientRole: "organiser",
        event: eventData._id,
        meta: bookingMeta,
        read: false,
      });
    }

    await Notification.insertMany(notifications);
  } catch (notificationError) {
    console.error("Failed to create booking notification:", notificationError);
  }

  async function generateTicketPdf(details) {
    return new Promise((resolve, reject) => {
      try {
        // Business-card ticket: 3.5 × 2 inches (252 × 144 pt)
        const doc = new PDFDocument({ size: [252, 144], margin: 0 });
        const chunks = [];
        doc.on("data", (c) => chunks.push(c));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        // ── Background ──────────────────────────────────────────
        doc.rect(0, 0, 252, 144).fill("#ffffff");

        // ── Top colour band ──────────────────────────────────────
        doc.rect(0, 0, 252, 32).fill("#9c4e8b");

        // Event title in band
        doc
          .fillColor("#ffffff")
          .font("Helvetica-Bold")
          .fontSize(8)
          .text(details.eventTitle, 8, 7, { width: 236, align: "left" });

        // Date + location in band
        doc
          .font("Helvetica")
          .fontSize(6)
          .fillColor("#f3e8f9")
          .text(`${details.eventDate}  ·  ${details.location}`, 8, 20, {
            width: 236,
            align: "left",
          });

        // ── Tear-off dashed line ─────────────────────────────────
        doc
          .moveTo(0, 32)
          .lineTo(252, 32)
          .dash(3, { space: 4 })
          .strokeColor("#d8b4fe")
          .lineWidth(0.5)
          .stroke();
        if (typeof doc.undash === "function") doc.undash();

        // ── Left body: holder info ───────────────────────────────
        const LX = 8;
        let LY = 40;

        const row = (label, value) => {
          doc
            .font("Helvetica")
            .fontSize(5)
            .fillColor("#6b7280")
            .text(label, LX, LY);
          doc
            .font("Helvetica-Bold")
            .fontSize(6)
            .fillColor("#111827")
            .text(value, LX, LY + 7, { width: 150 });
          LY += 13;
        };

        row("TICKET HOLDER", details.name || "—");
        row("TICKET TYPE", details.ticketType.toUpperCase());
        row("QUANTITY", String(details.quantity || 1));
        row("AMOUNT PAID", `KES ${details.amount}`);
        row("REFERENCE", details.reference);

        // ── Ticket code ──────────────────────────────────────────
        doc.roundedRect(LX, LY, 150, 16, 3).fill("#f1f5f9");
        doc
          .font("Courier-Bold")
          .fontSize(8)
          .fillColor("#9c4e8b")
          .text(details.ticketCode, LX, LY + 6, {
            width: 150,
            align: "center",
          });
        LY += 20;

        // ── QR code (right side) ─────────────────────────────────
        doc.image(details.qrBuffer, 174, 40, { width: 68, height: 68 });

        // "SCAN TO VERIFY" label under QR
        doc
          .font("Helvetica")
          .fontSize(5)
          .fillColor("#6b7280")
          .text("SCAN TO VERIFY", 174, 111, { width: 68, align: "center" });

        // ── Vertical divider between body columns ────────────────
        doc
          .moveTo(168, 36)
          .lineTo(168, 128)
          .dash(2, { space: 3 })
          .strokeColor("#e5e7eb")
          .lineWidth(0.5)
          .stroke();
        if (typeof doc.undash === "function") doc.undash();

        // ── Footer ───────────────────────────────────────────────
        doc.rect(0, 128, 252, 16).fill("#f8fafc");
        doc
          .font("Helvetica")
          .fontSize(5)
          .fillColor("#9ca3af")
          .text(
            "Present this ticket at the entrance · Not transferable · Happitwin Events",
            0,
            133,
            { width: 252, align: "center" },
          );

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  /* ── BUILD ATTACHMENTS FROM GENERATED TICKETS ─────────────── */
  const attachments = tickets.map((t) => ({
    filename: `ticket-${t.ticketCode}.pdf`,
    content: t.pdfBuffer,
    contentType: "application/pdf",
  }));

  const emailDelivery = await sendBookingEmails({
    config,
    booking,
    eventData,
    userData,
    ticketCount,
    attachments,
  });

  /* ── RESPONSE ─────────────────────────────────────────────── */
  return {
    message: "Booking verified and saved successfully",
    booking,
    ticketCount,
    ticketPdfBase64: tickets[0]?.pdfBuffer.toString("base64"),
    ticketPdfs: tickets.map((ticket) => ({
      ticketCode: ticket.ticketCode,
      pdfBase64: ticket.pdfBuffer.toString("base64"),
    })),
    emailDelivery,
  };
});
