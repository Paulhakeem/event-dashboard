import connectDB from "../../utils/mongoose.js";
import { Event } from "../../models/Events.js";
import { TotalBooking } from "../../models/totalBooking.js";
import { markPastEventsCompleted } from "../../utils/eventStatus.js";

export default defineEventHandler(async (event) => {
  await connectDB();
  // update event statuses based on current date
  await markPastEventsCompleted();
  try {
    const query = getQuery(event);
    const limit = parseInt(query.limit) || 10;
    const skip = parseInt(query.skip) || 0;
    const filter = { status: { $ne: "pending" } };
    const status = String(query.status || "all");
    const category = String(query.category || "all");
    const city = String(query.city || "").trim();
    const priceType = String(query.priceType || "all");
    const validStatuses = [
      "upcoming",
      "live",
      "ongoing",
      "completed",
      "cancelled",
    ];
    const validCategories = [
      "Entertainment",
      "Arts & Culture",
      "Tech & Business",
      "other",
    ];

    if (status !== "all" && !validStatuses.includes(status)) {
      throw createError({ statusCode: 400, statusMessage: "Invalid event status filter" });
    }
    if (category !== "all" && !validCategories.includes(category)) {
      throw createError({ statusCode: 400, statusMessage: "Invalid event category filter" });
    }
    if (!["all", "free", "paid"].includes(priceType)) {
      throw createError({ statusCode: 400, statusMessage: "Invalid price filter" });
    }

    if (status !== "all") filter.status = status;
    if (category !== "all") filter.eventType = category;
    if (city) {
      const escapedCity = city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.location = { $regex: escapedCity, $options: "i" };
    }

    if (priceType === "free") filter.freeEntry = true;
    if (priceType === "paid") filter.freeEntry = { $ne: true };

    const sortBy = String(query.sort || "soonest");
    if (!["soonest", "newest"].includes(sortBy)) {
      throw createError({ statusCode: 400, statusMessage: "Invalid event sort order" });
    }
    const sort =
      sortBy === "newest"
        ? { createdAt: -1, _id: -1 }
        : { _eventStartDate: 1, _id: 1 };
    const events = await Event.aggregate([
      { $match: filter },
      { $addFields: { _eventStartDate: { $ifNull: ["$startDate", "$date"] } } },
      { $sort: sort },
      { $skip: skip },
      { $limit: limit },
      { $project: { _eventStartDate: 0 } },
    ]);

    // attach ticket booking counts per event
    const bookings = await TotalBooking.aggregate([
      {
        $group: {
          _id: "$eventName",
          ticketsSold: { $sum: 1 },
        },
      },
    ]);
    const bookingMap = {};
    for (const b of bookings) {
      bookingMap[b._id] = b.ticketsSold;
    }

    const config = useRuntimeConfig();
    const baseUrl = (config.appUrl || config.public?.appUrl || process.env.APP_URL || "https://happitwineventslimited.co.ke").replace(/\/$/, "");
    const enriched = events.map((obj) => {
      obj.ticketsSold = bookingMap[obj.title] || 0;
      obj.ticketsRemaining = Math.max(0, (obj.TicketQuantity || 0) - obj.ticketsSold);
      obj.shareUrl = obj.shareUrl || `${baseUrl}/events/${obj._id}`;
      return obj;
    });

    const total = await Event.countDocuments(filter);
    return { success: true, events: enriched, total };
  } catch (error) {
    if (error.statusCode) throw error;
    return { success: false, message: error.message };
  }
});