<script setup>
import { ref } from "vue"

useHead({
  title: "Verify Email | Happitwin Events",
  meta: [{ name: "robots", content: "noindex, follow" }],
});

const route = useRoute()
const email = route.query.email
const code = ref("")
const loading = ref(false)
const error = ref("")

const verify = async () => {
  if (!code.value) {
    error.value = "Please enter the verification code"
    return
  }

  loading.value = true
  error.value = ""

  try {
    await $fetch("/api/auth/verify-email", {
      method: "POST",
      body: {
        email,
        code: code.value,
      },
    })

    // ✅ Email verified → go to login
    navigateTo("/login")
  } catch (err) {
    error.value = err?.data?.message || "Verification failed"
  } finally {
    loading.value = false
  }
}

const resend = async () => {
  try {
    await $fetch("/api/auth/resend-code", {
      method: "POST",
      body: { email },
    })
    alert("Verification code resent")
  } catch (err) {
    alert("Failed to resend code")
  }
}
</script>


<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-zinc-950">
    <div class="bg-white dark:bg-neutral-900 rounded-xl shadow-md dark:shadow-none p-8 w-full max-w-md">
      <!-- Title -->
      <h2 class="text-2xl font-bold text-gray-800 dark:text-white mb-2">Verify Your Email</h2>
      <p class="text-gray-500 dark:text-neutral-400 text-sm mb-6">
        Enter the verification code we sent to your email address.
      </p>

      <!-- Input -->
      <div class="mb-4">
        <label class="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-2">Verification Code</label>
        <input
          v-model="code"
          type="text"
          placeholder="Enter code"
          class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#13284b] focus:outline-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500"
        />
      </div>

      <!-- Buttons -->
      <button
        @click="verify"
        :disabled="loading"
        class="w-full bg-[#13284b] text-white py-2 rounded-lg font-semibold transition flex items-center justify-center"
      >
        <span v-if="loading" class="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full mr-2"></span>
        <span>{{ loading ? "Verifying..." : "Verify" }}</span>
      </button>

      <button
        @click="resend"
        class="w-full mt-3 text-sm text-[#13284b] dark:text-white hover:text-[#13284b] dark:hover:text-white cursor-pointer transition"
      >
        Resend Code
      </button>
    </div>
  </div>
</template>