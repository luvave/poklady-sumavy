import type { SVGProps } from "react";

export type UiIconName =
  | "map"
  | "history"
  | "clock"
  | "camera"
  | "users"
  | "sparkles"
  | "mountain"
  | "castle"
  | "church"
  | "trees"
  | "factory"
  | "home"
  | "store"
  | "wheat"
  | "hammer"
  | "compass"
  | "sun"
  | "link"
  | "external"
  | "info"
  | "calendar"
  | "pin"
  | "shuffle"
  | "shield"
  | "waves"
  | "eye"
  | "search"
  | "close"
  | "github"
  | "linkedin"
  | "mapyCz"
  | "film"
  | "book"
  | "grid"
  | "table"
  | "arrowRight"
  | "mail"
  | "zoomIn"
  | "zoomOut"
  | "focus"
  | "maximize"
  | "minimize"
  | "layers"
  | "compareArrows";

export interface UiIconProps extends SVGProps<SVGSVGElement> {
  name: UiIconName;
  size?: number;
}

const ICON_PATHS: Record<UiIconName, string> = {
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-3v15m6-12v15",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2",
  clock: "M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0z",
  camera:
    "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  users:
    "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75",
  sparkles:
    "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zm7 12l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z",
  mountain: "M3 20h18L14 6l-4 7-3-4-4 11z",
  castle: "M3 21h18M5 21V7l2-2V3h2v2h2V3h2v2h2V3h2v2l2 2v14M9 21v-6a3 3 0 0 1 6 0v6",
  church: "M12 2v5m-2-3h4M5 21h14V11l-7-4-7 4v10zm5 0v-5a2 2 0 0 1 4 0v5",
  trees: "M12 3l-5 8h3l-4 7h12l-4-7h3l-5-8zm0 15v3",
  factory: "M2 20h20V8l-6 4V8l-6 4V4H2v16zm5-4h2m4 0h2m4 0h1",
  home: "M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10z",
  store: "M3 9l1-5h16l1 5M4 9v11h16V9M9 20v-6h6v6",
  wheat:
    "M12 22V6m0 4c-2-2-4-2-5-2 0 2 1 4 5 5m0-3c2-2 4-2 5-2 0 2-1 4-5 5m0 0c-2-2-4-2-5-2 0 2 1 4 5 5m0-3c2-2 4-2 5-2 0 2-1 4-5 5",
  hammer: "M14 4l6 6-3 3-6-6 3-3zM11 7L3 15l3 3 8-8",
  compass: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4 6l-2.5 6.5L7 17l2.5-6.5L16 8z",
  sun: "M12 3v2m0 14v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M3 12h2m14 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7",
  external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6m4-3h6v6m-11 5L21 3",
  info: "M12 16v-4m0-4h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z",
  calendar:
    "M16 2v4M8 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  pin: "M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10zm0-8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  shuffle: "M16 3h5v5M4 20L21 3m0 13v5h-5m-1-6l6 6M4 4l5 5",
  shield: "M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7l8-4z",
  waves:
    "M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2l-4.35-4.35",
  close: "M18 6L6 18M6 6l12 12",
  github:
    "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22",
  linkedin:
    "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
  mapyCz:
    "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z",
  film: "M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z",
  grid: "M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z",
  table: "M3 5h18v14H3V5zm0 5h18M9 5v14",
  arrowRight: "M5 12h14m-6-6l6 6-6 6",
  mail: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2l8 6 8-6",
  zoomIn: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2l-4.35-4.35M11 8v6M8 11h6",
  zoomOut: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2l-4.35-4.35M8 11h6",
  focus: "M12 2v3m0 14v3M2 12h3m14 0h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  maximize:
    "M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3",
  minimize: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7",
  layers: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  compareArrows: "M8 7l-4 4 4 4M4 11h16M16 17l4-4-4-4M20 13H4",
};

export function UiIcon({ name, size = 16, style, ...rest }: UiIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle", ...style }}
      {...rest}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
