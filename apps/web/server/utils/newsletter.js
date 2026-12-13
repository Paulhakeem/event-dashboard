import { randomBytes } from "node:crypto";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber.js";

export async function subscribeToEventUpdates(email, consentSource) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Cannot subscribe an invalid email address.");
  }
  if (!["newsletter", "ticket_buyer"].includes(consentSource)) {
    throw new Error("A valid subscription consent source is required.");
  }

  const now = new Date();
  const update = {
    $set: {
      isSubscribed: true,
      consentSource,
      subscribedAt: now,
      unsubscribedAt: null,
    },
    $setOnInsert: {
      email: normalizedEmail,
      unsubscribeToken: randomBytes(32).toString("hex"),
    },
  };
  try {
    return await NewsletterSubscriber.findOneAndUpdate(
      { email: normalizedEmail },
      update,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;

    return NewsletterSubscriber.findOneAndUpdate(
      { email: normalizedEmail },
      update,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
}
