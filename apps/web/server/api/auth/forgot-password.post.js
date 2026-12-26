import { randomInt } from "node:crypto";
import { User } from "../../models/User.js";
import connectDB from "../../utils/mongoose.js";
import { sendResetEmail } from "~~/server/utils/mailer.js";
import { verifyRecaptcha } from "../../utils/verifyRecaptcha.js";
import { logSecurity } from "../../utils/logSecurity.js";

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const { email, recaptchaToken } = await readBody(event);

  await connectDB();

  // reCAPTCHA verification
  const recaptchaResult = await verifyRecaptcha(recaptchaToken, config);
  if (!recaptchaResult?.success && !recaptchaResult?.skipped) {
    throw createError({
      statusCode: 400,
      statusMessage:
        recaptchaResult?.message || "reCAPTCHA verification failed",
    });
  }

  if (typeof email !== "string" || !email.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: "A valid email is required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({
    email: normalizedEmail,
    role: "user",
  });
  if (!user) {
    // Generic response to avoid account enumeration
    return {
      message: "If an account exists for this email, a reset code has been sent.",
    };
  }

  // Generate 6-digit code
  const resetCode = randomInt(100000, 1000000).toString();
  const resetCodeExpires = new Date(Date.now() + 10 * 60 * 1000);

  user.resetCode = resetCode;
  user.resetCodeExpires = resetCodeExpires;

  await user.save();

  // Send email here (nodemailer)
  const mail = await sendResetEmail(normalizedEmail, resetCode);
  if (!mail?.ok) {
    await User.updateOne(
      {
        _id: user._id,
        resetCode,
        resetCodeExpires,
      },
      { $unset: { resetCode: 1, resetCodeExpires: 1 } },
    );
    throw createError({
      statusCode: 500,
      statusMessage: "Could not send reset email. Please try again later.",
    });
  }

  await logSecurity(event, "password_reset_requested", {
    email: user.email,
    userId: user._id,
  });

  return {
    message: "Password reset code sent to your email",
  };
});