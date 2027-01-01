"use client";

import {
  AppAlert,
  AppButton,
  AppCard,
  AppCheckbox,
  AppGroup,
  AppProgress,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
  EmptyState,
  LoadingSkeletonGrid,
  uiNotify,
} from "@poklady/ui";
import { useState } from "react";
import { createBrowserApiClient } from "@/lib/api";
import { useAppAuth } from "@/lib/auth";
import { getMessages, pickLocalized, type Locale } from "@/lib/i18n";
import { useAppMutation, useAppQuery, useAppQueryClient } from "@/lib/query";
import { PlaceCard } from "@/features/places/place-card";

export function PassportClient({ locale }: { locale: Locale }) {
  const t = getMessages(locale);
  const auth = useAppAuth();
  const queryClient = useAppQueryClient();
  const [termsAccepted, setTermsAccepted] = useState(true);

  const api = createBrowserApiClient(auth.getToken);

  const passportQuery = useAppQuery({
    queryKey: ["passport", auth.userId],
    queryFn: () => api.getPassport(),
    enabled: auth.isSignedIn,
  });

  const consentMutation = useAppMutation({
    mutationFn: () =>
      api.recordConsent({
        termsVersion: "1.0",
        privacyVersion: "1.0",
        analyticsAccepted: false,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["passport"] });
      uiNotify.show({ message: t.passport.consentSaved, color: "spruce" });
    },
  });

  const deleteMutation = useAppMutation({
    mutationFn: () => api.deleteAccountData(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["passport"] });
      uiNotify.show({ message: "Application data erased.", color: "orange" });
    },
  });

  if (!auth.isSignedIn) {
    return (
      <AppAlert color="spruce" title={t.passport.title}>
        {t.passport.signInRequired}
      </AppAlert>
    );
  }

  if (passportQuery.isLoading) {
    return <LoadingSkeletonGrid count={3} />;
  }

  const data = passportQuery.data;
  if (!data) {
    return <EmptyState title={t.passport.title} description={t.passport.signInRequired} />;
  }

  async function handleExport() {
    const exported = await api.exportUserData();
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "poklady-sumavy-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppStack gap="xl">
      <section>
        <AppTitle order={3} mb="sm">
          {t.passport.challengesTitle}
        </AppTitle>
        <AppSimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {data.challenges.map((ch) => (
            <AppCard key={ch.key} padding="md">
              <AppStack gap="xs">
                <AppGroup justify="space-between">
                  <AppText fw={700}>{pickLocalized(locale, ch.nameCs, ch.nameEn)}</AppText>
                  <AppText size="sm" c="dimmed">
                    {ch.completedCount} / {ch.targetCount}
                  </AppText>
                </AppGroup>
                <AppProgress value={Math.min(100, (ch.completedCount / ch.targetCount) * 100)} />
              </AppStack>
            </AppCard>
          ))}
        </AppSimpleGrid>
      </section>

      <section>
        <AppTitle order={3} mb="sm">
          {t.passport.favoritesTitle}
        </AppTitle>
        {data.favorites.length === 0 ? (
          <EmptyState title={t.passport.favoritesTitle} description={t.passport.emptyFavorites} />
        ) : (
          <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {data.favorites.map((place) => (
              <PlaceCard key={place.id} place={place} locale={locale} />
            ))}
          </AppSimpleGrid>
        )}
      </section>

      <section>
        <AppTitle order={3} mb="sm">
          {t.passport.gdprTitle}
        </AppTitle>
        <AppCard padding="md">
          <AppStack gap="sm">
            <AppCheckbox
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.currentTarget.checked)}
              label={t.passport.acceptTerms}
            />
            <AppGroup>
              <AppButton
                size="xs"
                disabled={!termsAccepted}
                loading={consentMutation.isPending}
                onClick={() => consentMutation.mutate()}
              >
                {t.passport.saveConsent}
              </AppButton>
              <AppButton size="xs" variant="outline" onClick={handleExport}>
                {t.passport.exportData}
              </AppButton>
              <AppButton
                size="xs"
                color="red"
                variant="light"
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                {t.passport.deleteAccount}
              </AppButton>
            </AppGroup>
          </AppStack>
        </AppCard>
      </section>
    </AppStack>
  );
}
