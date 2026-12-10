<template>
  <!-- Events Section -->
  <div
    class="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 dark:bg-zinc-950 dark:from-zinc-950 dark:to-zinc-950 px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
  >
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-12 text-center">
        <h2 class="text-4xl font-bold text-gray-900 dark:text-white mb-3">Featured Events</h2>
        <p class="text-gray-600 dark:text-neutral-300 text-lg">
          Explore amazing events and book your tickets
        </p>
      </div>

      <!-- Filters -->
      <div class="mb-8">
        <div class="flex flex-wrap justify-center gap-2 mb-4">
          <button
            v-for="tab in statusTabs"
            :key="tab.key"
            @click="activeTab = tab.key"
            :class="[
              'px-4 py-2 rounded-full text-sm font-semibold transition duration-200',
              activeTab === tab.key
                ? 'bg-[#13284b] text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:border-neutral-700',
            ]"
          >
            {{ tab.label }}
          </button>
        </div>
        <div class="flex flex-wrap justify-center gap-2">
          <button
            @click="selectedType = 'all'"
            :class="[
              'px-4 py-2 rounded-full text-xs font-semibold transition duration-200',
              selectedType === 'all'
                ? 'bg-amber-500 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:border-neutral-700',
            ]"
          >
            All Types
          </button>
          <button
            v-for="type in eventTypes.slice(1)"
            :key="type"
            @click="selectedType = type"
            :class="[
              'px-4 py-2 rounded-full text-xs font-semibold transition duration-200 capitalize',
              selectedType === type
                ? 'bg-amber-500 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:border-neutral-700',
            ]"
          >
            {{ type }}
          </button>
        </div>
      </div>

      <!-- Skeleton Loading State -->
      <div
        v-if="pendings"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
      >
        <div
          v-for="n in 6"
          :key="n"
          class="rounded-2xl overflow-hidden shadow-lg bg-white animate-pulse dark:bg-neutral-900 dark:shadow-none"
        >
          <!-- Image Skeleton -->
          <div class="h-64 bg-gray-200 dark:bg-neutral-800"></div>

          <!-- Content Skeleton -->
          <div class="p-6 space-y-4">
            <!-- Title -->
            <div class="h-5 bg-gray-200 dark:bg-neutral-800 rounded-full w-3/4"></div>
            <!-- Location -->
            <div class="h-4 bg-gray-200 dark:bg-neutral-800 rounded-full w-1/2"></div>
            <!-- Date -->
            <div class="h-4 bg-gray-200 dark:bg-neutral-800 rounded-full w-2/5"></div>
            <!-- Description lines -->
            <div class="space-y-2">
              <div class="h-3 bg-gray-200 dark:bg-neutral-800 rounded-full w-full"></div>
              <div class="h-3 bg-gray-200 dark:bg-neutral-800 rounded-full w-4/5"></div>
            </div>
            <!-- Ticket chips -->
            <div class="grid grid-cols-3 gap-2">
              <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg"></div>
              <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg"></div>
              <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg"></div>
            </div>
            <!-- Button -->
            <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg w-full"></div>
          </div>
        </div>
      </div>

      <!-- Events Grid -->
      <template v-else-if="filteredEventPosters.length > 0">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          <div
            v-for="event in filteredEventPosters"
            :key="event._id"
            class="group rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition duration-300 transform hover:-translate-y-2 bg-white dark:bg-neutral-900 dark:shadow-none"
          >
            <!-- Image Container -->
            <div class="relative h-64 overflow-hidden">
              <NuxtImg
                class="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                :src="event.image"
                alt="Event Poster"
              />

              <!-- Status Badge -->
              <div class="absolute top-4 right-4">
                <span
                  :class="{
                    'bg-green-500': event.status === 'upcoming',
                    'bg-blue-500': event.status === 'ongoing',
                    'bg-gray-500': event.status === 'completed',
                    'bg-red-500': event.status === 'cancelled',
                    'bg-yellow-500': event.status === 'live',
                  }"
                  class="px-3 py-1 rounded-full text-white text-xs font-semibold capitalize shadow-md"
                >
                  <span
                    v-if="event.status === 'live'"
                    aria-hidden="true"
                    class="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-white align-middle"
                  ></span>
                  {{ event.status || "upcoming" }}
                </span>
              </div>

              <!-- Event Type Badge -->
              <div class="absolute top-4 left-4">
                <span
                  class="bg-[#13284b]/90 px-3 py-1 rounded-full text-white text-xs font-semibold backdrop-blur-sm"
                >
                  {{ event.eventType || "Event" }}
                </span>
              </div>

              <!-- Gradient Overlay -->
              <div
                class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition duration-300"
              ></div>
            </div>

            <!-- Content -->
            <div class="p-6">
              <!-- Title -->
              <h3
                class="text-xl font-bold text-gray-900 dark:text-white group-hover:text-[#13284b] dark:group-hover:text-white transition mb-2 line-clamp-2"
              >
                {{ event.title }}
              </h3>

              <!-- Location and Date -->
              <div class="space-y-2 mb-4">
                <div class="flex items-center text-gray-600 dark:text-neutral-300 text-sm">
                  <Icon
                    name="mdi:map-marker-radius"
                    class="mr-2 shrink-0 text-base text-rose-500 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <p class="truncate">{{ event.location }}</p>
                </div>
                <div class="flex items-center text-gray-600 dark:text-neutral-300 text-sm">
                  <Icon
                    name="mdi:calendar-range"
                    class="mr-2 shrink-0 text-base text-sky-600 dark:text-sky-400"
                    aria-hidden="true"
                  />
                  <p>
                    {{
                      formatEventDateRange(
                        event.startDate || event.date,
                        event.endDate || event.startDate || event.date,
                      )
                    }}
                  </p>
                </div>
                <div
                  v-if="formatEventTimeRange(event.startTime, event.endTime)"
                  class="flex items-center text-gray-600 dark:text-neutral-300 text-sm"
                >
                  <Icon
                    name="mdi:clock-time-four-outline"
                    class="mr-2 shrink-0 text-base text-amber-500 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <p>{{ formatEventTimeRange(event.startTime, event.endTime) }}</p>
                </div>
                <div class="pt-1">
                  <CountdownTimer
                    :date="event.startDate || event.date"
                    :start-time="event.startTime"
                    :end-date="event.endDate"
                    :end-time="event.endTime"
                    compact
                    expired-label="Started"
                    finished-label="Finished"
                  />
                </div>
              </div>

              <!-- Description -->
              <p class="text-gray-600 dark:text-neutral-300 text-sm mb-4 line-clamp-2 min-h-10">
                {{ event.description }}
              </p>

              <!-- Tickets Info -->
              <div
                v-if="event.customTickets?.length"
                :class="
                  event.customTickets.length === 1
                    ? 'flex justify-center mb-4'
                    : 'grid grid-cols-3 gap-2 mb-4'
                "
              >
                <div
                  v-for="(ticket, i) in event.customTickets"
                  :key="ticket.name + i"
                  class="text-center p-2 rounded-lg transition duration-200"
                  :class="
                    isTicketTypeSoldOut(ticket)
                      ? 'bg-gray-100 opacity-60 cursor-not-allowed'
                      : 'bg-amber-50 hover:bg-amber-100 cursor-pointer'
                  "
                >
                  <p class="text-xs font-semibold text-[#13284b]">
                    {{ ticket.name }}
                  </p>
                  <p class="text-sm font-bold text-gray-900">
                    Ksh {{ ticket.price }}
                  </p>
                  <p class="text-[11px] text-gray-500">
                    {{
                      isTicketTypeSoldOut(ticket)
                        ? "Sold out"
                        : `${ticket.availableQuantity ?? ticket.quantity ?? 0} tickets`
                    }}
                  </p>
                </div>
              </div>

              <!-- Tickets Available -->
              <div
                class="flex items-center justify-between text-xs text-gray-600 dark:text-neutral-300 mb-4"
              >
                <span
                  >🎟️ {{ event.TicketQuantity || 0 }} tickets available</span
                >
                <span
                  v-if="event.freeEntry"
                  class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-[11px] font-semibold uppercase"
                >
                  Free Event
                </span>
              </div>

              <template v-if="!event.freeEntry && !isEventSoldOut(event)">
                <NuxtLink :to="`/events/${event._id}`">
                  <button
                    :disabled="
                      event.status === 'cancelled' ||
                      event.status === 'completed'
                    "
                    class="w-full bg-gradient-to-r from-[#13284b] to-[#0b1730] text-white font-semibold py-2.5 rounded-lg hover:shadow-lg transform hover:scale-105 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {{
                      event.status === "cancelled"
                        ? "Event Cancelled"
                        : event.status === "completed"
                          ? "Event Completed"
                          : event.status === "live"
                            ? "Event Live"
                            : "View & Book"
                    }}
                  </button>
                </NuxtLink>
              </template>
              <template v-else-if="!event.freeEntry">
                <button
                  disabled
                  class="w-full bg-gray-400 text-white font-semibold py-2.5 rounded-lg cursor-not-allowed"
                >
                  Sold Out
                </button>
              </template>
              <template v-else>
                <button
                  disabled
                  class="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold py-3 rounded-2xl shadow-lg shadow-emerald-300/30 border border-emerald-200/50 opacity-95 cursor-not-allowed"
                >
                  <span class="inline-flex items-center justify-center gap-2">
                    <span class="text-lg">🌿</span>
                    <span>
                      {{
                        event.status === "cancelled"
                          ? "Event Cancelled"
                          : event.status === "completed"
                            ? "Event Completed"
                            : "Free Event — Join Now"
                      }}
                    </span>
                  </span>
                </button>
              </template>
            </div>
          </div>
        </div>
      </template>

      <!-- Empty State: done loading, zero events -->
      <template v-else-if="!pendings && filteredEventPosters.length === 0">
        <div
          class="flex flex-col items-center justify-center py-20 text-center"
        >
          <div
            class="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-6"
          >
            <svg
              class="w-10 h-10 text-[#13284b]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Events Found</h3>
          <p class="text-gray-500 dark:text-neutral-300 text-lg max-w-md">
            There are no events available at the moment. Check back later for
            new and exciting events.
          </p>
          <!-- API / network error -->
          <div
            v-if="errorMessage"
            class="mt-4 px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm"
          >
            {{ errorMessage }}
          </div>

          <!-- Retry Button -->
          <button
            @click="fetchEvents"
            class="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#13284b] to-[#0b1730] text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition duration-200"
          >
            <svg
              class="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Try Again
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import {
  formatEventDateRange,
  formatEventTimeRange,
} from "@velora/shared/composables/useEventTime";

