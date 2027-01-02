import { AppCard, AppContainer, AppGroup, AppSimpleGrid, AppSkeleton, AppStack } from "@poklady/ui";

export default function PlaceDetailLoading() {
  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="lg">
        <AppSkeleton height={38} width={220} radius="md" />

        <AppStack gap="xs">
          <AppGroup gap="xs">
            <AppSkeleton height={24} width={120} radius="xl" />
            <AppSkeleton height={24} width={90} radius="xl" />
          </AppGroup>
          <AppSkeleton height={40} width="60%" radius="md" />
          <AppSkeleton height={20} width="40%" radius="sm" />
        </AppStack>

        <AppSimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
          <div style={{ gridColumn: "span 2" }}>
            <AppSkeleton height={340} radius="lg" />
          </div>
          <AppCard padding="lg" radius="lg" withBorder>
            <AppStack gap="sm">
              <AppSkeleton height={22} width="70%" />
              <AppSkeleton height={16} width="100%" />
              <AppSkeleton height={16} width="90%" />
              <AppSkeleton height={16} width="80%" />
              <AppSkeleton height={36} width="100%" mt="md" radius="md" />
            </AppStack>
          </AppCard>
        </AppSimpleGrid>

        <AppCard padding="lg" radius="lg" withBorder>
          <AppStack gap="sm">
            <AppSkeleton height={24} width={240} />
            <AppSkeleton height={280} radius="md" />
          </AppStack>
        </AppCard>
      </AppStack>
    </AppContainer>
  );
}
