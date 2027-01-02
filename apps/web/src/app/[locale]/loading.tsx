import { AppContainer, AppLoader, AppStack, AppText } from "@poklady/ui";

export default function LocaleLoading() {
  return (
    <AppContainer size="xl" py="xl">
      <AppStack align="center" justify="center" gap="sm" style={{ minHeight: "58vh" }}>
        <AppLoader size="lg" color="spruce" />
        <AppText size="sm" c="dimmed" fw={500}>
          Načítám Atlas Šumavy…
        </AppText>
      </AppStack>
    </AppContainer>
  );
}
