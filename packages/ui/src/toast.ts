"use client";

import { notifications } from "@mantine/notifications";

export type AppToastSeverity = "error" | "warning" | "info" | "success";

export interface AppToastOptions {
  id?: string;
  title?: string;
  message: string;
  severity?: AppToastSeverity;
  autoCloseMs?: number | false;
}

const SEVERITY_COLORS: Record<AppToastSeverity, string> = {
  error: "red",
  warning: "amber",
  info: "spruce",
  success: "teal",
};

export function showAppToast({
  id,
  title,
  message,
  severity = "info",
  autoCloseMs = 5000,
}: AppToastOptions): void {
  notifications.show({
    id,
    title,
    message,
    color: SEVERITY_COLORS[severity],
    autoClose: autoCloseMs,
    withCloseButton: true,
    withBorder: true,
  });
}

export function showErrorToast(message: string, title?: string, id?: string): void {
  showAppToast({
    id,
    title,
    message,
    severity: "error",
    autoCloseMs: 6500,
  });
}

export function showSuccessToast(message: string, title?: string, id?: string): void {
  showAppToast({
    id,
    title,
    message,
    severity: "success",
    autoCloseMs: 3500,
  });
}
