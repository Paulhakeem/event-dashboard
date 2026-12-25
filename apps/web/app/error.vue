<script setup>
const error = useError();

const statusCode = computed(() => Number(error.value?.statusCode) || 500);
const is404 = computed(() => statusCode.value === 404);

const title = computed(() =>
  is404.value ? "This page missed the event" : "Something went off-script",
);

const message = computed(() =>
  is404.value
    ? "The link you followed is not on our guest list. It may have moved, expired, or simply be pretending to be a URL."
    : "An unexpected error stopped this page from loading. Let us get you back to safer ground.",
);

const recover = (path) => {
  clearError({ redirect: path });
};
</script>

<template>
  <main
    class="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#081226] px-4 py-10 text-white sm:px-6"
  >
    <div
      class="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl"
      aria-hidden="true"
    />
    <div
      class="pointer-events-none absolute inset-0 opacity-20"
      style="
        background-image: radial-gradient(
          rgba(255, 255, 255, 0.18) 1px,
          transparent 1px
        );
        background-size: 24px 24px;
      "
      aria-hidden="true"
    />

    <section
      class="relative w-full max-w-3xl overflow-hidden rounded-4xl border border-white/10 bg-white/5 p-6 text-center shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-10 lg:p-12"
      aria-labelledby="error-title"
    >
      <div
        class="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border border-amber-300/30 bg-amber-300/10 text-amber-300 shadow-lg shadow-amber-300/10"
        aria-hidden="true"
      >
        <Icon
          name="material-symbols:confirmation-number-outline"
          class="text-6xl"
        />
      </div>

      <p
        class="mt-7 text-xs font-bold uppercase tracking-[0.28em] text-amber-300"
      >
        Error {{ statusCode }}
      </p>
      <h1
        id="error-title"
        class="mt-3 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl"
      >
        {{ title }}
      </h1>
      <p
        class="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base"
      >
        {{ message }}
      </p>

      <div
        v-if="is404"
        class="mx-auto mt-6 max-w-lg rounded-2xl border border-white/10 bg-[#101d3a]/80 px-5 py-4 text-sm text-white/75"
      >
        <span class="mr-2" aria-hidden="true">Joke:</span>
        Even our ticket scanner cannot find this one. It checked twice.
      </div>

      <div
        class="mt-8 flex flex-col justify-center gap-3 sm:flex-row"
      >
        <button
          type="button"
          class="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-amber-300 px-6 py-3 text-sm font-bold text-[#101d3a] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#081226]"
          @click="recover('/')"
        >
          <Icon name="material-symbols:home-rounded" class="text-lg" />
          Back to home
        </button>
        <button
          type="button"
          class="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:border-amber-300/70 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-amber-300"
          @click="recover('/eventPage')"
        >
          <Icon name="material-symbols:event-outline" class="text-lg" />
          Browse events
        </button>
      </div>

      <p class="mt-7 text-xs text-white/40">
        If you typed the address, check the spelling and try again.
      </p>
    </section>
  </main>
</template>
