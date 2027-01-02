import { AppContainer, AppSimpleGrid, AppSkeleton, AppStack } from "@poklady/ui";

export default function LocalProductsLoading() {
  return (
    <AppContainer size="xl" py="xl">
      <AppStack gap="lg">
        <div>
          <AppSkeleton height={24} width={180} radius="xl" mb="xs" />
          <AppSkeleton height={38} width={420} radius="md" />
          <AppSkeleton height={18} width="65%" radius="sm" mt={8} />
        </div>
        <AppSkeleton height={104} radius="md" />
        <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {Array.from({ length: 6 }).map((_, i) => (
            <AppSkeleton key={i} height={290} radius="md" />
          ))}
        </AppSimpleGrid>
      </AppStack>
    </AppContainer>
  );
}
