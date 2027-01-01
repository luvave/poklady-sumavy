"use client";

import { AppButton, AppGroup, uiNotify } from "@poklady/ui";
import { createBrowserApiClient } from "@/lib/api";
import { useAppAuth } from "@/lib/auth";
import { getMessages, type Locale } from "@/lib/i18n";
import { useAppMutation } from "@/lib/query";

export function PlaceActions({ placeId, locale }: { placeId: string; locale: Locale }) {
  const t = getMessages(locale);
  const auth = useAppAuth();
  const api = createBrowserApiClient(auth.getToken);

  const favMutation = useAppMutation({
    mutationFn: () => api.addFavorite(placeId),
    onSuccess: () => {
      uiNotify.show({
        message: locale === "cs" ? "Uloženo do oblíbených." : "Saved to favorites.",
        color: "spruce",
      });
    },
  });

  const checkInMutation = useAppMutation({
    mutationFn: () => api.createCheckIn({ placeId }),
    onSuccess: () => {
      uiNotify.show({
        message:
          locale === "cs"
            ? "Návštěva zapsána do Šumavského pasu."
            : "Visit logged in your Passport.",
        color: "spruce",
      });
    },
  });

  if (!auth.isSignedIn) {
    return null;
  }

  return (
    <AppGroup gap="xs">
      <AppButton size="sm" loading={favMutation.isPending} onClick={() => favMutation.mutate()}>
        {t.detail.addFavorite}
      </AppButton>
      <AppButton
        size="sm"
        variant="light"
        loading={checkInMutation.isPending}
        onClick={() => checkInMutation.mutate()}
      >
        {t.detail.checkIn}
      </AppButton>
    </AppGroup>
  );
}
