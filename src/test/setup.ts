import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

const syntheticServerEnvironment = {
  NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key-not-for-production",
  APPLICATION_FINGERPRINT_SECRET:
    "test-fingerprint-secret-not-for-production",
  RESEND_API_KEY: "re_test_not_a_real_key",
  APPLICATION_FROM_EMAIL: "applications@example.test",
  APPLICATION_NOTIFICATION_EMAIL: "review@example.test",
  CRON_SECRET: "test-cron-secret-not-for-production",
  ENABLE_TELEMETRY: "false",
} as const;

for (const [name, value] of Object.entries(syntheticServerEnvironment)) {
  process.env[name] ??= value;
}

class TestResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class TestIntersectionObserver {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}

Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: TestResizeObserver,
});
Object.defineProperty(window, "IntersectionObserver", {
  writable: true,
  value: TestIntersectionObserver,
});
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = "gt-theme=; Max-Age=0; Path=/";
  document.documentElement.className = "";
  document.documentElement.removeAttribute("data-theme");
});
