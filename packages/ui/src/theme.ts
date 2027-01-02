import { createTheme, type MantineColorsTuple } from "@mantine/core";

const spruce: MantineColorsTuple = [
  "#eef5f0",
  "#dce9e0",
  "#b5d1be",
  "#8cb89b",
  "#69a27d",
  "#53946a",
  "#478d60",
  "#387950",
  "#2e6c45",
  "#1e5233",
];

const amber: MantineColorsTuple = [
  "#fdf6e9",
  "#f8ead0",
  "#f0d49f",
  "#e8bc6a",
  "#e1a83f",
  "#dd9b24",
  "#db9515",
  "#c28009",
  "#ad7103",
  "#966000",
];

export const sumavaTheme = createTheme({
  primaryColor: "spruce",
  primaryShade: 8,
  defaultRadius: "md",
  fontFamily:
    "var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  headings: {
    fontFamily: "var(--font-fraunces), Georgia, 'Times New Roman', serif",
    fontWeight: "700",
  },
  colors: {
    spruce,
    amber,
  },
  components: {
    Card: {
      defaultProps: {
        withBorder: true,
        shadow: "xs",
        radius: "md",
      },
    },
    Button: {
      defaultProps: {
        radius: "md",
      },
    },
    Badge: {
      defaultProps: {
        radius: "sm",
      },
    },
  },
});
