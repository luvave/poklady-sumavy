"use client";

import { AppButton, AppGroup, AppPaper, AppStack, AppText } from "@poklady/ui";
import { useEffect, useState } from "react";
import { getMessages, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "poklady_cookie_consent_v1";

export function CookieBanner({ locale }: { locale: Locale }) {
  const [visible, setVisible] = useState(false);
  const t = getMessages(locale);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;

  function saveChoice(analytics: boolean) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ essential: true, analytics, decidedAt: new Date().toISOString() }),
      );
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }

  return (
    <div
      role="dialog"
      aria-label={t.cookies.title}
      style={{
        position: "fixed",
        bottom: 16,
        left: 16,
        right: 16,
        maxWidth: 520,
        zIndex: 200,
      }}
    >
      <AppPaper p="md" shadow="md" withBorder radius="md">
        <AppStack gap="xs">
          <AppText fw={700} size="sm">
            {t.cookies.title}
          </AppText>
          <AppText size="xs" c="dimmed">
            {t.cookies.description}
          </AppText>
          <AppGroup gap="xs" mt={4}>
            <AppButton size="xs" variant="default" onClick={() => saveChoice(false)}>
              {t.cookies.essentialOnly}
            </AppButton>
            <AppButton size="xs" onClick={() => saveChoice(true)}>
              {t.cookies.acceptAll}
            </AppButton>
          </AppGroup>
        </AppStack>
      </AppPaper>
    </div>
  );
}
