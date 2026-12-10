<script setup>
const config = useRuntimeConfig();
const siteUrl = String(
  config.public.siteUrl || "https://happitwineventslimited.co.ke",
).replace(/\/$/, "");

useSeoMeta({
  title: "Discover Events in Kenya | Happitwin Events",
  description:
    "Browse upcoming events across Kenya, compare event details, and book tickets with Happitwin Events.",
  ogTitle: "Discover Events in Kenya | Happitwin Events",
  ogDescription:
    "Browse upcoming events across Kenya, compare event details, and book tickets with Happitwin Events.",
  ogUrl: `${siteUrl}/eventPage`,
});

useHead({ link: [{ rel: "canonical", href: `${siteUrl}/eventPage` }] });
</script>

<template>
  <div>
    <events-all-event />
  </div>
</template>
