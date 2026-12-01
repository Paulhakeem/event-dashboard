import nodemailer from "nodemailer";

const PARTNERSHIP_INBOX = "support@happitwineventsltd.co.ke";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";

  if (name.length < 2 || name.length > 120) {
    throw createError({
      statusCode: 400,
      statusMessage: "Please enter a name between 2 and 120 characters.",
    });
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "Please enter a valid email address.",
    });
  }

  if (
    phone.length < 7 ||
    phone.length > 24 ||
    !/^[+\d][\d\s().-]*$/.test(phone)
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "Please enter a valid phone number.",
    });
  }

  const config = useRuntimeConfig();
  if (
    !config.smtpHost ||
    !config.smtpPort ||
    !config.emailUsername ||
    !config.emailPass
  ) {
    throw createError({
      statusCode: 503,
      statusMessage:
        "Partnership requests are temporarily unavailable. Please try again later.",
    });
  }

  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort),
    secure: Number(config.smtpPort) === 465,
    auth: {
      user: config.emailUsername,
      pass: config.emailPass,
    },
  });

  try {
    await transporter.sendMail({
      from: `"Happitwin Partner Requests" <${config.emailUsername}>`,
      to: PARTNERSHIP_INBOX,
      replyTo: email,
      subject: "New Happitwin partnership request",
      text: `A visitor would like to become a Happitwin event partner.\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone}`,
    });
  } catch (error) {
    console.error("Failed to deliver Happitwin partnership request:", error);
    throw createError({
      statusCode: 502,
      statusMessage:
        "We couldn’t send your request right now. Please try again later.",
    });
  }

  return { success: true };
});
