"use client";

import {
  AppAnchor,
  AppBurger,
  AppButton,
  AppContainer,
  AppDivider,
  AppDrawer,
  AppGroup,
  AppStack,
  AppText,
} from "@poklady/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { CookieBanner } from "@/features/legal/cookie-banner";
import type { Locale } from "@/lib/i18n";

interface SiteShellProps {
  locale: Locale;
  children: ReactNode;
}

export function SiteShell({ locale, children }: SiteShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname() ?? `/${locale}`;
  const otherLocale: Locale = locale === "cs" ? "en" : "cs";
  const switchedPath = pathname.replace(/^\/(cs|en)/, `/${otherLocale}`);

  const navItems = [
    { href: `/${locale}`, label: locale === "cs" ? "Sémantický atlas" : "Semantic Atlas" },
    {
      href: `/${locale}/categories/${locale === "cs" ? "zanikle-obce" : "vanished-villages"}`,
      label: locale === "cs" ? "Zaniklé obce" : "Vanished Villages",
    },
    {
      href: `/${locale}/explore`,
      label: locale === "cs" ? "Katalog & výrobci" : "Catalog & Producers",
    },
    { href: `/${locale}/architecture`, label: locale === "cs" ? "Architektura" : "Architecture" },
    { href: `/${locale}/legal`, label: locale === "cs" ? "Licence" : "Legal" },
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          background: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid #e2ebe5",
        }}
      >
        <AppContainer size="xl" py={12}>
          <AppGroup justify="space-between" align="center" wrap="nowrap">
            <Link
              href={`/${locale}`}
              style={{
                textDecoration: "none",
                color: "#1e5233",
                fontWeight: 800,
                fontSize: 19,
                letterSpacing: "-0.02em",
                fontFamily: "var(--font-fraunces), Georgia, serif",
              }}
            >
              Poklady Šumavy
            </Link>

            <AppGroup gap="md" visibleFrom="md">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      textDecoration: "none",
                      fontSize: 14,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? "#1e5233" : "#3a4f42",
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </AppGroup>

            <AppGroup gap="xs">
              <Link href={switchedPath} style={{ textDecoration: "none" }}>
                <AppButton size="xs" variant="light" color="spruce">
                  {otherLocale.toUpperCase()}
                </AppButton>
              </Link>
              <AppBurger
                opened={drawerOpen}
                onClick={() => setDrawerOpen((o) => !o)}
                hiddenFrom="md"
                size="sm"
                aria-label="Toggle navigation"
              />
            </AppGroup>
          </AppGroup>
        </AppContainer>
      </header>

      <AppDrawer
        opened={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Poklady Šumavy"
        size="xs"
      >
        <AppStack gap="sm">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              style={{ textDecoration: "none", color: "#1e5233", fontWeight: 600, fontSize: 16 }}
            >
              {item.label}
            </Link>
          ))}
        </AppStack>
      </AppDrawer>

      <main style={{ flex: 1 }}>{children}</main>

      <footer
        style={{
          background: "#f7faf8",
          borderTop: "1px solid #e2ebe5",
          padding: "20px 0",
        }}
      >
        <AppContainer size="xl">
          <AppGroup justify="space-between" align="center" wrap="wrap" gap="sm">
            <AppText size="xs" c="dimmed">
              Poklady Šumavy · Data: Wikidata (CC0) · OpenStreetMap (ODbL) · CENIA &amp; ČÚZK
              (historické mapy &amp; Lidar) · Open-Meteo (CC BY 4.0)
            </AppText>
            <AppGroup gap="md">
              <AppAnchor component={Link} href={`/${locale}/architecture`} size="xs">
                {locale === "cs" ? "Architektura" : "Architecture"}
              </AppAnchor>
              <AppAnchor component={Link} href={`/${locale}/legal`} size="xs">
                {locale === "cs" ? "Licence & GDPR" : "Licenses & GDPR"}
              </AppAnchor>
            </AppGroup>
          </AppGroup>
          <AppDivider my={8} opacity={0.4} />
          <AppText size="xs" c="dimmed">
            .NET 11 + PostgreSQL · Next.js 16 + React 19 + Mantine 9 + MapLibre GL WebGL
          </AppText>
        </AppContainer>
      </footer>

      <CookieBanner locale={locale} />
    </div>
  );
}
