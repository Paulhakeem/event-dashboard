import mongoose from "mongoose";

const eventAnnouncementSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "failed", "cancelled"],
      default: "pending",
    },
    recipientsPreparedAt: { type: Date, default: null },
    recipientCount: { type: Number, default: 0 },
    processingAt: { type: Date, default: null },
    nextAttemptAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: "" },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

eventAnnouncementSchema.index({ status: 1, nextAttemptAt: 1 });

export const EventAnnouncement =
  mongoose.models.EventAnnouncement ||
  mongoose.model("EventAnnouncement", eventAnnouncementSchema);
