import {
  AppAnchor,
  AppBadge,
  AppCard,
  AppContainer,
  AppGroup,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
  UiIcon,
} from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SmartImage } from "@/components/smart-image";
import { isValidLocale, tLocale } from "@/lib/i18n";
import { buildLocalizedMetadata, getSiteUrl } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return buildLocalizedMetadata({
    locale,
    title: tLocale(locale, {
      cs: "O mně — Lukáš | React & Full-Stack vývojář ze Šumavy",
      en: "About Me — Lukáš | React & Full-Stack Developer from Šumava",
      de: "Über mich — Lukáš | React & Full-Stack Entwickler aus dem Böhmerwald",
    }),
    description: tLocale(locale, {
      cs: "Lukáš — seniorní vývojář se specializací na React, TypeScript, Next.js a .NET. Autor aplikace Poklady Šumavy.",
      en: "Lukáš — Senior Developer focused on React, TypeScript, Next.js, and .NET. Creator of Poklady Šumavy.",
      de: "Lukáš — Senior Entwickler für React, TypeScript, Next.js und .NET. Autor von Poklady Šumavy.",
    }),
    csPath: "/cs/about",
    enPath: "/en/about",
    dePath: "/de/about",
  });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const coreSkills = [
    "React",
    "TypeScript",
    "Next.js",
    "Frontend Architecture",
    "UI/UX & Accessibility",
    ".NET / C#",
    "ASP.NET Core",
    "Semantic Web (RDF / JSON-LD)",
    "Agile / Scrum",
    "PostgreSQL / PostGIS",
    "REST & OpenAPI",
    "Performance & SEO",
    "Docker & CI/CD",
    "Cloud Architecture",
  ];

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Lukáš",
    jobTitle: "Senior React & Frontend Developer",
    url: `${getSiteUrl()}/${locale}/about`,
    email: "mailto:vevar.lukas@gmail.com",
    sameAs: ["https://github.com/luvave"],
    knowsAbout: coreSkills,
  };

  return (
    <AppContainer size="lg" py="xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <AppStack gap="xl">
        {/* Hero Portfolio Card with Clean Styled Portrait */}
        <AppCard
          withBorder
          radius="lg"
          p={{ base: "lg", sm: "xl" }}
          style={{
            background: "linear-gradient(135deg, #ffffff 0%, #f3f8f5 100%)",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 28,
              alignItems: "center",
            }}
          >
            {/* Clean Portrait Frame */}
            <div style={{ display: "flex", justifyContent: "center" }}>
              <div
                style={{
                  position: "relative",
                  width: 244,
                  height: 244,
                  borderRadius: 28,
                  padding: 6,
                  background: "linear-gradient(145deg, #1f5a3f 0%, #3d8b63 55%, #c8963e 100%)",
                  boxShadow: "0 20px 44px rgba(15, 36, 24, 0.18)",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: 22,
                    overflow: "hidden",
                    background: "#1f5a3f",
                    border: "3px solid #ffffff",
                  }}
                >
                  <SmartImage
                    src="/lukas-portrait.png"
                    alt="Lukáš — Senior React & Frontend Developer"
                    width="100%"
                    height="100%"
                    borderRadius={19}
                    loading="eager"
                    style={{
                      objectPosition: "center top",
                      filter: "contrast(1.04) saturate(1.06)",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Bio & CTA */}
            <AppStack gap="sm">
              <AppGroup gap="xs">
                <AppBadge color="spruce" variant="light" size="md">
                  {tLocale(locale, {
                    cs: "Senior React & Frontend Developer",
                    en: "Senior React & Frontend Developer",
                    de: "Senior React & Frontend Entwickler",
                  })}
                </AppBadge>
                <AppBadge color="amber" variant="light" size="md">
                  {tLocale(locale, {
                    cs: "Full-Stack (.NET)",
                    en: "Full-Stack (.NET)",
                    de: "Full-Stack (.NET)",
                  })}
                </AppBadge>
              </AppGroup>

              <AppTitle order={1} fz={{ base: 30, sm: 38 }} lh={1.15}>
                {tLocale(locale, {
                  cs: "Ahoj, jsem Lukáš",
                  en: "Hi, I'm Lukáš",
                  de: "Hallo, ich bin Lukáš",
                })}
              </AppTitle>

              <AppText size="md" lh={1.7} c="dimmed">
                {tLocale(locale, {
                  cs: "Pocházím ze Šumavy a dlouhodobě se věnuji vývoji webových aplikací. Moje hlavní parketa je React, TypeScript a moderní frontend, ale doma jsem i na backendu v .NET (C#). Místo obyčejného statického portfolia jsem se rozhodl postavit Poklady Šumavy — reálnou aplikaci o kraji, který mám rád.",
                  en: "I'm a web developer from Šumava focused primarily on React, TypeScript, and modern frontend, backed by solid .NET (C#) experience. Instead of a static CV site, I built Poklady Šumavy — a real working app about the region I grew up in.",
                  de: "Ich komme aus dem Böhmerwald und entwickle Webanwendungen mit Schwerpunkt auf React, TypeScript und modernem Frontend sowie .NET (C#) im Backend. Statt eines statischen Portfolios habe ich Poklady Šumavy als echte Anwendung über meine Heimat gebaut.",
                })}
              </AppText>

              <AppGroup gap="sm" mt="xs" wrap="wrap">
                <a
                  href="https://github.com/luvave"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="poklady-hover-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 16px",
                    borderRadius: 8,
                    background: "#1f5a3f",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: 14,
                    textDecoration: "none",
                  }}
                >
                  <UiIcon name="github" size={16} />
                  <span>GitHub (@luvave)</span>
                  <UiIcon name="external" size={13} />
                </a>
                <a
                  href="mailto:vevar.lukas@gmail.com"
                  className="poklady-hover-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 16px",
                    borderRadius: 8,
                    background: "#fdf3e6",
                    color: "#8a5210",
                    fontWeight: 600,
                    fontSize: 14,
                    textDecoration: "none",
                  }}
                >
                  <UiIcon name="mail" size={16} />
                  <span>vevar.lukas@gmail.com</span>
                </a>
                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="poklady-hover-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 16px",
                    borderRadius: 8,
                    background: "#e8f0fe",
                    color: "#0a66c2",
                    fontWeight: 600,
                    fontSize: 14,
                    textDecoration: "none",
                  }}
                >
                  <UiIcon name="linkedin" size={16} />
                  <span>LinkedIn</span>
                  <UiIcon name="external" size={13} />
                </a>
              </AppGroup>
            </AppStack>
          </div>
        </AppCard>

        {/* Core Technologies & Skills */}
        <AppCard withBorder radius="md" p="lg">
          <AppTitle order={2} fz={20} mb="sm">
            {tLocale(locale, {
              cs: "Technologie a dovednosti",
              en: "Technologies & Skills",
              de: "Technologien & Skills",
            })}
          </AppTitle>
          <AppGroup gap="xs" wrap="wrap">
            {coreSkills.map((skill, idx) => (
              <AppBadge key={skill} size="lg" variant={idx < 3 ? "filled" : "light"} color="spruce">
                {skill}
              </AppBadge>
            ))}
          </AppGroup>
        </AppCard>

        {/* Numbered 1-2-3 Focus Areas (single clean badge per card, no duplicate numbers) */}
        <AppSimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
          <AppCard withBorder radius="md" p="lg" className="poklady-hover-card">
            <AppBadge color="spruce" variant="filled" size="sm" mb="xs">
              1.
            </AppBadge>
            <AppTitle order={3} fz={18} mb="xs">
              {tLocale(locale, {
                cs: "React & frontend",
                en: "React & Frontend",
                de: "React & Frontend",
              })}
            </AppTitle>
            <AppText size="sm" c="dimmed" lh={1.65}>
              {tLocale(locale, {
                cs: "Moje hlavní specializace. Stavím rychlá a přehledná webová rozhraní v Reactu, TypeScriptu a Next.js tak, aby se dobře používala na počítači i na mobilu.",
                en: "My main specialization. I build fast, clear web interfaces in React, TypeScript, and Next.js that feel great on both desktop and mobile.",
                de: "Mein Schwerpunkt. Ich baue schnelle, übersichtliche Oberflächen mit React, TypeScript und Next.js für Desktop und Mobilgeräte.",
              })}
            </AppText>
          </AppCard>

          <AppCard withBorder radius="md" p="lg" className="poklady-hover-card">
            <AppBadge color="spruce" variant="light" size="sm" mb="xs">
              2.
            </AppBadge>
            <AppTitle order={3} fz={18} mb="xs">
              {tLocale(locale, {
                cs: "Backend v .NET & data",
                en: ".NET Backend & Data",
                de: ".NET Backend & Daten",
              })}
            </AppTitle>
            <AppText size="sm" c="dimmed" lh={1.65}>
              {tLocale(locale, {
                cs: "Píšu přehledné API v .NET (C#), pracuji s PostgreSQL, sémantickým webem a otevřenými daty. Hlídám si výkon, čistý kód a automatické testy.",
                en: "I write clean .NET (C#) APIs, work with PostgreSQL, Semantic Web, and open data, keeping performance and automated tests front of mind.",
                de: "Ich entwickle saubere .NET (C#) APIs, arbeite mit PostgreSQL, Semantic Web und offenen Daten — mit Fokus auf Performance und Tests.",
              })}
            </AppText>
          </AppCard>

          <AppCard withBorder radius="md" p="lg" className="poklady-hover-card">
            <AppBadge color="amber" variant="light" size="sm" mb="xs">
              3.
            </AppBadge>
            <AppTitle order={3} fz={18} mb="xs">
              {tLocale(locale, {
                cs: "Spolupráce & Agile",
                en: "Delivery & Agile",
                de: "Zusammenarbeit & Agile",
              })}
            </AppTitle>
            <AppText size="sm" c="dimmed" lh={1.65}>
              {tLocale(locale, {
                cs: "Jsem zvyklý pracovat agilně (Scrum), dotahovat věci od prvního návrhu až po nasazení do cloudu a řešit i praktické detaily jako rychlost, analytiku a SEO.",
                en: "Comfortable working in Agile/Scrum teams, taking features from initial idea to cloud production, including speed, analytics, and SEO.",
                de: "Erfahren in Agile/Scrum-Teams — von der ersten Idee bis zum Cloud-Deployment inklusive Performance, Analytics und SEO.",
              })}
            </AppText>
          </AppCard>
        </AppSimpleGrid>

        {/* Contact Strip */}
        <AppCard withBorder radius="md" p="lg" style={{ background: "#f7faf8" }}>
          <AppGroup justify="space-between" wrap="wrap" gap="md">
            <div>
              <AppTitle order={3} fz={18}>
                {tLocale(locale, {
                  cs: "Ozvěte se mi",
                  en: "Get in Touch",
                  de: "Kontakt",
                })}
              </AppTitle>
              <AppText size="sm" c="dimmed" mt={4}>
                {tLocale(locale, {
                  cs: "Máte zajímavý projekt, hledáte React / Full-Stack vývojáře nebo tip na místo na Šumavě? Napište.",
                  en: "Have an interesting project, looking for a React / Full-Stack developer, or want to suggest a Šumava spot? Drop me a line.",
                  de: "Hast du ein spannendes Projekt oder suchst einen React / Full-Stack Entwickler? Schreib mir einfach.",
                })}
              </AppText>
            </div>
            <AppGroup gap="md" wrap="wrap">
              <AppAnchor
                href="mailto:vevar.lukas@gmail.com"
                fw={600}
                size="sm"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <UiIcon name="mail" size={16} />
                <span>vevar.lukas@gmail.com</span>
              </AppAnchor>
              <AppAnchor
                href="https://github.com/luvave"
                target="_blank"
                rel="noopener noreferrer"
                fw={600}
                size="sm"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <UiIcon name="github" size={16} />
                <span>github.com/luvave</span>
              </AppAnchor>
            </AppGroup>
          </AppGroup>
        </AppCard>
      </AppStack>
    </AppContainer>
  );
}
