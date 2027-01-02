import "@poklady/ui/styles";
import "./globals.css";
import { UiColorSchemeScript, UiProvider } from "@poklady/ui";
import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth";
import { QueryProvider } from "@/lib/query";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Poklady Šumavy",
  description:
    "Bilingual interactive guide to Šumava nature, history, vanished villages, and local farms.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="cs"
      className={`${plusJakartaSans.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <head>
        <UiColorSchemeScript />
      </head>
      <body>
        <AuthProvider>
          <QueryProvider>
            <UiProvider>{children}</UiProvider>
          </QueryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
