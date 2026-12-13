import nodemailer from "nodemailer";
import { Event } from "../models/Events.js";
import { EventAnnouncement } from "../models/EventAnnouncement.js";
import { EventAnnouncementDelivery } from "../models/EventAnnouncementDelivery.js";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber.js";
import connectDB from "./mongoose.js";

const RETRY_DELAY_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 100;
const PUBLIC_EVENT_STATUSES = ["upcoming", "ongoing", "live"];

const escapeHtml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export async function enqueueEventAnnouncement(eventId) {
  try {
    await EventAnnouncement.updateOne(
      { event: eventId },
      { $setOnInsert: { event: eventId, status: "pending" } },
      { upsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
}

function createTransporter(config) {
  if (
    !config.smtpHost ||
    !config.smtpPort ||
    !config.emailUsername ||
    !config.emailPass
  ) {
    throw new Error("SMTP is not configured for event announcement email");
  }

  return nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort),
    secure: false,
    auth: { user: config.emailUsername, pass: config.emailPass },
  });
}

async function prepareRecipients(announcement) {
  const operations = [];
  const cursor = NewsletterSubscriber.find({ isSubscribed: true })
    .select("_id email unsubscribeToken")
    .lean()
    .cursor();

  for await (const subscriber of cursor) {
    operations.push({
      updateOne: {
        filter: {
          announcement: announcement._id,
          subscriber: subscriber._id,
        },
        update: {
          $setOnInsert: {
            announcement: announcement._id,
            subscriber: subscriber._id,
            email: subscriber.email,
            unsubscribeToken: subscriber.unsubscribeToken,
            status: "pending",
          },
        },
        upsert: true,
      },
    });

    if (operations.length >= 500) {
      await EventAnnouncementDelivery.bulkWrite(operations, { ordered: false });
      operations.length = 0;
    }
  }

  if (operations.length) {
    await EventAnnouncementDelivery.bulkWrite(operations, { ordered: false });
  }

  announcement.recipientsPreparedAt = new Date();
  announcement.recipientCount = await EventAnnouncementDelivery.countDocuments({
    announcement: announcement._id,
  });
  await announcement.save();
}

async function sendAnnouncementEmail({
  transporter,
  config,
  eventData,
  delivery,
}) {
  const baseUrl = String(
    config.appUrl ||
      config.public?.siteUrl ||
      "https://happitwineventslimited.co.ke",
  ).replace(/\/+$/, "");
  const eventUrl = `${baseUrl}/events/${eventData._id}`;
  const unsubscribeUrl = `${baseUrl}/api/subscribe/unsubscribe?token=${encodeURIComponent(delivery.unsubscribeToken)}`;
  const eventDate = eventData.startDate || eventData.date;
  const dateLabel = eventDate
    ? new Intl.DateTimeFormat("en-KE", {
        dateStyle: "full",
        timeZone: "Africa/Nairobi",
      }).format(new Date(eventDate))
    : "";
  const title = String(eventData.title || "New event").replace(/[\r\n]/g, " ");
  const description = String(eventData.description || "").slice(0, 1000);

  await transporter.sendMail({
    from: `"Happitwin Events" <${config.emailUsername}>`,
    to: delivery.email,
    subject: `New event: ${title}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#13284b">
        <h2>New event on Happitwin Events</h2>
        <h3>${escapeHtml(title)}</h3>
        ${dateLabel ? `<p><strong>When:</strong> ${escapeHtml(dateLabel)} (East Africa Time)</p>` : ""}
        ${eventData.location ? `<p><strong>Where:</strong> ${escapeHtml(eventData.location)}</p>` : ""}
        ${description ? `<p>${escapeHtml(description)}</p>` : ""}
        <p><a href="${escapeHtml(eventUrl)}" style="display:inline-block;padding:12px 18px;background:#13284b;color:#fff;text-decoration:none;border-radius:8px">View event</a></p>
        <p style="font-size:12px;color:#64748b">You received this because you subscribed to Happitwin Events updates or opted in during checkout.</p>
        <p style="font-size:12px;color:#64748b"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from event announcements</a></p>
      </div>
    `,
  });
}

async function cancelDelivery(delivery) {
  delivery.status = "cancelled";
  delivery.processingAt = null;
  await delivery.save();
}

