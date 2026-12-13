import { EventAnnouncement } from "../models/EventAnnouncement.js";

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
