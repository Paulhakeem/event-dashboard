import connectDB from "../utils/mongoose.js";
import { Event } from "../models/Events.js";

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export default defineEventHandler(async () => {
  await connectDB();

  const config = useRuntimeConfig();
  const baseUrl = String(
    config.appUrl ||
      config.public?.siteUrl ||
      process.env.APP_URL ||
      "https://happitwineventslimited.co.ke",
  ).replace(/\/$/, "");

  const events = await Event.find({
    status: { $nin: ["pending", "inactive", "archived", "cancelled"] },
  })
    .select("_id createdAt")
    .sort({ createdAt: -1 })
    .lean();

  const staticRoutes = [
    { path: "/", priority: "1.0", changefreq: "daily" },
    { path: "/eventPage", priority: "0.9", changefreq: "daily" },
    { path: "/about", priority: "0.6", changefreq: "monthly" },
    { path: "/contacts", priority: "0.5", changefreq: "monthly" },
    { path: "/partner", priority: "0.7", changefreq: "monthly" },
  ];

  const urls = staticRoutes.map(
    (route) =>
      `  <url><loc>${escapeXml(baseUrl + route.path)}</loc><changefreq>${route.changefreq}</changefreq><priority>${route.priority}</priority></url>`,
  );

  for (const event of events) {
    const lastmod = event.createdAt
      ? new Date(event.createdAt).toISOString()
      : null;
    urls.push(
      `  <url><loc>${escapeXml(`${baseUrl}/events/${event._id}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}<changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
  }

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
});
