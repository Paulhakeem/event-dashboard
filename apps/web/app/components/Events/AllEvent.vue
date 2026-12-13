<template>
  <div
    class="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 dark:bg-zinc-950 dark:from-zinc-950 dark:to-zinc-950 px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
  >
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-12 text-center">
        <h2 class="text-4xl font-bold text-gray-900 dark:text-white mb-3">Upcoming Events</h2>
        <p class="text-gray-600 dark:text-neutral-300 text-lg">
          Discover and book amazing events happening near you
        </p>
      </div>

      <!-- Filters -->
      <div class="mb-8">
        <div
          class="relative isolate mb-5 overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-white via-white to-amber-50/80 p-5 shadow-[0_24px_70px_-35px_rgba(19,40,75,0.35)] dark:border-neutral-700 dark:from-neutral-900 dark:via-neutral-900 dark:to-[#13284b]/40 sm:p-7"
        >
          <div
            class="pointer-events-none absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full bg-amber-200/40 blur-3xl dark:bg-amber-300/10"
            aria-hidden="true"
          ></div>

          <div
            class="mb-6 flex flex-col gap-4 border-b border-[#13284b]/10 pb-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="flex items-center gap-3">
              <span
                class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#13284b] text-2xl text-amber-300 shadow-lg shadow-[#13284b]/20"
                aria-hidden="true"
              >
                <Icon name="mdi:compass-outline" />
              </span>
              <div>
                <p
                  class="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300"
                >
                  Find your next experience
                </p>
                <h3
                  class="mt-1 text-lg font-bold tracking-tight text-[#101d3a] dark:text-white sm:text-xl"
                >
                  Explore events your way
                </h3>
              </div>
            </div>
            <span
              class="inline-flex w-fit items-center gap-2 rounded-full border border-[#13284b]/10 bg-white/80 px-3.5 py-2 text-sm font-semibold text-[#13284b] shadow-sm dark:border-white/10 dark:bg-neutral-800/80 dark:text-neutral-100"
              aria-live="polite"
            >
              <span
                class="h-2 w-2 rounded-full bg-amber-500"
                aria-hidden="true"
              ></span>
              {{ totalEvents }} {{ totalEvents === 1 ? "event" : "events" }}
            </span>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <label class="block xl:col-span-2">
              <span
                class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400"
              >
                <Icon name="mdi:map-marker-outline" class="text-base text-amber-600 dark:text-amber-300" />
                City or venue
              </span>
              <span class="relative mt-2 block">
                <Icon
                  name="mdi:magnify"
                  class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xl text-slate-400"
                  aria-hidden="true"
                />
                <input
                  v-model="city"
                  type="search"
                  placeholder="Try Nairobi, Mombasa..."
                  class="h-12 w-full rounded-xl border border-slate-200 bg-white/90 pl-11 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15 dark:border-neutral-700 dark:bg-neutral-800/90 dark:text-white dark:hover:border-neutral-600"
                />
              </span>
            </label>

            <label class="block">
              <span
                class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400"
              >
                <Icon name="mdi:shape-outline" class="text-base text-amber-600 dark:text-amber-300" />
                Category
              </span>
              <select
                v-model="selectedType"
                class="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm font-medium text-slate-800 shadow-sm outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15 dark:border-neutral-700 dark:bg-neutral-800/90 dark:text-white dark:hover:border-neutral-600"
              >
                <option value="all">All categories</option>
                <option
                  v-for="type in eventTypes"
                  :key="type"
                  :value="type"
                >
                  {{ type === "other" ? "Other" : type }}
                </option>
              </select>
            </label>

            <label class="block">
              <span
                class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400"
              >
                <Icon name="mdi:ticket-outline" class="text-base text-amber-600 dark:text-amber-300" />
                Price
              </span>
              <select
                v-model="priceType"
                class="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm font-medium text-slate-800 shadow-sm outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15 dark:border-neutral-700 dark:bg-neutral-800/90 dark:text-white dark:hover:border-neutral-600"
              >
                <option value="all">Any price</option>
                <option value="free">Free events</option>
                <option value="paid">Paid events</option>
              </select>
            </label>

            <label class="block">
              <span
                class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400"
              >
                <Icon name="mdi:sort-calendar-ascending" class="text-base text-amber-600 dark:text-amber-300" />
                Sort by
              </span>
              <select
                v-model="sortBy"
                class="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm font-medium text-slate-800 shadow-sm outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15 dark:border-neutral-700 dark:bg-neutral-800/90 dark:text-white dark:hover:border-neutral-600"
              >
                <option value="soonest">Soonest</option>
                <option value="newest">Newest</option>
              </select>
            </label>
          </div>

          <div
            class="mt-6 flex flex-col gap-3 border-t border-[#13284b]/10 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="flex min-w-0 items-center gap-3">
              <span
                class="shrink-0 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400"
              >
                Show
              </span>
              <div class="flex min-w-0 gap-2 overflow-x-auto pb-1">
                <button
                  v-for="tab in statusTabs"
                  :key="tab.key"
                  type="button"
                  :aria-pressed="activeTab === tab.key"
                  @click="activeTab = tab.key"
                  :class="[
                    'shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition duration-200',
                    activeTab === tab.key
                      ? 'border-[#13284b] bg-[#13284b] text-white shadow-md shadow-[#13284b]/15 dark:border-amber-300 dark:bg-amber-300 dark:text-[#101d3a]'
                      : 'border-slate-200 bg-white/70 text-slate-600 hover:border-amber-300 hover:bg-amber-50 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-300 dark:hover:border-amber-400/50 dark:hover:bg-neutral-800',
                  ]"
                >
                  {{ tab.label }}
                </button>
              </div>
            </div>

            <button
              v-if="hasActiveFilters"
              type="button"
              class="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl px-3 py-2 text-sm font-semibold text-[#13284b] transition hover:bg-amber-100/70 dark:text-amber-300 dark:hover:bg-neutral-800 sm:self-auto"
              @click="clearFilters"
            >
              <Icon name="mdi:filter-off-outline" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        </div>
      </div>

      <!-- 1. SKELETON LOADING STATE -->
      <div
        v-if="loading"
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
            <div class="h-5 bg-gray-200 dark:bg-neutral-800 rounded-full w-3/4"></div>
            <div class="h-4 bg-gray-200 dark:bg-neutral-800 rounded-full w-1/2"></div>
            <div class="h-4 bg-gray-200 dark:bg-neutral-800 rounded-full w-2/5"></div>
            <div class="space-y-2">
              <div class="h-3 bg-gray-200 dark:bg-neutral-800 rounded-full w-full"></div>
              <div class="h-3 bg-gray-200 dark:bg-neutral-800 rounded-full w-4/5"></div>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg"></div>
              <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg"></div>
              <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg"></div>
            </div>
            <div class="h-10 bg-gray-200 dark:bg-neutral-800 rounded-lg w-full"></div>
          </div>
        </div>
      </div>

      <!-- 2. EVENTS GRID (done loading, has events) -->
      <template v-else-if="!loading && filteredEvents.length > 0">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          <div
            v-for="event in filteredEvents"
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

              <button
                v-if="canFavorite"
                type="button"
                class="absolute right-4 bottom-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-xl text-pink-600 shadow-lg"
                :aria-label="
                  isFavorite(event._id) ? 'Remove saved event' : 'Save event'
                "
                @click.stop="toggleFavorite(event._id)"
              >
                <Icon
                  :name="
                    isFavorite(event._id) ? 'mdi:heart' : 'mdi:heart-outline'
                  "
                />
              </button>

              <!-- Gradient Overlay -->
              <div
                class="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition duration-300"
              ></div>
            </div>

            <!-- Content -->
            <div class="p-6">
              <h3
                class="text-xl font-bold text-gray-900 dark:text-white group-hover:text-[#13284b] dark:group-hover:text-white transition mb-2 line-clamp-2"
              >
                {{ event.title }}
              </h3>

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

              <p class="text-gray-600 dark:text-neutral-300 text-sm mb-4 line-clamp-2 min-h-10">
                {{ event.description }}
              </p>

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
                    class="w-full bg-linear-to-r from-[#13284b] to-[#0b1730] text-white font-semibold py-2.5 rounded-lg hover:shadow-lg transform hover:scale-105 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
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
                  class="w-full bg-linear-to-r from-emerald-500 to-teal-600 text-white font-semibold py-3 rounded-2xl shadow-lg shadow-emerald-300/30 border border-emerald-200/50 opacity-95 cursor-not-allowed"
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
        <div class="mt-10 flex justify-center">
          <button
            v-if="totalEvents > events.length"
            @click="loadMore"
            :disabled="loadingMore"
            class="inline-flex items-center gap-2 px-6 py-2.5 bg-linear-to-r from-[#13284b] to-[#0b1730] text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <span v-if="loadingMore">Loading...</span>
            <span v-else>Load More Events</span>
          </button>
        </div>
      </template>

      <!-- 3. EMPTY STATE (done loading, no events) -->
      <template v-else-if="!loading && filteredEvents.length === 0">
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
            Try changing or clearing your filters to find more events.
          </p>

          <!-- Error message -->
          <div
            v-if="errorMessage"
            class="mt-4 px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm"
          >
            {{ errorMessage }}
          </div>

          <!-- Retry Button -->
          <button
            @click="fetchEvents(false)"
            class="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-linear-to-r from-[#13284b] to-[#0b1730] text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition duration-200"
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

