<template>
  <section class="space-y-5">
    <div
      class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">
          Saved Events
        </h2>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          Save events and get an email and dashboard reminder one hour before they start.
        </p>
      </div>
      <NuxtLink
        to="/eventPage"
        class="inline-flex items-center gap-2 text-sm font-semibold text-[#13284b] hover:underline"
      >
        <Icon name="mdi:compass-outline" /> Discover events
      </NuxtLink>
    </div>

    <div v-if="loading" class="py-12 text-center text-sm text-gray-500">
      Loading saved events...
    </div>
    <div
      v-else-if="error"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
    >
      {{ error }}
    </div>
    <div
      v-else-if="favorites.length === 0"
      class="rounded-2xl border border-dashed border-gray-300 dark:border-neutral-600 p-10 text-center"
    >
      <Icon
        name="mdi:heart-outline"
        class="mx-auto mb-3 text-4xl text-gray-300"
      />
      <p class="font-semibold text-gray-700 dark:text-neutral-300">No saved events yet</p>
      <p class="mt-1 text-sm text-gray-500">
        Tap the heart on an event you want to revisit.
      </p>
    </div>
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="event in favorites"
        :key="event._id"
        class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-800"
      >
        <NuxtImg
          :src="event.image"
          :alt="event.title"
          class="h-40 w-full object-cover"
        />
        <div class="space-y-3 p-4">
          <div class="flex items-start justify-between gap-3">
            <h3 class="font-semibold text-gray-900 dark:text-white">
              {{ event.title }}
            </h3>
            <button
              v-if="canFavorite"
              type="button"
              class="text-pink-600"
              aria-label="Remove saved event"
              @click="toggleFavorite(event._id)"
            >
              <Icon name="mdi:heart" />
            </button>
          </div>
          <p class="text-sm text-gray-500">
            {{ formatDate(event.date) }} · {{ event.location }}
          </p>
          <button
            v-if="canFavorite"
            type="button"
            :disabled="
              remindersLoading ||
              !!reminderLoading[event._id] ||
              !!reminderLoadError ||
              isReminderFinished(event._id)
            "
            :aria-pressed="isReminderEnabled(event._id)"
            class="inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-70"
            :class="
              isReminderEnabled(event._id)
                ? 'border-amber-300 bg-amber-50 text-[#13284b] dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200'
                : 'border-gray-200 bg-white text-gray-700 hover:border-amber-300 hover:bg-amber-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:border-amber-400/40'
            "
            @click="toggleReminder(event)"
          >
            <Icon
              :name="
                reminderIcon(event._id)
              "
              class="text-lg"
              aria-hidden="true"
            />
            {{ reminderLabel(event._id) }}
          </button>
          <NuxtLink
            :to="`/events/${event._id}`"
            class="block rounded-xl bg-[#13284b] px-4 py-2 text-center text-sm font-semibold text-white"
            >View event</NuxtLink
          >
        </div>
      </article>
    </div>
    <div
      v-if="reminderError"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
      role="alert"
    >
      {{ reminderError }}
    </div>
  </section>
</template>

<script setup>
const { favorites, loading, error, toggleFavorite } = useFavorites();
const { user, token } = useAuth();
const canFavorite = computed(() => user.value?.role === "user");
const reminders = ref({});
const remindersLoading = ref(true);
const reminderLoading = ref({});
const reminderError = ref("");
const reminderLoadError = ref("");

const loadReminders = async () => {
  if (!user.value || !token.value) {
    remindersLoading.value = false;
    return;
  }
  try {
    const response = await $fetch("/api/users/event-reminders", {
      headers: { Authorization: `Bearer ${token.value}` },
    });
    reminders.value = Object.fromEntries(
      (response?.reminders || []).map((reminder) => [
        String(reminder.eventId),
        reminder,
      ]),
    );
  } catch (err) {
    reminderLoadError.value =
      err?.data?.statusMessage ||
      err?.message ||
      "Unable to load event reminders.";
    reminderError.value = reminderLoadError.value;
  } finally {
    remindersLoading.value = false;
  }
};

const reminderFor = (eventId) => reminders.value[String(eventId)];
const isReminderEnabled = (eventId) =>
  ["pending", "processing"].includes(reminderFor(eventId)?.status);
const isReminderFinished = (eventId) =>
  ["sent", "failed"].includes(reminderFor(eventId)?.status);
const reminderLabel = (eventId) => {
  if (remindersLoading.value) return "Loading reminder settings...";
  const status = reminderFor(eventId)?.status;
  if (status === "pending" || status === "processing") {
    return "Reminder on · 1 hour before";
  }
  if (status === "sent") return "Reminder sent";
  if (status === "failed") {
    const reminder = reminderFor(eventId);
    if (reminder?.inAppSentAt && !reminder?.emailSentAt) {
      return "Dashboard reminder sent · email failed";
    }
    if (reminder?.emailSentAt && !reminder?.inAppSentAt) {
      return "Email sent · dashboard reminder failed";
    }
    return "Reminder delivery failed";
  }
  return "Remind me · 1 hour before";
};
const reminderIcon = (eventId) =>
  isReminderEnabled(eventId) || isReminderFinished(eventId)
    ? "mdi:bell-check-outline"
    : "mdi:bell-plus-outline";

const toggleReminder = async (event) => {
  const eventId = String(event._id);
  if (
    remindersLoading.value ||
    reminderLoading.value[eventId] ||
    reminderLoadError.value ||
    isReminderFinished(eventId)
  ) {
    return;
  }

  reminderLoading.value = { ...reminderLoading.value, [eventId]: true };
  reminderError.value = "";
  try {
    const response = await $fetch("/api/users/event-reminders", {
      method: "POST",
      headers: { Authorization: `Bearer ${token.value}` },
      body: {
        eventId,
        enabled: !isReminderEnabled(eventId),
      },
    });
    if (response.enabled) {
      reminders.value = {
        ...reminders.value,
        [eventId]: response.reminder,
      };
    } else {
      const updatedReminders = { ...reminders.value };
      delete updatedReminders[eventId];
      reminders.value = updatedReminders;
    }
  } catch (err) {
    reminderError.value =
      err?.data?.statusMessage ||
      err?.message ||
      "Unable to update this event reminder.";
  } finally {
    const updatedLoading = { ...reminderLoading.value };
    delete updatedLoading[eventId];
    reminderLoading.value = updatedLoading;
  }
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

onMounted(loadReminders);
</script>
