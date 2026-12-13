import mongoose from "mongoose";

const eventReminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    remindAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "cancelled", "failed"],
      default: "pending",
    },
    deliveryChannels: {
      type: [String],
      enum: ["email", "inApp"],
      default: ["email", "inApp"],
    },
    inAppSentAt: { type: Date, default: null },
    emailSentAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    processingAt: { type: Date, default: null },
    nextAttemptAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: "" },
  },
  { timestamps: true },
);

eventReminderSchema.index({ user: 1, event: 1 }, { unique: true });
eventReminderSchema.index({ status: 1, remindAt: 1 });

export const EventReminder =
  mongoose.models.EventReminder ||
  mongoose.model("EventReminder", eventReminderSchema);
