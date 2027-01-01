"use client";

import {
  AppAnchor,
  AppBox,
  AppBurger,
  AppContainer,
  AppDivider,
  AppDrawer,
  AppGroup,
  AppNavLink,
  AppStack,
  AppText,
  useUiDisclosure,
} from "@poklady/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppAuthControls } from "@/lib/auth";
import { getMessages, type Locale } from "@/lib/i18n";
import { CookieBanner } from "@/features/legal/cookie-banner";

export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [opened, { toggle, close }] = useUiDisclosure(false);
  const pathname = usePathname() ?? `/${locale}`;
  const t = getMessages(locale);

  const otherLocale: Locale = locale === "cs" ? "en" : "cs";
  const switchedPath = pathname.replace(/^\/(cs|en)/, `/${otherLocale}`);

  const navItems = [
    { href: `/${locale}`, label: t.nav.home },
    { href: `/${locale}/explore`, label: t.nav.explore },
    { href: `/${locale}/play`, label: t.nav.play },
    { href: `/${locale}/passport`, label: t.nav.passport },
    { href: `/${locale}/about`, label: t.nav.about },
    { href: `/${locale}/architecture`, label: t.nav.architecture },
  ];

  return (
    <AppBox
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#faf8f4",
      }}
    >
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(250, 248, 244, 0.94)",
          backdropFilter: "blur(8px)",
          borderBottom: "1px solid #e2e8e3",
        }}
      >
        <AppContainer size="lg" py="sm">
          <AppGroup justify="space-between" wrap="nowrap">
            <AppGroup gap="sm">
              <AppBurger
                opened={opened}
                onClick={toggle}
                hiddenFrom="md"
                size="sm"
                aria-label="Menu"
              />
              <Link
                href={`/${locale}`}
                style={{ textDecoration: "none", color: "#1e5233", fontWeight: 800, fontSize: 19 }}
              >
                {t.brand}
              </Link>
            </AppGroup>

            <AppGroup gap="md" visibleFrom="md">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    textDecoration: "none",
                    color: pathname === item.href ? "#1e5233" : "#334155",
                    fontWeight: pathname === item.href ? 700 : 500,
                    fontSize: 14,
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </AppGroup>

            <AppGroup gap="xs">
              <Link
                href={switchedPath}
                style={{
                  textDecoration: "none",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  padding: "4px 10px",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#1e5233",
                }}
              >
                {otherLocale.toUpperCase()}
              </Link>
              <AppAuthControls signInLabel={locale === "cs" ? "Přihlásit se" : "Sign in"} />
            </AppGroup>
          </AppGroup>
        </AppContainer>
      </header>

      <AppDrawer opened={opened} onClose={close} title={t.brand} size="xs">
        <AppStack gap="xs">
          {navItems.map((item) => (
            <AppNavLink
              key={item.href}
              component={Link}
              href={item.href}
              label={item.label}
              active={pathname === item.href}
              onClick={close}
            />
          ))}
        </AppStack>
      </AppDrawer>

      <main style={{ flex: 1 }}>{children}</main>

      <footer style={{ background: "#14291d", color: "#dbe6df", marginTop: 48 }}>
        <AppContainer size="lg" py="xl">
          <AppStack gap="xs">
            <AppGroup justify="space-between" wrap="wrap">
              <AppText size="sm" fw={600}>
                {t.footer.rights}
              </AppText>
              <AppGroup gap="md">
                <AppAnchor component={Link} href={`/${locale}/legal`} size="sm" c="gray.3">
                  {t.nav.legal}
                </AppAnchor>
                <AppAnchor component={Link} href={`/${locale}/architecture`} size="sm" c="gray.3">
                  {t.nav.architecture}
                </AppAnchor>
              </AppGroup>
            </AppGroup>
            <AppDivider color="rgba(255,255,255,0.12)" />
            <AppText size="xs" c="gray.4">
              {t.footer.dataSources}
            </AppText>
          </AppStack>
        </AppContainer>
      </footer>

      <CookieBanner locale={locale} />
    </AppBox>
  );
}
