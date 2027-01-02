import { AppContainer, AppGroup, AppSkeleton, AppStack, LoadingSkeletonGrid } from "@poklady/ui";

export default function ExploreLoading() {
  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="md">
        <div>
          <AppSkeleton height={34} width={280} radius="md" mb={8} />
          <AppSkeleton height={18} width={440} radius="sm" />
        </div>
        <AppGroup gap="sm" wrap="wrap">
          <AppSkeleton height={40} style={{ flex: 1, minWidth: 220 }} radius="md" />
          <AppSkeleton height={40} width={260} radius="md" />
          <AppSkeleton height={40} width={150} radius="md" />
        </AppGroup>
        <LoadingSkeletonGrid count={6} />
      </AppStack>
    </AppContainer>
  );
}
