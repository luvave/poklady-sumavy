"use client";

import { AppButton, AppGroup, uiNotify } from "@poklady/ui";
import { useState } from "react";
import { createBrowserApiClient } from "@/lib/api";
import { useAppAuth } from "@/lib/auth";
import { getMessages, type Locale } from "@/lib/i18n";
import { useAppMutation, useAppQueryClient } from "@/lib/query";

export function PlaceActions({ placeId, locale }: { placeId: string; locale: Locale }) {
  const t = getMessages(locale);
  const auth = useAppAuth();
  const queryClient = useAppQueryClient();
  const api = createBrowserApiClient(auth.getToken);
  const [isFavorite, setIsFavorite] = useState(false);

  const favMutation = useAppMutation({
    mutationFn: () => (isFavorite ? api.removeFavorite(placeId) : api.addFavorite(placeId)),
    onSuccess: () => {
      const next = !isFavorite;
      setIsFavorite(next);
      void queryClient.invalidateQueries({ queryKey: ["passport"] });
      uiNotify.show({
        message: next
          ? locale === "cs"
            ? "Uloženo do oblíbených."
            : "Saved to favorites."
          : locale === "cs"
            ? "Odebráno z oblíbených."
            : "Removed from favorites.",
        color: "spruce",
      });
    },
  });

  const checkInMutation = useAppMutation({
    mutationFn: () => api.createCheckIn({ placeId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["passport"] });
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
      <AppButton
        size="sm"
        variant={isFavorite ? "outline" : "filled"}
        loading={favMutation.isPending}
        onClick={() => favMutation.mutate()}
      >
        {isFavorite ? t.detail.removeFavorite : t.detail.addFavorite}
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
