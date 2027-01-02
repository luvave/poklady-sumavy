"use client";

import type { GalleryPhotoDto } from "@poklady/api-client";
import { AppAnchor, AppBadge, AppCard, AppGroup, AppLoader, AppText, UiIcon } from "@poklady/ui";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";

interface PhotoGalleryProps {
  photos: GalleryPhotoDto[];
  placeName: string;
  locale: Locale;
}

function formatAuthor(author: string, locale: Locale): string {
  if (!author) return "Wikimedia Commons";
  if (locale === "cs") {
    return author.replace(/Wikimedia Commons contributors/gi, "přispěvatelé Wikimedia Commons");
  }
  return author;
}

export function PhotoGallery({ photos, placeName, locale }: PhotoGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});

  const validPhotos = photos.filter((p) => p.imageUrl && !failedUrls[p.imageUrl]);
  if (validPhotos.length === 0) return null;

  const safeIndex = Math.min(activeIndex, validPhotos.length - 1);
  const active = validPhotos[safeIndex];
  if (!active) return null;

  const isMainLoaded = Boolean(loadedUrls[active.imageUrl]);

  return (
    <AppCard p="sm" withBorder>
      <div
        style={{
          position: "relative",
          borderRadius: 10,
          overflow: "hidden",
          background: "#eef3ef",
          height: 400,
        }}
      >
        {!isMainLoaded && (
          <div
            className="poklady-img-skeleton"
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 2,
            }}
          >
            <AppLoader size="md" color="spruce" />
          </div>
        )}
        <img
          src={active.imageUrl}
          alt={active.caption || placeName}
          onLoad={() => setLoadedUrls((prev) => ({ ...prev, [active.imageUrl]: true }))}
          onError={() => setFailedUrls((prev) => ({ ...prev, [active.imageUrl]: true }))}
          style={{
            width: "100%",
            height: 400,
            objectFit: "cover",
            display: "block",
            opacity: isMainLoaded ? 1 : 0,
            transition: "opacity 200ms ease",
          }}
        />
        {validPhotos.length > 1 && (
          <div
            style={{
              position: "absolute",
              top: 12,
              right: 12,
              zIndex: 3,
              background: "rgba(21, 38, 28, 0.82)",
              color: "#ffffff",
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <UiIcon name="camera" size={14} />
            {safeIndex + 1} / {validPhotos.length}
          </div>
        )}
      </div>

      <AppGroup justify="space-between" align="center" mt={8} px={4} gap="xs" wrap="wrap">
        <AppText size="xs" c="dimmed">
          {locale === "cs" ? "Foto:" : "Photo:"} {formatAuthor(active.author, locale)} —{" "}
          <AppAnchor
            href={active.sourceUrl || "https://commons.wikimedia.org/"}
            target="_blank"
            rel="noopener noreferrer"
            size="xs"
          >
            {active.license} ↗
          </AppAnchor>
        </AppText>
        <AppBadge size="xs" variant="light" color="gray">
          {active.sourceLabel}
        </AppBadge>
      </AppGroup>

      {validPhotos.length > 1 && (
        <div
          style={{
            display: "flex",
            gap: 8,
            marginTop: 10,
            overflowX: "auto",
            paddingBottom: 2,
          }}
        >
          {validPhotos.map((photo, idx) => {
            const isSelected = idx === safeIndex;
            const isThumbLoaded = Boolean(loadedUrls[photo.imageUrl]);
            return (
              <button
                key={photo.imageUrl}
                type="button"
                disabled={!isThumbLoaded}
                onClick={() => {
                  if (isThumbLoaded) setActiveIndex(idx);
                }}
                aria-label={`${placeName} ${idx + 1}`}
                aria-busy={!isThumbLoaded}
                style={{
                  position: "relative",
                  border: isSelected ? "2px solid #1e5233" : "2px solid transparent",
                  borderRadius: 8,
                  padding: 0,
                  overflow: "hidden",
                  cursor: isThumbLoaded ? "pointer" : "wait",
                  pointerEvents: isThumbLoaded ? "auto" : "none",
                  width: 78,
                  height: 54,
                  flexShrink: 0,
                  background: "#eef3ef",
                  opacity: isSelected ? 1 : isThumbLoaded ? 0.8 : 0.55,
                  transition: "opacity 150ms ease",
                }}
              >
                {!isThumbLoaded && (
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <AppLoader size="xs" color="spruce" />
                  </span>
                )}
                <img
                  src={photo.imageUrl}
                  alt={photo.caption || `${placeName} ${idx + 1}`}
                  loading="lazy"
                  onLoad={() => setLoadedUrls((prev) => ({ ...prev, [photo.imageUrl]: true }))}
                  onError={() => setFailedUrls((prev) => ({ ...prev, [photo.imageUrl]: true }))}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    opacity: isThumbLoaded ? 1 : 0,
                    transition: "opacity 180ms ease",
                  }}
                />
              </button>
            );
          })}
        </div>
      )}
    </AppCard>
  );
}
