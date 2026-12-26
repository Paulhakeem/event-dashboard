<template>
  <div
    class="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-neutral-900"
  >
    <div
      class="w-full max-w-md bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl p-6 sm:p-8 shadow"
    >
      <div class="text-center mb-6">
        <h1 class="text-2xl font-bold text-[#9c4e8b]">HappiTwin Organiser</h1>
        <p class="text-sm text-gray-500 mt-1">
          Restricted access — organisers only
        </p>
      </div>

      <form v-if="mode === 'login'" class="space-y-5" @submit.prevent="login">
        <p v-if="errorMessage" role="alert" class="text-red-500 text-sm italic">
          {{ errorMessage }}
        </p>
        <p v-if="successMessage" role="status" class="text-green-600 text-sm">
          {{ successMessage }}
        </p>

        <div>
          <label
            class="block mb-2 text-sm font-medium text-gray-700 dark:text-white"
          >
            Email
          </label>
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="organiser@example.com"
            :disabled="isLoading"
            required
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
        </div>

        <div>
          <div class="flex justify-between">
            <label
              class="block mb-2 text-sm font-medium text-gray-700 dark:text-white"
            >
              Password
            </label>
            <button
              type="button"
              class="mb-2 text-sm font-medium text-[#9c4e8b] underline"
              :disabled="isLoading"
              @click="openForgot"
            >
              Forgot password?
            </button>
          </div>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="Your password"
            :disabled="isLoading"
            required
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
        </div>

        <div v-if="mfaRequired">
          <label
            class="block mb-2 text-sm font-medium text-gray-700 dark:text-white"
          >
            Two-Factor Code
          </label>
          <input
            v-model="mfaCode"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            placeholder="123456 (from your authenticator app)"
            :disabled="isLoading"
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
          <p class="mt-2 text-sm text-gray-500 dark:text-neutral-400">
            Enter the 6-digit code from your authenticator app.
          </p>
        </div>

        <button
          type="submit"
          :disabled="isLoading"
          :aria-busy="isLoading"
          class="w-full py-3 px-4 flex justify-center items-center text-sm font-semibold rounded-lg bg-[#9c4e8b] text-white hover:bg-[#7c3a6d] transition disabled:opacity-50"
        >
          <Icon
            v-if="isLoading"
            name="mdi:loading"
            class="mr-2 animate-spin text-lg"
            aria-hidden="true"
          />
          <span>{{ isLoading ? "Verifying credentials..." : "Log In" }}</span>
        </button>
      </form>

      <form v-else-if="mode === 'forgot'" class="space-y-5" @submit.prevent="requestReset">
        <p v-if="errorMessage" role="alert" class="text-red-500 text-sm italic">
          {{ errorMessage }}
        </p>
        <p class="text-sm text-gray-600 dark:text-neutral-400">
          Enter your email and we’ll send a reset code.
        </p>
        <div>
          <label class="block mb-2 text-sm font-medium text-gray-700 dark:text-white">Email</label>
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="organiser@example.com"
            :disabled="isLoading"
            required
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
        </div>
        <button
          type="submit"
          :disabled="isLoading"
          :aria-busy="isLoading"
          class="w-full py-3 px-4 flex justify-center items-center text-sm font-semibold rounded-lg bg-[#9c4e8b] text-white hover:bg-[#7c3a6d] transition disabled:opacity-50"
        >
          <Icon v-if="isLoading" name="mdi:loading" class="mr-2 animate-spin text-lg" aria-hidden="true" />
          <span>{{ isLoading ? "Sending code..." : "Send reset code" }}</span>
        </button>
        <button type="button" class="w-full text-sm text-gray-600 underline dark:text-neutral-400" :disabled="isLoading" @click="backToLogin">
          Back to login
        </button>
      </form>

      <form v-else class="space-y-5" @submit.prevent="resetPassword">
        <p v-if="errorMessage" role="alert" class="text-red-500 text-sm italic">
          {{ errorMessage }}
        </p>
        <p class="text-sm text-gray-600 dark:text-neutral-400">
          Enter the 6-digit code sent to your email and choose a new password.
        </p>
        <div>
          <label class="block mb-2 text-sm font-medium text-gray-700 dark:text-white">Email</label>
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            :disabled="isLoading"
            required
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
        </div>
        <div>
          <label class="block mb-2 text-sm font-medium text-gray-700 dark:text-white">Reset code</label>
          <input
            v-model="resetCode"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            placeholder="123456"
            :disabled="isLoading"
            required
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
        </div>
        <div>
          <label class="block mb-2 text-sm font-medium text-gray-700 dark:text-white">New password</label>
          <input
            v-model="newPassword"
            type="password"
            autocomplete="new-password"
            placeholder="At least 8 characters"
            :disabled="isLoading"
            required
            class="w-full px-4 py-3 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm focus:ring-[#9c4e8b] focus:border-[#9c4e8b] dark:bg-neutral-900 dark:text-neutral-300"
          />
        </div>
        <button
          type="submit"
          :disabled="isLoading"
          :aria-busy="isLoading"
          class="w-full py-3 px-4 flex justify-center items-center text-sm font-semibold rounded-lg bg-[#9c4e8b] text-white hover:bg-[#7c3a6d] transition disabled:opacity-50"
        >
          <Icon v-if="isLoading" name="mdi:loading" class="mr-2 animate-spin text-lg" aria-hidden="true" />
          <span>{{ isLoading ? "Resetting password..." : "Reset password" }}</span>
        </button>
        <button type="button" class="w-full text-sm text-gray-600 underline dark:text-neutral-400" :disabled="isLoading" @click="backToLogin">
          Back to login
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
const mode = ref("login");
const email = ref("");
const password = ref("");
const mfaCode = ref("");
const resetCode = ref("");
const newPassword = ref("");
const mfaRequired = ref(false);
const errorMessage = ref("");
const successMessage = ref("");
const isLoading = ref(false);
const { setAuth } = useAuth();

