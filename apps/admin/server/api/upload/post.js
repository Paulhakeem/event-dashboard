import { Event } from "../../models/Events.js";
import connectDB from "../../utils/mongoose.js";
import { requireAuth } from "../../utils/requireAuth.js";
import formidable from "formidable";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import { assertValidImage } from "../../utils/imageUpload.js";
import { enqueueEventAnnouncement } from "../../utils/eventAnnouncements.js";

export default defineEventHandler(async (event) => {
  await connectDB();
  const config = useRuntimeConfig();

  cloudinary.config({
    cloud_name: config.cloudinaryCloudName,
    api_key: config.cloudinaryApiKey,
    api_secret: config.cloudinaryApiSecret,
  });

  // Verify user (also enforces suspension + email verification)
  const authUser = await requireAuth(event);
  if (authUser.role !== "admin") {
    throw createError({ statusCode: 403, statusMessage: "Access denied" });
  }

  // Parse form data (text + image)
  const form = formidable({
    multiples: false,
    maxFields: 20,
    maxFieldSize: 1024 * 1024,
    maxFileSize: 10 * 1024 * 1024,
    maxFiles: 1,
  });
  const [fields, files] = await form.parse(event.node.req);

  const title = String(fields.title?.[0] || "");
  const description = String(fields.description?.[0] || "");
  const location = String(fields.location?.[0] || "");
  const date = String(fields.date?.[0] || "");
  const startDateRaw = String(fields.startDate?.[0] || "");
  const endDateRaw = String(fields.endDate?.[0] || "");
  const startTime = String(fields.startTime?.[0] || "").trim();
  const endTime = String(fields.endTime?.[0] || "").trim();
  const primaryDateRaw = startDateRaw || endDateRaw || date;
  const regular =
    fields.regular?.[0] !== undefined ? Number(fields.regular?.[0]) : undefined;
  const vip =
    fields.vip?.[0] !== undefined ? Number(fields.vip?.[0]) : undefined;
  const vvip =
    fields.vvip?.[0] !== undefined ? Number(fields.vvip?.[0]) : undefined;
  let customTickets = [];
  try {
    const raw = fields.customTickets?.[0];
    if (raw) customTickets = JSON.parse(raw);
  } catch {
    customTickets = [];
  }
  let TicketQuantity = Number(fields.TicketQuantity?.[0] || 0);
  const maxTicketsPerUserRaw = fields.maxTicketsPerUser?.[0];
  const maxTicketsPerUser = maxTicketsPerUserRaw == null || maxTicketsPerUserRaw === "" ? null : Number(maxTicketsPerUserRaw);
  const freeEntry = String(fields.freeEntry?.[0] || "false") === "true";
  const status = String(fields.status?.[0] || "upcoming");
  const eventType = String(fields.eventType?.[0] || "other");

  if (
    !title ||
    !description ||
    !location ||
    !primaryDateRaw ||
    !eventType ||
    !status ||
    !files.image?.[0]
  ) {
    throw createError({
      statusCode: 400,
      statusMessage:
        "Title, description, location, event date, event type, status and image are required",
    });
  }

  const startDate = startDateRaw ? new Date(startDateRaw) : null;
  const endDate = endDateRaw ? new Date(endDateRaw) : null;
  const eventDate = startDate || endDate || new Date(date);

  if (
    Number.isNaN(eventDate.getTime()) ||
    (startDate && Number.isNaN(startDate.getTime())) ||
    (endDate && Number.isNaN(endDate.getTime()))
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid event date",
    });
  }

  if (startDate && endDate && endDate < startDate) {
    throw createError({
      statusCode: 400,
      statusMessage: "End date cannot be before the start date",
    });
  }

  // Upload image to Cloudinary (validated type + size)
  const imageFile = files.image[0];
  const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
  if ((imageFile?.size ?? 0) > MAX_IMAGE_BYTES) {
    throw createError({
      statusCode: 400,
      statusMessage: `File size too large. Got ${imageFile.size}. Maximum is ${MAX_IMAGE_BYTES}.`,
    });
  }
  assertValidImage(imageFile);

  const uploadResult = await cloudinary.uploader.upload(imageFile.filepath, {
    folder: "events",
    use_filename: true,
    unique_filename: true,
    allowed_formats: ["jpg", "png", "webp", "gif", "avif"],
    resource_type: "image",
  });

  // Clean up temp file
  fs.unlink(imageFile.filepath, () => {});

  // Save event in MongoDB
  let baseUrl = "https://happitwineventslimited.co.ke";
  try {
    const config = useRuntimeConfig();
    baseUrl = (config.appUrl || config.public?.appUrl || process.env.APP_URL || baseUrl).replace(/\/$/, "");
  } catch (e) {
    baseUrl = baseUrl.replace(/\/$/, "");
  }

  const normalizedTickets = (customTickets || [])
    .filter((t) => t && t.name)
    .map((t) => ({
      name: String(t.name).trim(),
      price: Number(t.price) || 0,
      quantity: Number(t.quantity) || 0,
      availableQuantity: Number(t.quantity) || 0,
    }));

  if (!freeEntry && normalizedTickets.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: "Add at least one ticket type with available quantity",
    });
  }

  if (!freeEntry) {
    TicketQuantity = normalizedTickets.reduce(
      (sum, t) => sum + (Number(t.quantity) || 0),
      0,
    );
  }

  const newEvent = new Event({
    title,
    description,
    freeEntry,
    location,
    date: eventDate,
    startDate,
    endDate,
    startTime,
    endTime,
    regular,
    vip,
    vvip,
    customTickets: normalizedTickets.length > 0 ? normalizedTickets : undefined,
    TicketQuantity: TicketQuantity || 0,
    maxTicketsPerUser,
    status,
    eventType,
    image: uploadResult.secure_url,
    createdBy: authUser.id,
  });

  const shareUrl = `${baseUrl}/events/${newEvent._id}`;
  newEvent.shareUrl = shareUrl;
  await newEvent.save();
  if (["upcoming", "ongoing", "live"].includes(newEvent.status)) {
    await enqueueEventAnnouncement(newEvent._id);
  }

  return {
    message: "Event created successfully",
    event: newEvent,
    shareUrl,
  };
});