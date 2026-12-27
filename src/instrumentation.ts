/** Starts the housekeeping timer when the server boots (see api/maintenance). */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const url = `http://127.0.0.1:${process.env.PORT || 3000}/api/maintenance`;
  const timer = setInterval(() => {
    fetch(url, { method: "POST" }).catch(() => {}); // next tick retries
  }, 5 * 60_000);
  timer.unref?.();
}
