"use client";

import { ColorSchemeScript, MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import type { ReactNode } from "react";
import { sumavaTheme } from "./theme";

export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <MantineProvider theme={sumavaTheme} defaultColorScheme="light">
      <Notifications position="bottom-right" zIndex={500} limit={3} />
      {children}
    </MantineProvider>
  );
}

export function UiColorSchemeScript() {
  return <ColorSchemeScript defaultColorScheme="light" />;
}