async function dispatchDelivery(announcement, eventData, transporter, config, now) {
  const delivery = await EventAnnouncementDelivery.findOneAndUpdate(
    {
      announcement: announcement._id,
      $or: [
        {
          status: "pending",
          $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
        },
        {
          status: "processing",
          processingAt: { $lte: new Date(now.getTime() - RETRY_DELAY_MS) },
        },
      ],
    },
    { $set: { status: "processing", processingAt: now } },
    { new: true, sort: { createdAt: 1 } },
  );
  if (!delivery) return false;

  const subscriber = await NewsletterSubscriber.findById(delivery.subscriber)
    .select("isSubscribed")
    .lean();
  if (
    !subscriber?.isSubscribed ||
    !PUBLIC_EVENT_STATUSES.includes(eventData.status)
  ) {
    await cancelDelivery(delivery);
    return true;
  }

  try {
    await sendAnnouncementEmail({ transporter, config, eventData, delivery });
    delivery.status = "sent";
    delivery.sentAt = now;
    delivery.lastError = "";
    delivery.nextAttemptAt = null;
  } catch (error) {
    delivery.attempts += 1;
    delivery.lastError = error.message;
    if (delivery.attempts >= MAX_ATTEMPTS) {
      delivery.status = "failed";
      delivery.nextAttemptAt = null;
      console.error("Event announcement delivery failed", {
        deliveryId: String(delivery._id),
        error: error.message,
      });
    } else {
      delivery.status = "pending";
      delivery.nextAttemptAt = new Date(now.getTime() + RETRY_DELAY_MS);
    }
  }
  delivery.processingAt = null;
  await delivery.save();
  return true;
}

async function updateAnnouncementStatus(announcement) {
  const counts = await EventAnnouncementDelivery.aggregate([
    { $match: { announcement: announcement._id } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const totals = Object.fromEntries(counts.map(({ _id, count }) => [_id, count]));
  const remaining = (totals.pending || 0) + (totals.processing || 0);

  if (remaining === 0) {
    announcement.status = (totals.failed || 0) > 0 ? "failed" : "sent";
    announcement.completedAt = new Date();
    announcement.nextAttemptAt = null;
  } else {
    announcement.status = "pending";
    announcement.nextAttemptAt = new Date(Date.now() + RETRY_DELAY_MS);
  }
  announcement.processingAt = null;
  await announcement.save();
}

export async function dispatchDueEventAnnouncements(config, now = new Date()) {
  await connectDB(config);
  let transporter;
  const staleProcessingAt = new Date(now.getTime() - RETRY_DELAY_MS);

  for (let campaignCount = 0; campaignCount < 5; campaignCount += 1) {
    const announcement = await EventAnnouncement.findOneAndUpdate(
      {
        $or: [
          {
            status: "pending",
            $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
          },
          {
            status: "processing",
            processingAt: { $lte: staleProcessingAt },
          },
        ],
      },
      {
        $set: {
          status: "processing",
          processingAt: now,
          nextAttemptAt: null,
        },
        $inc: { attempts: 1 },
      },
      { new: true, sort: { createdAt: 1 } },
    );
    if (!announcement) break;

    try {
      const eventData = await Event.findById(announcement.event).lean();
      if (!eventData || !PUBLIC_EVENT_STATUSES.includes(eventData.status)) {
        announcement.status = "cancelled";
        announcement.completedAt = now;
        announcement.processingAt = null;
        await announcement.save();
        await EventAnnouncementDelivery.updateMany(
          { announcement: announcement._id, status: { $in: ["pending", "processing"] } },
          { $set: { status: "cancelled", processingAt: null } },
        );
        continue;
      }

      if (!announcement.recipientsPreparedAt) {
        await prepareRecipients(announcement);
      }

      if (announcement.recipientCount > 0) {
        transporter ||= createTransporter(config);
        for (let count = 0; count < BATCH_SIZE; count += 1) {
          const processed = await dispatchDelivery(
            announcement,
            eventData,
            transporter,
            config,
            now,
          );
          if (!processed) break;
        }
      }

      await updateAnnouncementStatus(announcement);
    } catch (error) {
      announcement.status = "pending";
      announcement.processingAt = null;
      announcement.nextAttemptAt = new Date(now.getTime() + RETRY_DELAY_MS);
      announcement.lastError = error.message;
      await announcement.save();
      console.error("Unable to process event announcement", {
        announcementId: String(announcement._id),
        error: error.message,
      });
    }
  }
}
