import connectDB from "../../utils/mongoose.js";
import { subscribeToEventUpdates } from "../../utils/newsletter.js";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const email = String(body?.email || "").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Enter a valid email address.",
    });
  }

  await connectDB();
  await subscribeToEventUpdates(email, "newsletter");

  return {
    success: true,
    message: "You are subscribed to new event announcements.",
  };
});
