// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "path";

export default defineNuxtConfig({
  app: {
    head: {
      title: "Happitwin events Admin",
      titleTemplate: "%s | HappiTwin Admin",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          name: "description",
          content: "Happitwin events Admin Panel",
        },
        { name: "robots", content: "noindex,nofollow" },
      ],
      link: [
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500&display=swap",
        },
      ],
      script: [
        {
          innerHTML: `(function(){try{var t=localStorage.getItem("happitwin-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}if(t==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`,
        },
      ],
    },
  },

  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  css: ["~/assets/css/index.css"],
  modules: ["@nuxt/icon", "@nuxt/image", "nuxt-charts", "@velora/shared"],

  routeRules: {
    "/**": {
      headers: {
        "Content-Security-Policy": [
          "default-src 'self'",
          "base-uri 'self'",
          "form-action 'self'",
          "frame-ancestors 'self'",
          "object-src 'none'",
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com https://www.gstatic.com https://static.cloudflareinsights.com",
          "script-src-elem 'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com https://static.cloudflareinsights.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "style-src-elem 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data: https: blob:",
          "connect-src 'self' https: wss:",
          "frame-src 'self' https://www.google.com https://www.gstatic.com",
          "worker-src 'self' blob:",
          "upgrade-insecure-requests",
        ].join("; "),
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(self), microphone=(), geolocation=()",
        "X-XSS-Protection": "1; mode=block",
      },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        striptags: resolve(import.meta.dirname, "shims/striptags.js"),
      },
    },
  },

  runtimeConfig: {
    cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
    cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
    cloudinaryPresetName: process.env.CLOUDINARY_PRESET_NAME,
    cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
    mongoUrl: process.env.CONNECTION_STR,
    secretStr: process.env.SECRET_STR,
    emailUsername: process.env.EMAIL_USERNAME,
    emailPass: process.env.EMAIL_PASSWORD,
    smtpHost: process.env.SMTP_HOST,
    smtpPort: process.env.SMTP_PORT,
    appUrl: process.env.APP_URL || "https://happitwineventslimited.co.ke",
    organiserAppUrl: process.env.ORGANISER_APP_URL,
    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY,
    deepseekApiKey: process.env.DEEPSEEK_API,
    mailgunApiKey: process.env.MAILGUN_API_KEY,
    googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID,

    public: {
      appUrl: process.env.APP_URL || "https://happitwineventslimited.co.ke",
      organiserAppUrl:
        process.env.ORGANISER_APP_URL ||
        "https://organiser.happitwineventslimited.co.ke/login",
      cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
      pendingEventApi: "/api/events/fetch",
      approvedEvent: "/api/events",
      rejectedEvents: "/api/events",
      totalEventsApi: "/api/events/fetch",
      usersApi: "/api/users",
      createAdminApi: "/api/admin/create-admin",
      deleteEvent: "/api/admin/events",
      updateEvent: "/api/admin/events",
      createEventApi: "/api/upload/post",
      cancelEventsApi: "/api/events/fetch",
      bookingData: "/api/admin/bookings",
      monthlyStatsApi: "/api/stats/monthly",
      totalAmountApi: "/api/events/totalAmount",
      ticketsEvents: "/api/tickets/ticket-filter",
      searchApi: "/api/search/filter",
      notificationsApi: "/api/notification/notifications",
      deleteNotification: "/api/notification",
      profileUpdateApi: "/api/Profile/edit-profile",
      profileDeleteApi: "/api/Profile/delete-profile",
      bookedEvents: "/api/events/bookedEvents",
    },
  },
});
