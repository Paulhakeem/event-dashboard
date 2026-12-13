import mongoose from "mongoose";

const eventAnnouncementDeliverySchema = new mongoose.Schema(
  {
    announcement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EventAnnouncement",
      required: true,
    },
    subscriber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NewsletterSubscriber",
      required: true,
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    unsubscribeToken: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "failed", "cancelled"],
      default: "pending",
    },
    processingAt: { type: Date, default: null },
    nextAttemptAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: "" },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

eventAnnouncementDeliverySchema.index(
  { announcement: 1, subscriber: 1 },
  { unique: true },
);
eventAnnouncementDeliverySchema.index({ announcement: 1, status: 1 });

export const EventAnnouncementDelivery =
  mongoose.models.EventAnnouncementDelivery ||
  mongoose.model("EventAnnouncementDelivery", eventAnnouncementDeliverySchema);
