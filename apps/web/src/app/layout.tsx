import "@poklady/ui/styles";
import { UiColorSchemeScript, UiProvider } from "@poklady/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth";
import { QueryProvider } from "@/lib/query";

export const metadata: Metadata = {
  title: "Poklady Šumavy",
  description:
    "Bilingual interactive guide to Šumava nature, history, vanished villages, and local farms.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="cs" suppressHydrationWarning>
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
