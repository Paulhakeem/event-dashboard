import mongoose from "mongoose";
const TicketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true },
    eventName: { type: String, required: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    userEmail: { type: String, required: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    firstName: { type: String },
    lastName: { type: String },
    holderName: { type: String },
    companionName: { type: String, default: "" },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TotalBooking",
      required: true,
    },
    ticketType: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    amount: { type: Number, required: true },
    used: { type: Boolean, default: false },
    usedQuantity: { type: Number, default: 0, min: 0 },
    usedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },

  { timestamps: true },
);
export const Ticket =
  mongoose.models.Ticket || mongoose.model("Ticket", TicketSchema);
