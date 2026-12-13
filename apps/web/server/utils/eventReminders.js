import nodemailer from "nodemailer";
import { Event } from "../models/Events.js";
import { EventReminder } from "../models/EventReminder.js";
import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";
import connectDB from "./mongoose.js";

const REMINDER_LEAD_MS = 60 * 60 * 1000;
const RETRY_DELAY_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function getEventStartAt(event) {
  const dateValue = event?.startDate || event?.date;
  if (!dateValue) return null;

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;

  const timeValue = String(event.startTime || "").trim();
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(timeValue);
  if (timeValue && !timeMatch) return null;
  const hours = timeMatch ? Number(timeMatch[1]) : 0;
  const minutes = timeMatch ? Number(timeMatch[2]) : 0;
  if (hours > 23 || minutes > 59) return null;

  // Event dates and times are entered in Kenya local time; persist the reminder
  // instant as UTC so scheduler behavior does not depend on the host timezone.
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      hours,
      minutes,
    ) -
      3 * 60 * 60 * 1000,
  );
}

const escapeHtml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

async function sendReminderEmail(user, event, startAt, config) {
  if (
    !config.smtpHost ||
    !config.smtpPort ||
    !config.emailUsername ||
    !config.emailPass
  ) {
    throw new Error("SMTP is not configured for event reminder email");
  }

  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort),
    secure: false,
    auth: {
      user: config.emailUsername,
      pass: config.emailPass,
    },
  });
  const eventUrl = `${String(
    config.appUrl ||
      config.public?.siteUrl ||
      "https://happitwineventslimited.co.ke",
  ).replace(/\/$/, "")}/events/${event._id}`;
  const dateLabel = new Intl.DateTimeFormat("en-KE", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(startAt);

  await transporter.sendMail({
    from: `"Happitwin Events" <${config.emailUsername}>`,
    to: user.email,
    subject: `Reminder: ${String(event.title).replace(/[\r\n]/g, " ")} starts in about an hour`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#13284b">
        <h2>Your event is coming up</h2>
        <p>This is a reminder that <strong>${escapeHtml(event.title)}</strong> starts in about an hour.</p>
        <p><strong>When:</strong> ${escapeHtml(dateLabel)} (East Africa Time)</p>
        <p><strong>Where:</strong> ${escapeHtml(event.location)}</p>
        <p><a href="${escapeHtml(eventUrl)}" style="display:inline-block;padding:12px 18px;background:#13284b;color:#fff;text-decoration:none;border-radius:8px">View event</a></p>
      </div>
    `,
  });
}

async function cancelReminder(reminder) {
  reminder.status = "cancelled";
  reminder.processingAt = null;
  await reminder.save();
}

async function deliverReminder(reminder, config, now) {
  const [user, event] = await Promise.all([
    User.findById(reminder.user).select("email favoriteEvents").lean(),
    Event.findById(reminder.event).lean(),
  ]);
  if (
    !user ||
    !event ||
    !user.favoriteEvents?.some(
      (favoriteId) => String(favoriteId) === String(event._id),
    ) ||
    ["pending", "cancelled", "inactive", "archived", "completed"].includes(
      event.status,
    )
  ) {
    await cancelReminder(reminder);
    return;
  }

  const startAt = getEventStartAt(event);
  if (!startAt || startAt <= now) {
    await cancelReminder(reminder);
    return;
  }

  const remindAt = new Date(startAt.getTime() - REMINDER_LEAD_MS);
  if (remindAt > now) {
    reminder.remindAt = remindAt;
    reminder.status = "pending";
    reminder.processingAt = null;
    await reminder.save();
    return;
  }

  const failures = [];

  if (!reminder.inAppSentAt) {
    try {
      await Notification.findOneAndUpdate(
        { eventReminder: reminder._id },
        {
          $setOnInsert: {
            title: "Your saved event is coming up",
            message: `${event.title} starts in about an hour at ${event.location}.`,
            recipientRole: "user",
            recipientUser: user._id,
            event: event._id,
            eventReminder: reminder._id,
            meta: { type: "event_reminder" },
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      reminder.inAppSentAt = now;
    } catch (error) {
      failures.push(`In-app notification: ${error.message}`);
    }
  }

  if (!reminder.emailSentAt) {
    try {
      await sendReminderEmail(user, event, startAt, config);
      reminder.emailSentAt = now;
    } catch (error) {
      failures.push(`Email: ${error.message}`);
    }
  }

  reminder.processingAt = null;
  if (!failures.length) {
    reminder.status = "sent";
    reminder.sentAt = now;
    reminder.lastError = "";
    reminder.nextAttemptAt = null;
  } else {
    reminder.attempts += 1;
    reminder.lastError = failures.join("; ");
    if (
      reminder.attempts >= MAX_ATTEMPTS ||
      startAt <= new Date(now.getTime() + RETRY_DELAY_MS)
    ) {
      reminder.status = "failed";
      reminder.nextAttemptAt = null;
      console.error("Event reminder delivery failed", {
        reminderId: String(reminder._id),
        error: reminder.lastError,
      });
    } else {
      reminder.status = "pending";
      reminder.nextAttemptAt = new Date(now.getTime() + RETRY_DELAY_MS);
    }
  }
  await reminder.save();
}

export async function dispatchDueEventReminders(config, now = new Date()) {
  await connectDB(config);

  const staleProcessingAt = new Date(now.getTime() - 5 * 60 * 1000);
  for (let count = 0; count < 25; count += 1) {
    const reminder = await EventReminder.findOneAndUpdate(
      {
        $or: [
          {
            status: "pending",
            remindAt: { $lte: now },
            $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
          },
          {
            status: "processing",
            processingAt: { $lte: staleProcessingAt },
          },
        ],
      },
      { $set: { status: "processing", processingAt: now } },
      { new: true, sort: { remindAt: 1 } },
    );
    if (!reminder) break;

    try {
      await deliverReminder(reminder, config, now);
    } catch (error) {
      console.error("Unable to process event reminder", {
        reminderId: String(reminder._id),
        error: error.message,
      });
      reminder.status = "pending";
      reminder.processingAt = null;
      reminder.attempts += 1;
      reminder.lastError = error.message;
      reminder.nextAttemptAt = new Date(now.getTime() + RETRY_DELAY_MS);
      if (reminder.attempts >= MAX_ATTEMPTS) reminder.status = "failed";
      await reminder.save();
    }
  }
}
