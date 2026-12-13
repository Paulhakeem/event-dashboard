import { dispatchDueEventAnnouncements } from "../utils/eventAnnouncements.js";

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig();
  let running = false;

  const dispatch = async () => {
    if (running) return;
    running = true;
    try {
      await dispatchDueEventAnnouncements(config);
    } catch (error) {
      console.error("Event announcement scheduler failed", error);
    } finally {
      running = false;
    }
  };

  const timer = setInterval(dispatch, 60 * 1000);
  timer.unref?.();
  void dispatch();

  nitroApp.hooks.hook("close", () => clearInterval(timer));
});