const clearMessages = () => {
  errorMessage.value = "";
  successMessage.value = "";
};

const openForgot = () => {
  clearMessages();
  mode.value = "forgot";
};

const backToLogin = () => {
  clearMessages();
  resetCode.value = "";
  newPassword.value = "";
  mode.value = "login";
};

const login = async () => {
  if (isLoading.value) return;
  clearMessages();
  isLoading.value = true;

  try {
    const data = await $fetch("/api/auth/login", {
      method: "POST",
      body: {
        email: email.value,
        password: password.value,
        mfaCode: mfaCode.value,
      },
    });

    if (data.user.role !== "organiser") {
      errorMessage.value = "Access denied. Organiser credentials required.";
      setAuth(null);
      return;
    }

    setAuth(data);
    navigateTo(`/organiser/${data.user.id}`);
  } catch (error) {
    if (
      error?.data?.statusCode === 403 &&
      error?.data?.statusMessage?.includes("Two-factor")
    ) {
      mfaRequired.value = true;
      errorMessage.value = error.data.statusMessage;
    } else {
      errorMessage.value =
        error?.data?.statusMessage ||
        "Login failed. Please check your credentials.";
    }
  } finally {
    isLoading.value = false;
  }
};

const requestReset = async () => {
  if (isLoading.value) return;
  clearMessages();
  isLoading.value = true;
  try {
    const res = await $fetch("/api/auth/forgot-password", {
      method: "POST",
      body: { email: email.value },
    });
    successMessage.value = res?.message || "If an account exists for this email, a reset code has been sent.";
    mode.value = "reset";
  } catch (error) {
    errorMessage.value =
      error?.data?.statusMessage || "Could not send reset code. Please try again.";
  } finally {
    isLoading.value = false;
  }
};

const resetPassword = async () => {
  if (isLoading.value) return;
  clearMessages();
  isLoading.value = true;
  try {
    const res = await $fetch("/api/auth/reset-password", {
      method: "POST",
      body: {
        email: email.value,
        code: resetCode.value,
        newPassword: newPassword.value,
      },
    });
    successMessage.value = res?.message || "Password reset successful. Please log in.";
    password.value = "";
    mfaCode.value = "";
    mfaRequired.value = false;
    resetCode.value = "";
    newPassword.value = "";
    mode.value = "login";
  } catch (error) {
    errorMessage.value =
      error?.data?.statusMessage || "Could not reset password. Please try again.";
  } finally {
    isLoading.value = false;
  }
};
</script>