const events = ref([]);
const loading = ref(true);
const loadingMore = ref(false);
const errorMessage = ref("");
const totalEvents = ref(0);
const limit = 10;
const skip = ref(0);
const { user } = useAuth();
const { isFavorite, toggleFavorite } = useFavorites();
const canFavorite = computed(() => user.value?.role === "user");

const activeTab = ref("all");
const selectedType = ref("all");
const city = ref("");
const priceType = ref("all");
const sortBy = ref("soonest");
const eventTypes = [
  "Entertainment",
  "Arts & Culture",
  "Tech & Business",
  "other",
];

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

const hasActiveFilters = computed(
  () =>
    activeTab.value !== "all" ||
    selectedType.value !== "all" ||
    city.value.trim() !== "" ||
    priceType.value !== "all" ||
    sortBy.value !== "soonest",
);

const filteredEvents = computed(() =>
  events.value.filter((event) => event.status !== "pending"),
);

const clearFilters = () => {
  activeTab.value = "all";
  selectedType.value = "all";
  city.value = "";
  priceType.value = "all";
  sortBy.value = "soonest";
};

// Extracted into a named function so the retry button can call it
const fetchEvents = async (append = false) => {
  if (append) {
    loadingMore.value = true;
  } else {
    loading.value = true;
    events.value = [];
    skip.value = 0;
  }
  errorMessage.value = "";
  try {
    const res = await $fetch("/api/events/fetch", {
      query: {
        limit,
        skip: skip.value,
        status: activeTab.value,
        category: selectedType.value,
        city: city.value.trim(),
        priceType: priceType.value,
        sort: sortBy.value,
      },
    });
    if (Array.isArray(res)) {
      if (append) {
        events.value = [...events.value, ...res];
      } else {
        events.value = res;
      }
      totalEvents.value = events.value.length;
    } else if (res?.success) {
      if (append) {
        events.value = [...events.value, ...(res.events || [])];
      } else {
        events.value = res.events || [];
      }
      totalEvents.value = res.total || events.value.length;
      if (append) {
        skip.value = events.value.length;
      } else {
        skip.value = events.value.length;
      }
    } else if (res?.events) {
      if (append) {
        events.value = [...events.value, ...res.events];
      } else {
        events.value = res.events || [];
      }
      totalEvents.value = res.total || events.value.length;
    } else {
      if (!append) events.value = [];
    }
  } catch (error) {
    if (!append) events.value = [];
    errorMessage.value =
      error?.data?.message || error.message || "Failed to load events.";
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

const loadMore = async () => {
  skip.value = events.value.length;
  await fetchEvents(true);
};

let filterTimeout;
watch(
  [activeTab, selectedType, city, priceType, sortBy],
  () => {
    clearTimeout(filterTimeout);
    filterTimeout = setTimeout(() => fetchEvents(false), 300);
  },
);

onBeforeUnmount(() => clearTimeout(filterTimeout));

onMounted(() => fetchEvents(false));
</script>
