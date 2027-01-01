"use client";

import type { DailyGameResponse, SubmitGuessResponse } from "@poklady/api-client";
import {
  AppAlert,
  AppBadge,
  AppButton,
  AppCard,
  AppGroup,
  AppProgress,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import Link from "next/link";
import { useState } from "react";
import { createBrowserApiClient } from "@/lib/api";
import { getMessages, pickLocalized, type Locale } from "@/lib/i18n";
import { SumavaMap, type MapMarkerItem } from "@/lib/map";

export function DailyGameClient({ locale, game }: { locale: Locale; game: DailyGameResponse }) {
  const t = getMessages(locale);
  const [roundIndex, setRoundIndex] = useState(0);
  const [guessCoords, setGuessCoords] = useState<{ latitude: number; longitude: number } | null>(
    null,
  );
  const [result, setResult] = useState<SubmitGuessResponse | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const currentRound = game.rounds[roundIndex];

  async function handleSubmit() {
    if (!currentRound || !guessCoords) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const api = createBrowserApiClient();
      const res = await api.submitDailyGuess({
        placeId: currentRound.placeId,
        guessedLatitude: guessCoords.latitude,
        guessedLongitude: guessCoords.longitude,
      });
      setResult(res);
      setTotalScore((prev) => prev + res.score);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : locale === "cs"
            ? "Tip se nepodařilo odeslat. Zkuste kliknout do oblasti Šumavy."
            : "Could not submit guess. Please place your pin within the Šumava region.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (roundIndex + 1 >= game.rounds.length) {
      setFinished(true);
      return;
    }
    setRoundIndex((prev) => prev + 1);
    setGuessCoords(null);
    setResult(null);
  }

  if (finished || !currentRound) {
    return (
      <AppCard padding="xl">
        <AppStack gap="md" align="center" ta="center">
          <AppTitle order={2}>{t.game.finishedTitle}</AppTitle>
          <AppBadge size="xl" color="spruce">
            {totalScore} / {game.maxScore}
          </AppBadge>
          <AppText c="dimmed" maw={480}>
            {t.game.finishedSubtitle}
          </AppText>
          <AppGroup>
            <AppButton component={Link} href={`/${locale}/explore`}>
              {t.hero.ctaExplore}
            </AppButton>
            <AppButton component={Link} href={`/${locale}/passport`} variant="outline">
              {t.nav.passport}
            </AppButton>
          </AppGroup>
        </AppStack>
      </AppCard>
    );
  }

  const markers: MapMarkerItem[] = [];
  if (guessCoords) {
    markers.push({
      id: "guess",
      label: "Your guess",
      latitude: guessCoords.latitude,
      longitude: guessCoords.longitude,
      kind: "guess",
    });
  }
  if (result) {
    markers.push({
      id: "target",
      label: pickLocalized(locale, result.nameCs, result.nameEn),
      latitude: result.actualLatitude,
      longitude: result.actualLongitude,
      kind: "target",
    });
  }

  return (
    <AppStack gap="md">
      <AppGroup justify="space-between">
        <AppBadge size="lg" variant="light" color="spruce">
          {t.game.round} {roundIndex + 1} / {game.rounds.length}
        </AppBadge>
        <AppBadge size="lg" color="amber">
          {t.game.score}: {totalScore}
        </AppBadge>
      </AppGroup>
      <AppProgress value={((roundIndex + (result ? 1 : 0)) / game.rounds.length) * 100} />

      <AppCard padding="md">
        <AppStack gap="sm">
          <img
            src={currentRound.media.imageUrl}
            alt="Šumava mystery landmark"
            style={{ width: "100%", maxHeight: 340, objectFit: "cover", borderRadius: 8 }}
          />
          <AppGroup justify="space-between">
            <AppText size="sm" fw={600}>
              {t.game.hint}: {pickLocalized(locale, currentRound.hintCs, currentRound.hintEn)}
            </AppText>
            <AppText size="xs" c="dimmed">
              {currentRound.media.author} ({currentRound.media.license})
            </AppText>
          </AppGroup>
        </AppStack>
      </AppCard>

      <SumavaMap
        height={380}
        markers={markers}
        onMapClick={result ? undefined : (coords) => setGuessCoords(coords)}
      />

      {errorMessage ? (
        <AppAlert color="red" title={locale === "cs" ? "Neplatný tip" : "Invalid guess"}>
          {errorMessage}
        </AppAlert>
      ) : null}

      {!result ? (
        <AppGroup justify="space-between">
          <AppText size="sm" c="dimmed">
            {t.game.clickMapHint}
          </AppText>
          <AppButton disabled={!guessCoords} loading={submitting} onClick={handleSubmit}>
            {t.game.submitGuess}
          </AppButton>
        </AppGroup>
      ) : (
        <AppAlert color="spruce" title={pickLocalized(locale, result.nameCs, result.nameEn)}>
          <AppStack gap="xs">
            <AppGroup>
              <AppBadge color="spruce">
                {t.game.roundPoints}: +{result.score}
              </AppBadge>
              <AppBadge color="gray" variant="light">
                {t.game.distanceAway}: {result.distanceKm} km
              </AppBadge>
            </AppGroup>
            <AppGroup mt="xs">
              <AppButton onClick={handleNext}>
                {roundIndex + 1 >= game.rounds.length ? t.game.playAgain : t.game.nextRound}
              </AppButton>
              <AppButton
                component={Link}
                href={`/${locale}/places/${pickLocalized(locale, result.slugCs, result.slugEn)}`}
                variant="light"
              >
                {t.explore.openDetail}
              </AppButton>
              <AppButton
                component="a"
                href={result.mapyCzUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="subtle"
              >
                {t.explore.openMapyCz}
              </AppButton>
            </AppGroup>
          </AppStack>
        </AppAlert>
      )}
    </AppStack>
  );
}
