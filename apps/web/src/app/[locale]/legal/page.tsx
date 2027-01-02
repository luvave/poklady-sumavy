import {
  AppAnchor,
  AppBadge,
  AppCard,
  AppContainer,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, tLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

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
      cs: "Licence, zdroje dat, autorská práva & GDPR",
      en: "Licenses, Data Attributions, Copyright & GDPR",
      de: "Lizenzen, Datenquellen, Urheberrecht & DSGVO",
    }),
    description: tLocale(locale, {
      cs: "Kompletní přehled otevřených datových zdrojů, licencí mapových vrstev, fotografií, open-source softwaru a ochrany osobních údajů (GDPR).",
      en: "Complete overview of open data sources, map layer licenses, photo attributions, open-source software licenses, and GDPR privacy compliance.",
      de: "Vollständige Übersicht über offene Datenquellen, Kartenlizenzen, Bildnachweise, Open-Source-Software und Datenschutz (DSGVO).",
    }),
    csPath: "/cs/legal",
    enPath: "/en/legal",
    dePath: "/de/legal",
  });
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dataSources = [
    {
      name: "Wikidata",
      license: "CC0 1.0 Universal (Public Domain Dedication)",
      url: "https://www.wikidata.org/wiki/Wikidata:Licensing",
      scopeCs:
        "Strukturovaná fakta o šumavských entitách (souřadnice, nadmořské výšky, historické německé názvy, roky vzniku a zániku, památková čísla NPÚ, propojení na osobnosti a události).",
      scopeEn:
        "Structured facts about Šumava entities (coordinates, elevations, historical German names, founded/dissolved years, NPÚ heritage IDs, people and event links).",
      scopeDe:
        "Strukturierte Fakten zu Orten im Böhmerwald (Koordinaten, Höhen, historische deutsche Namen, Jahreszahlen, Verknüpfungen).",
    },
    {
      name: "Wikipedia (CS / EN / DE)",
      license: "CC BY-SA 4.0 & GFDL",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
      scopeCs:
        "Encyklopedické úryvky a historické kontexty míst. U každého textu je uveden přímý odkaz na zdrojový článek Wikipedie a jeho přispěvatele.",
      scopeEn:
        "Encyclopedic summaries and historical context. Each excerpt links directly to the source Wikipedia article and its contributors.",
      scopeDe:
        "Enzyklopädische Zusammenfassungen mit direktem Link zum jeweiligen Wikipedia-Artikel und dessen Autoren.",
    },
    {
      name: "Wikimedia Commons",
      license: "CC BY / CC BY-SA / CC0 / Public Domain (dle souboru)",
      url: "https://commons.wikimedia.org/wiki/Commons:Licensing",
      scopeCs:
        "Veškeré fotografie v galeriích pocházejí z Wikimedia Commons. Přímo u každé fotografie zobrazujeme jméno autora, konkrétní licenci a přímý odkaz na původní soubor.",
      scopeEn:
        "All gallery photographs come from Wikimedia Commons. Every image displays its author, exact license, and direct link to the original file.",
      scopeDe:
        "Alle Galeriefotos stammen aus Wikimedia Commons und zeigen Autor, konkrete Lizenz sowie Direktlink zur Originaldatei.",
    },
    {
      name: "OpenStreetMap & OpenFreeMap",
      license: "ODbL 1.0 (© OpenStreetMap contributors)",
      url: "https://www.openstreetmap.org/copyright",
      scopeCs:
        "Vektorový mapový podklad a databáze lokálních farem, sýráren, pekáren, minipivovarů a řemeslníků na Šumavě. Povinná atribuce © OpenStreetMap contributors je trvale zobrazena na každé mapě i v patičce.",
      scopeEn:
        "Vector base map and directory of local farms, dairies, bakeries, craft breweries, and artisans in Šumava. © OpenStreetMap contributors attribution is displayed on every map and in the footer.",
      scopeDe:
        "Vektor-Basiskarte sowie Verzeichnis regionaler Höfe, Bäckereien, Brauereien und Handwerker mit dauerhafter ODbL-Namensnennung.",
    },
    {
      name: "ČÚZK — Český úřad zeměměřický a katastrální",
      license: "Veřejné prohlížecí služby INSPIRE / WMS (© ČÚZK)",
      url: "https://geoportal.cuzk.cz/",
      scopeCs:
        "Současné letecké ortofoto ČR, Základní topografická mapa (ZTM), stínovaný reliéf Lidar (DMR 5G) a archivní mapové podklady zobrazované přes oficiální WMS služby.",
      scopeEn:
        "Current Czech aerial orthophoto, Basic Topographic Map (ZTM), Lidar hillshade (DMR 5G), and archival layers served via official WMS services.",
      scopeDe:
        "Aktuelle Orthofotos, topografische Karten und Lidar-Geländemodelle (DMR 5G) über offizielle ČÚZK-WMS-Dienste.",
    },
    {
      name: "CENIA — Národní geoportál INSPIRE",
      license: "Veřejné mapové služby WMS (© CENIA / ČÚZK / VGHMÚř)",
      url: "https://geoportal.gov.cz/",
      scopeCs:
        "Historické letecké ortofoto z 50. let 20. století, II. vojenské mapování (1836–1852) a III. vojenské mapování (1877–1880) využívané ve Stroji času.",
      scopeEn:
        "1950s historical aerial orthophoto, 2nd Military Survey (1836–1852), and 3rd Military Survey (1877–1880) used in the Time Machine.",
      scopeDe:
        "Historische Luftbilder der 1950er Jahre sowie II. (1836–1852) und III. (1877–1880) Militärische Landesaufnahme.",
    },
    {
      name: "Open-Meteo",
      license: "CC BY 4.0",
      url: "https://open-meteo.com/en/terms",
      scopeCs:
        "Živá meteorologická data (teplota, rychlost větru, počasí na místě) na detailech šumavských lokalit.",
      scopeEn:
        "Live weather forecasts (temperature, wind speed, conditions) on place detail pages.",
      scopeDe: "Aktuelle Wetterdaten (Temperatur, Windgeschwindigkeit) auf den Ortsdetailseiten.",
    },
    {
      name: "NPÚ — Památkový katalog & veřejné weby výrobců",
      license: "Odkazy & veřejná metadata Schema.org",
      url: "https://pamatkovykatalog.cz/",
      scopeCs:
        "Kulturní památky odkazují přímo do oficiálního Památkového katalogu NPÚ. U lokálních výrobců používáme výhradně veřejně publikované strukturované popisky (Schema.org) z jejich vlastních webů s přímým odkazem na výrobce. Mapy.cz a Google Maps nikdy neskrapujeme — na Mapy.cz vedeme pouze čisté odchozí navigační odkazy.",
      scopeEn:
        "Heritage monuments link directly to the official NPÚ Heritage Catalog. For local producers we only read publicly published structured website metadata with direct links back to the producer. We never scrape Google Maps or Mapy.cz — Mapy.cz is used strictly via outbound navigation links.",
      scopeDe:
        "Kulturdenkmäler verlinken direkt auf den offiziellen NPÚ-Katalog; Mapy.cz wird ausschließlich über ausgehende Navigationslinks genutzt.",
    },
  ];

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="xl">
        <div>
          <AppBadge color="spruce" variant="light" mb="xs">
            {tLocale(locale, {
              cs: "Právní transparentnost & otevřená data",
              en: "Legal Transparency & Open Data",
              de: "Rechtliche Transparenz & Offene Daten",
            })}
          </AppBadge>
          <AppTitle order={1}>
            {tLocale(locale, {
              cs: "Licence, zdroje dat & ochrana soukromí (GDPR)",
              en: "Licenses, Data Attributions & Privacy (GDPR)",
              de: "Lizenzen, Datenquellen & Datenschutz (DSGVO)",
            })}
          </AppTitle>
          <AppText c="dimmed" mt="xs" maw={820} lh={1.65}>
            {tLocale(locale, {
              cs: "Poklady Šumavy respektují autorská práva, licenční podmínky všech datových zdrojů i evropské nařízení GDPR. Níže je kompletní seznam všech použitých dat, mapových vrstev, fotografií a softwarových licencí.",
              en: "Poklady Šumavy strictly respects copyright, open-data licensing obligations, and EU GDPR. Below is the complete register of all data sources, map layers, photos, and software licenses.",
              de: "Poklady Šumavy achtet strikt alle Urheberrechte, Open-Data-Lizenzen und die EU-DSGVO. Nachfolgend findest du das vollständige Quellen- und Lizenzverzeichnis.",
            })}
          </AppText>
        </div>

        {/* 1. Complete Data & Map Sources Table */}
        <div>
          <AppTitle order={2} fz={22} mb="md">
            {tLocale(locale, {
              cs: "1. Datové zdroje, mapové vrstvy & fotografie",
              en: "1. Data Sources, Map Layers & Photographs",
              de: "1. Datenquellen, Kartenebenen & Fotografien",
            })}
          </AppTitle>
          <AppSimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {dataSources.map((src) => (
              <AppCard key={src.name} withBorder p="md" radius="md">
                <AppStack gap={6}>
                  <AppTitle order={3} fz={16}>
                    {src.name}
                  </AppTitle>
                  <AppBadge color="spruce" variant="light" size="sm" w="fit-content">
                    {src.license}
                  </AppBadge>
                  <AppText size="sm" lh={1.6}>
                    {locale === "cs" ? src.scopeCs : locale === "de" ? src.scopeDe : src.scopeEn}
                  </AppText>
                  <AppAnchor href={src.url} target="_blank" rel="noopener noreferrer" size="xs">
                    {src.url} ↗
                  </AppAnchor>
                </AppStack>
              </AppCard>
            ))}
          </AppSimpleGrid>
        </div>

        {/* 2. Open-Source Software Licenses */}
        <AppCard withBorder p="lg" radius="md">
          <AppTitle order={2} fz={20} mb="xs">
            {tLocale(locale, {
              cs: "2. Open-source softwarové licence",
              en: "2. Open-Source Software Licenses",
              de: "2. Open-Source-Softwarelizenzen",
            })}
          </AppTitle>
          <AppText size="sm" lh={1.65}>
            {tLocale(locale, {
              cs: "Aplikace používá výhradně permisivní open-source knihovny (MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0) — mimo jiné .NET, Next.js, React, Mantine, MapLibre GL a PostgreSQL/PostGIS. Každá změna v repozitáři prochází automatickou kontrolou licencí všech produkčních závislostí, aby se do projektu nedostal žádný balíček s neslučitelnou licencí.",
              en: "This application exclusively uses permissive open-source dependencies (MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0) including .NET, Next.js, React, Mantine, MapLibre GL, and PostgreSQL/PostGIS. Every change is automatically audited in CI to prevent incompatible licenses.",
              de: "Die Anwendung verwendet ausschließlich permissive Open-Source-Bibliotheken (MIT, Apache-2.0, BSD, ISC, MPL-2.0), die automatisch im CI geprüft werden.",
            })}
          </AppText>
        </AppCard>

        {/* 3. GDPR & Cookies */}
        <AppCard withBorder p="lg" radius="md" style={{ background: "#f7faf8" }}>
          <AppTitle order={2} fz={20} mb="xs">
            {tLocale(locale, {
              cs: "3. Ochrana osobních údajů (GDPR) & soubory cookies",
              en: "3. Privacy Policy (GDPR) & Cookies",
              de: "3. Datenschutz (DSGVO) & Cookies",
            })}
          </AppTitle>
          <AppStack gap="xs">
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "• Žádné reklamní ani sledovací cookies: Aplikace nepoužívá Google Analytics, reklamní pixely ani profilování uživatelů. Ukládáme pouze nezbytně nutné technické nastavení (např. potvrzení lišty cookies a zvolený jazyk).",
                en: "• No advertising or tracking cookies: This application does not use Google Analytics, ad pixels, or behavioral profiling. Only strictly necessary technical preferences (cookie banner acknowledgment and language choice) are stored.",
                de: "• Keine Werbe- oder Tracking-Cookies: Es werden weder Google Analytics noch Werbepixel eingesetzt — nur technisch notwendige Einstellungen.",
              })}
            </AppText>
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "• Veřejné údaje o firmách a provozovnách: Údaje o lokálních farmách a řemeslnících (název provozovny, poloha, web, otevírací doba) pocházejí výhradně z veřejně přístupných otevřených registrů OpenStreetMap a veřejných firemních webů. Pokud jste provozovatelem a přejete si údaj opravit nebo odstranit, ozvěte se přes kontakt na stránce O mně.",
                en: "• Public business listings: Local farm and craft listings (business name, coordinates, website, opening hours) originate strictly from public OpenStreetMap records and public business websites. Business owners may request corrections or removal at any time via the contact on the About Me page.",
                de: "• Öffentliche Betriebseinträge stammen aus OpenStreetMap und öffentlichen Websites; Betreiber können jederzeit Korrekturen oder Löschungen anfordern.",
              })}
            </AppText>
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "• Práva subjektu údajů (čl. 15–22 GDPR): Každý uživatel má právo na přístup ke svým údajům, jejich opravu, výmaz i omezení zpracování. Fotografie ani data třetích stran nikdy neprodáváme.",
                en: "• Data subject rights (GDPR Art. 15–22): Every user has the right of access, rectification, erasure, and restriction of processing. We never sell user data.",
                de: "• Betroffenenrechte (Art. 15–22 DSGVO): Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung.",
              })}
            </AppText>
          </AppStack>
        </AppCard>
      </AppStack>
    </AppContainer>
  );
}
