import connectDB from "../../utils/mongoose.js";
import { NewsletterSubscriber } from "../../models/NewsletterSubscriber.js";

const responsePage = (heading, message) => `
  <!doctype html>
  <html lang="en">
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${heading} | Happitwin Events</title>
    <body style="margin:0;padding:48px 16px;background:#f3f4f6;font-family:Arial,sans-serif;color:#13284b">
      <main style="max-width:560px;margin:0 auto;padding:32px;background:#fff;border-radius:16px">
        <h1>${heading}</h1>
        <p>${message}</p>
        <a href="/" style="color:#13284b">Return to Happitwin Events</a>
      </main>
    </body>
  </html>
`;

export default defineEventHandler(async (event) => {
  const token = String(getQuery(event).token || "");
  setHeader(event, "Content-Type", "text/html; charset=utf-8");

  if (!/^[a-f\d]{64}$/i.test(token)) {
    return responsePage(
      "Invalid unsubscribe link",
      "This unsubscribe link is invalid. You can contact support for help.",
    );
  }

  await connectDB();
  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { unsubscribeToken: token, isSubscribed: true },
    { $set: { isSubscribed: false, unsubscribedAt: new Date() } },
    { new: true },
  );

  if (subscriber) {
    return responsePage(
      "You are unsubscribed",
      "You will no longer receive new event announcement emails from Happitwin Events.",
    );
  }

  const existingSubscriber = await NewsletterSubscriber.exists({
    unsubscribeToken: token,
  });
  return existingSubscriber
    ? responsePage(
        "Already unsubscribed",
        "This email address is already unsubscribed from new event announcements.",
      )
    : responsePage(
        "Invalid unsubscribe link",
        "This unsubscribe link is invalid. You can contact support for help.",
      );
});
