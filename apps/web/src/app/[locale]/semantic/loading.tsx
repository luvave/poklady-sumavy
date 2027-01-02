import { AppContainer, AppSkeleton, AppStack, LoadingSkeletonGrid } from "@poklady/ui";

export default function SemanticLoading() {
  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="md">
        <AppSkeleton height={34} width={340} radius="md" />
        <AppSkeleton height={18} width={480} radius="sm" />
        <AppSkeleton height={220} radius="lg" />
        <LoadingSkeletonGrid count={4} />
      </AppStack>
    </AppContainer>
  );
}
