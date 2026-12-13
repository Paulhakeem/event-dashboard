import mongoose from "mongoose";

const pendingPaymentSchema = new mongoose.Schema(
  {
    CheckoutRequestID: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    firstName: { type: String },
    lastName: { type: String },
    userEmail: { type: String, required: true },
    eventUpdatesOptIn: { type: Boolean, default: false },
    phone: { type: String, required: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    eventName: { type: String, required: true },
    ticketType: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    tickets: [
      {
        ticketType: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        amount: { type: Number, required: true },
        _id: false,
      },
    ],
    attendees: [
      {
        ticketType: { type: String, required: true },
        attendeeName: { type: String, required: true, maxlength: 100 },
        companionName: { type: String, default: "", maxlength: 100 },
        _id: false,
      },
    ],
    amount: { type: Number, required: true },
    payheroReference: { type: String },
    status: {
      type: String,
      enum: ["pending", "confirmed", "claimed", "failed", "mismatch"],
      default: "pending",
    },
    callbackAmount: { type: Number },
    resultCode: { type: Number },
    resultDesc: { type: String },
    mpesaReceiptNumber: { type: String },
    transactionId: { type: String },
    verifiedAt: { type: Date },
    claimedAt: { type: Date },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true },
);

pendingPaymentSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PendingPayment =
  mongoose.models.PendingPayment ||
  mongoose.model("PendingPayment", pendingPaymentSchema);