"use client";

import {
  AppAnchor,
  AppBurger,
  AppButton,
  AppContainer,
  AppDrawer,
  AppGroup,
  AppMenu,
  AppStack,
  AppText,
} from "@poklady/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent, type ReactNode, useEffect, useState } from "react";
import { CookieBanner } from "@/features/legal/cookie-banner";
import { ATLAS_RESET_EVENT } from "@/lib/atlas-config";
import { LOCALE_OPTIONS, tLocale, type Locale } from "@/lib/i18n";

interface SiteShellProps {
  locale: Locale;
  children: ReactNode;
}

function LocaleFlag({ code }: { code: Locale }) {
  if (code === "cs") {
    return (
      <svg
        width="18"
        height="13"
        viewBox="0 0 18 12"
        aria-hidden="true"
        style={{ borderRadius: 2, boxShadow: "0 0 0 1px rgba(0,0,0,0.08)", flexShrink: 0 }}
      >
        <rect width="18" height="6" fill="#ffffff" />
        <rect y="6" width="18" height="6" fill="#d7141a" />
        <polygon points="0,0 9,6 0,12" fill="#11457e" />
      </svg>
    );
  }
  if (code === "de") {
    return (
      <svg
        width="18"
        height="13"
        viewBox="0 0 18 12"
        aria-hidden="true"
        style={{ borderRadius: 2, boxShadow: "0 0 0 1px rgba(0,0,0,0.08)", flexShrink: 0 }}
      >
        <rect width="18" height="4" fill="#111111" />
        <rect y="4" width="18" height="4" fill="#dd0000" />
        <rect y="8" width="18" height="4" fill="#ffce00" />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="13"
      viewBox="0 0 18 12"
      aria-hidden="true"
      style={{ borderRadius: 2, boxShadow: "0 0 0 1px rgba(0,0,0,0.08)", flexShrink: 0 }}
    >
      <rect width="18" height="12" fill="#012169" />
      <path d="M0 0 L18 12 M18 0 L0 12" stroke="#ffffff" strokeWidth="2.4" />
      <path d="M0 0 L18 12 M18 0 L0 12" stroke="#c8102e" strokeWidth="1.2" />
      <path d="M9 0 V12 M0 6 H18" stroke="#ffffff" strokeWidth="3.6" />
      <path d="M9 0 V12 M0 6 H18" stroke="#c8102e" strokeWidth="2" />
    </svg>
  );
}

export function SiteShell({ locale, children }: SiteShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const pathname = usePathname() ?? `/${locale}`;
  const homeHref = `/${locale}`;
  const getSwitchedPath = (targetLocale: Locale) => {
    if (/^\/(cs|en|de)(\/|$)/.test(pathname)) {
      return pathname.replace(/^\/(cs|en|de)/, `/${targetLocale}`);
    }
    return `/${targetLocale}`;
  };

  // Complete top progress bar whenever route finishes transitioning
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  // Show immediate visual feedback on any internal navigation click
  useEffect(() => {
    const onDocumentClick = (event: globalThis.MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href === pathname || href === `${pathname}/`) return;
      setIsNavigating(true);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => document.removeEventListener("click", onDocumentClick, true);
  }, [pathname]);

  const handleHomeClick = (event: MouseEvent<HTMLAnchorElement>) => {
    setDrawerOpen(false);
    if (pathname === homeHref || pathname === `${homeHref}/`) {
      event.preventDefault();
      window.dispatchEvent(new CustomEvent(ATLAS_RESET_EVENT));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const navItems = [
    {
      href: `/${locale}`,
      label: tLocale(locale, {
        cs: "Atlas",
        en: "Atlas",
        de: "Atlas",
      }),
    },
    {
      href: `/${locale}/categories/${locale === "cs" ? "zanikle-obce" : "vanished-villages"}`,
      label: tLocale(locale, {
        cs: "Zaniklé obce",
        en: "Vanished Villages",
        de: "Verschwundene Dörfer",
      }),
    },
    {
      href: `/${locale}/local`,
      label: tLocale(locale, {
        cs: "Lokální produkty",
        en: "Local Products",
        de: "Regionale Produkte",
      }),
    },
    {
      href: `/${locale}/semantic`,
      label: tLocale(locale, {
        cs: "Souvislosti",
        en: "Connections",
        de: "Verbindungen",
      }),
    },
    {
      href: `/${locale}/architecture`,
      label: tLocale(locale, { cs: "O aplikaci", en: "About App", de: "Über die App" }),
    },
    {
      href: `/${locale}/about`,
      label: tLocale(locale, { cs: "O mně", en: "About Me", de: "Über mich" }),
    },
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid #e2ebe5",
        }}
      >
        {isNavigating ? (
          <div
            role="progressbar"
            aria-label={locale === "cs" ? "Načítání stránky" : "Loading page"}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: "linear-gradient(90deg, #1e5233 0%, #3d9960 50%, #c88a2e 100%)",
              opacity: 0.95,
              transition: "opacity 150ms ease",
            }}
          />
        ) : null}
        <AppContainer size="xl" py={12}>
          <AppGroup justify="space-between" align="center" wrap="nowrap">
            <Link
              href={homeHref}
              onClick={handleHomeClick}
              aria-label={
                locale === "cs"
                  ? "Poklady Šumavy — návrat na domovskou stránku"
                  : "Poklady Šumavy — return to homepage"
              }
              style={{
                textDecoration: "none",
                color: "#1e5233",
                fontWeight: 800,
                fontSize: 19,
                letterSpacing: "-0.02em",
                fontFamily: "var(--font-fraunces), Georgia, serif",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              Poklady Šumavy
            </Link>

            <AppGroup gap={6} visibleFrom="md" wrap="nowrap">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="poklady-nav-link"
                    style={{
                      textDecoration: "none",
                      fontSize: 14,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                      padding: "6px 10px",
                      borderRadius: 8,
                      background: isActive ? "#e6f2ea" : "transparent",
                      color: isActive ? "#1e5233" : "#3a4f42",
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </AppGroup>

            <AppGroup gap="xs">
              <AppMenu
                position="bottom-end"
                withinPortal={false}
                shadow="sm"
                width={150}
                transitionProps={{ duration: 100 }}
              >
                <AppMenu.Target>
                  <AppButton
                    size="xs"
                    variant="light"
                    color="spruce"
                    leftSection={<LocaleFlag code={locale} />}
                    aria-label={tLocale(locale, {
                      cs: "Vybrat jazyk",
                      en: "Select language",
                      de: "Sprache wählen",
                    })}
                  >
                    {locale.toUpperCase()} ▾
                  </AppButton>
                </AppMenu.Target>
                <AppMenu.Dropdown style={{ zIndex: 250 }}>
                  {LOCALE_OPTIONS.map((opt) => {
                    const active = opt.code === locale;
                    return (
                      <AppMenu.Item
                        key={opt.code}
                        component={Link}
                        href={getSwitchedPath(opt.code)}
                        leftSection={<LocaleFlag code={opt.code} />}
                        style={{
                          fontWeight: active ? 700 : 500,
                          color: active ? "#1e5233" : "#22382b",
                          background: active ? "#eef5f0" : "transparent",
                          minHeight: 38,
                        }}
                      >
                        {opt.nativeLabel}
                      </AppMenu.Item>
                    );
                  })}
                </AppMenu.Dropdown>
              </AppMenu>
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
        zIndex={300}
      >
        <AppStack gap="xs">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              style={{
                textDecoration: "none",
                color: "#1e5233",
                fontWeight: 600,
                fontSize: 16,
                minHeight: 44,
                display: "flex",
                alignItems: "center",
              }}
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
          padding: "16px 0",
        }}
      >
        <AppContainer size="xl">
          <AppGroup justify="space-between" align="center" wrap="wrap" gap="sm">
            <AppText size="xs" c="dimmed">
              © Poklady Šumavy · © OpenStreetMap
            </AppText>
            <AppGroup gap="md">
              <AppAnchor component={Link} href={`/${locale}/architecture`} size="xs">
                {tLocale(locale, { cs: "O aplikaci", en: "About App", de: "Über die App" })}
              </AppAnchor>
              <AppAnchor component={Link} href={`/${locale}/legal`} size="xs">
                {tLocale(locale, {
                  cs: "Licence & GDPR",
                  en: "Licenses & GDPR",
                  de: "Lizenzen & DSGVO",
                })}
              </AppAnchor>
              <AppAnchor component={Link} href={`/${locale}/about`} size="xs">
                {tLocale(locale, { cs: "O mně", en: "About Me", de: "Über mich" })}
              </AppAnchor>
            </AppGroup>
          </AppGroup>
        </AppContainer>
      </footer>

      <CookieBanner locale={locale} />
    </div>
  );
}
