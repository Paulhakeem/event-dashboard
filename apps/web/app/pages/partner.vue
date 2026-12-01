<script setup>
useHead({
  title: "Become a Happitwin Partner",
  meta: [
    {
      name: "description",
      content:
        "Partner with Happitwin to share your events with more people. Send us your contact details and our team will be in touch.",
    },
  ],
});

const form = ref({ name: "", email: "", phone: "", message: "" });
const sending = ref(false);
const submitted = ref(false);
const errorMessage = ref("");

const submitRequest = async () => {
  sending.value = true;
  errorMessage.value = "";

  try {
    await $fetch("/api/partner-request", {
      method: "POST",
      body: form.value,
    });
    submitted.value = true;
  } catch (error) {
    errorMessage.value =
      error?.data?.statusMessage ||
      "We couldn’t send your request right now. Please try again.";
  } finally {
    sending.value = false;
  }
};

const resetForm = () => {
  form.value = { name: "", email: "", phone: "", message: "" };
  submitted.value = false;
  errorMessage.value = "";
};
</script>

<template>
  <main
    class="relative min-h-screen overflow-hidden bg-[#f8f7f3] px-4 py-8 text-slate-900 dark:bg-zinc-950 dark:text-white sm:px-6 sm:py-10 lg:px-8 lg:py-14"
  >
    <div
      class="pointer-events-none absolute -right-28 top-40 h-80 w-80 rounded-full bg-amber-200/40 blur-3xl"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -left-32 bottom-20 h-96 w-96 rounded-full bg-[#13284b]/10 blur-3xl"
      aria-hidden="true"
    />

    <div class="relative mx-auto max-w-6xl">
      <section
        class="relative isolate overflow-hidden rounded-3xl bg-[#101d3a] text-white shadow-2xl shadow-slate-900/20 sm:rounded-4xl"
        style="
          background-image: url(&quot;/images/dj.jpg&quot;);
          background-size: cover;
          background-position: center;
        "
      >
        <div
          class="absolute inset-0 -z-10 bg-linear-to-r from-[#081226]/95 via-[#101d3a]/85 to-[#101d3a]/35"
          aria-hidden="true"
        />
        <div class="relative max-w-3xl px-6 py-12 sm:px-10 sm:py-16 md:px-14">
          <p
            class="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300 backdrop-blur"
          >
            <Icon name="mdi:handshake-outline" class="text-base" />
            Happitwin event partners
          </p>
          <h1
            class="text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Bring your events
            <span class="text-amber-300">to more people.</span>
          </h1>
          <p class="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
            Join Happitwin as a partner and share your events with our
            community. Leave your contact details and our team will get in
            touch to help you get started.
          </p>
        </div>
      </section>

      <section class="grid gap-8 py-8 sm:py-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:py-12">
        <div class="pt-2">
          <p class="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
            Let’s work together
          </p>
          <h2
            class="mt-2 text-2xl font-bold tracking-tight text-[#101d3a] dark:text-white sm:text-3xl"
          >
            Grow your audience with Happitwin
          </h2>
          <p class="mt-3 text-sm leading-7 text-slate-600 dark:text-neutral-400 sm:text-base">
            Whether you host one event or a full calendar, we’d love to hear
            from you. Share your details and we’ll follow up about listing your
            events on Happitwin.
          </p>
          <div class="mt-6 flex items-start gap-3 text-sm leading-6 text-slate-600 dark:text-neutral-400">
            <Icon
              name="material-symbols:check-circle-outline"
              class="mt-0.5 shrink-0 text-xl text-amber-600"
            />
            <span>Our team will contact you to discuss the next steps.</span>
          </div>
        </div>

        <div
          class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xl shadow-slate-900/5 dark:border-neutral-700 dark:bg-neutral-900 dark:shadow-none sm:p-8"
        >
          <template v-if="!submitted">
            <div class="mb-6">
              <h2 class="text-2xl font-bold tracking-tight">
                Request a partnership
              </h2>
              <p class="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-400">
                Tell us how to reach you. All fields are required.
              </p>
            </div>

            <form class="space-y-5" @submit.prevent="submitRequest">
              <label class="block">
                <span class="mb-2 block text-sm font-semibold text-slate-700 dark:text-neutral-300">
                  Your name
                </span>
                <input
                  v-model="form.name"
                  type="text"
                  name="name"
                  required
                  minlength="2"
                  maxlength="120"
                  autocomplete="name"
                  placeholder="Jane Doe"
                  class="partner-input"
                />
              </label>
              <label class="block">
                <span class="mb-2 block text-sm font-semibold text-slate-700 dark:text-neutral-300">
                  Email address
                </span>
                <input
                  v-model="form.email"
                  type="email"
                  name="email"
                  required
                  maxlength="254"
                  autocomplete="email"
                  placeholder="jane@example.com"
                  class="partner-input"
                />
              </label>
              <label class="block">
                <span class="mb-2 block text-sm font-semibold text-slate-700 dark:text-neutral-300">
                  Phone number
                </span>
                <input
                  v-model="form.phone"
                  type="tel"
                  name="phone"
                  required
                  minlength="7"
                  maxlength="24"
                  autocomplete="tel"
                  placeholder="+254 700 000 000"
                  class="partner-input"
                />
              </label>
              <label class="block">
                <span class="mb-2 block text-sm font-semibold text-slate-700 dark:text-neutral-300">
                  Message
                </span>
                <textarea
                  v-model="form.message"
                  name="message"
                  required
                  minlength="10"
                  maxlength="2000"
                  rows="5"
                  placeholder="Tell us about your events or how you would like to partner..."
                  class="partner-input resize-y"
                />
              </label>
              <p
                v-if="errorMessage"
                role="alert"
                class="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
              >
                {{ errorMessage }}
              </p>
              <button
                type="submit"
                :disabled="sending"
                class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#13284b] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#13284b]/20 transition hover:bg-[#0b1730] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Icon v-if="sending" name="svg-spinners:ring-resize" />
                <Icon v-else name="material-symbols:send-rounded" />
                {{ sending ? "Sending request..." : "Request to become a partner" }}
              </button>
            </form>
          </template>

          <div
            v-else
            class="flex min-h-88 flex-col items-center justify-center text-center"
            role="status"
            aria-live="polite"
          >
            <div
              class="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
            >
              <Icon name="material-symbols:check-circle" class="text-4xl" />
            </div>
            <h2 class="mt-5 text-2xl font-bold">
              Request received
            </h2>
            <p class="mt-2 max-w-sm leading-7 text-slate-600 dark:text-neutral-400">
              Thanks for your interest in partnering with Happitwin. Our team
              will be in touch soon.
            </p>
            <button
              type="button"
              class="mt-6 text-sm font-bold text-[#13284b] hover:underline dark:text-white"
              @click="resetForm"
            >
              Send another request
            </button>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.partner-input {
  width: 100%;
  border: 1px solid rgb(226 232 240);
  border-radius: 0.75rem;
  background: rgb(248 250 252);
  padding: 0.8rem 1rem;
  color: rgb(15 23 42);
  font-size: 0.875rem;
  outline: none;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    background 160ms ease;
}

.partner-input::placeholder {
  color: rgb(148 163 184);
}

.partner-input:focus {
  border-color: #13284b;
  background: white;
  box-shadow: 0 0 0 3px rgb(156 78 139 / 15%);
}

.dark .partner-input {
  border-color: rgb(63 63 70);
  background: rgb(24 24 27);
  color: rgb(228 228 231);
}

.dark .partner-input::placeholder {
  color: rgb(113 113 122);
}

.dark .partner-input:focus {
  border-color: rgb(251 191 36);
  background: rgb(24 24 27);
}
</style>
