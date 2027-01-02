"use client";

import posthog from "posthog-js";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com";

let initialized = false;
let consentGranted = false;
let lastTrackedPath = "";

function extractLocale(pathname: string): string {
  if (pathname.startsWith("/en")) return "en";
  if (pathname.startsWith("/de")) return "de";
  return "cs";
}

/**
 * Strictly consent-gated PostHog EU analytics, Web Vitals & error-tracking wrapper.
 * - Does NOT initialize or send any events until analytics cookies are accepted.
 * - Tracks pageviews, autocapture clicks, Web Vitals performance, and JS/React exceptions ($exception).
 * - Registers `locale` super-property for CS / EN / DE segmentation.
 * - Session Replay stays OFF by default and activates only when an error occurs.
 */
export function initAnalytics(consentAccepted: boolean) {
  if (typeof window === "undefined" || !POSTHOG_KEY) return;
  consentGranted = consentAccepted;

  if (!consentAccepted) {
    if (initialized) {
      posthog.opt_out_capturing();
    }
    return;
  }

  if (!initialized) {
    initialized = true;
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      ui_host: "https://eu.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: true,
      capture_performance: true,
      autocapture: true,
      capture_exceptions: true,
      disable_session_recording: true,
      session_recording: {
        maskAllInputs: true,
      },
      persistence: "localStorage+cookie",
    });
  } else {
    posthog.opt_in_capturing();
  }

  trackPageView(window.location.pathname);
}

export function trackPageView(pathname: string) {
  if (typeof window === "undefined" || !POSTHOG_KEY || !initialized || !consentGranted) return;
  if (!pathname || pathname === lastTrackedPath) return;
  lastTrackedPath = pathname;
  posthog.register({ locale: extractLocale(pathname) });
  posthog.capture("$pageview", {
    $current_url: window.location.href,
    locale: extractLocale(pathname),
  });
}

export function trackEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined" || !POSTHOG_KEY || !initialized || !consentGranted) return;
  posthog.capture(event, properties);
}

export function captureException(error: unknown, properties?: Record<string, unknown>) {
  if (typeof window === "undefined" || !POSTHOG_KEY || !initialized || !consentGranted) return;
  try {
    posthog.startSessionRecording();
  } catch {
    // ignore if session recording is unavailable
  }
  posthog.captureException(error, properties);
}