const { eventPosters, pendings, errorMessage, fetchEvents } = EventFunctions();

onMounted(() => fetchEvents(false));

const activeTab = ref("all");
const route = useRoute();
const selectedType = ref(
  typeof route.query.type === "string" ? route.query.type : "all",
);

const eventTypes = computed(() => {
  const types = new Set(
    eventPosters.value.map((event) => event.eventType).filter(Boolean),
  );
  return ["all", ...Array.from(types)];
});

const ticketAvailable = (ticket) => {
  const available = Number(ticket?.availableQuantity ?? ticket?.quantity ?? 0);
  return Number.isFinite(available) ? available : 0;
};

const isTicketTypeSoldOut = (ticket) => ticketAvailable(ticket) <= 0;

const isEventSoldOut = (event) => {
  if (!event || event.freeEntry) return false;
  if (Math.floor(Number(event.TicketQuantity) || 0) <= 0) return true;

  if (Array.isArray(event.customTickets) && event.customTickets.length > 0) {
    return event.customTickets.every((ticket) => isTicketTypeSoldOut(ticket));
  }

  return false;
};

const statusTabs = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "live", label: "Live" },
  { key: "ongoing", label: "Ongoing" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

// Filter out pending events and apply tab/type filters
const filteredEventPosters = computed(() => {
  let filtered = eventPosters.value.filter((event) => event.status !== "pending");

  if (activeTab.value !== "all") {
    filtered = filtered.filter((event) => (event.status || "upcoming") === activeTab.value);
  }

  if (selectedType.value !== "all") {
    filtered = filtered.filter((event) => event.eventType === selectedType.value);
  }

  return filtered;
});
</script>
