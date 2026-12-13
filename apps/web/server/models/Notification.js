import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    recipientRole: {
      type: String,
      enum: ["admin", "organiser", "user"],
      default: "admin",
    },
    recipientUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
    eventReminder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EventReminder",
    },
    read: { type: Boolean, default: false },
    meta: { type: Object },
  },
  { timestamps: true },
);

notificationSchema.index({ eventReminder: 1 }, { unique: true, sparse: true });

export const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);
