import connectDB from "~~/server/utils/mongoose.js";
import { EventReminder } from "~~/server/models/EventReminder.js";
import { User } from "~~/server/models/User.js";
import { requireAuth } from "~~/server/utils/requireAuth.js";

export default defineEventHandler(async (event) => {
  await connectDB();
  const authUser = await requireAuth(event);
  if (authUser.role !== "user") {
    throw createError({
      statusCode: 403,
      statusMessage: "Only users can view event reminders",
    });
  }

  const user = await User.findById(authUser.id).select("favoriteEvents").lean();
  const reminders = await EventReminder.find({
    user: authUser.id,
    event: { $in: user?.favoriteEvents || [] },
    status: { $in: ["pending", "processing", "sent", "failed"] },
  })
    .select("event status remindAt sentAt inAppSentAt emailSentAt")
    .lean();

  return {
    success: true,
    reminders: reminders.map((reminder) => ({
      eventId: String(reminder.event),
      status: reminder.status,
      remindAt: reminder.remindAt,
      sentAt: reminder.sentAt,
      inAppSentAt: reminder.inAppSentAt,
      emailSentAt: reminder.emailSentAt,
    })),
  };
});
