"use client";

import { Alert, Button, Card, SimpleGrid, Skeleton, Stack, Text, Title } from "@mantine/core";

export function LoadingSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} padding="md">
          <Skeleton height={160} mb="sm" radius="sm" />
          <Skeleton height={20} width="70%" mb="xs" />
          <Skeleton height={14} width="95%" mb={6} />
          <Skeleton height={14} width="60%" />
        </Card>
      ))}
    </SimpleGrid>
  );
}

export function ErrorState({
  title,
  message,
  retryLabel,
  onRetry,
}: {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <Alert color="red" title={title} radius="md" variant="light">
      <Stack gap="sm">
        <Text size="sm">{message}</Text>
        {onRetry && retryLabel ? (
          <div>
            <Button size="xs" variant="light" color="red" onClick={onRetry}>
              {retryLabel}
            </Button>
          </div>
        ) : null}
      </Stack>
    </Alert>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <Card padding="xl" ta="center">
      <Stack gap="xs" align="center">
        <Title order={4}>{title}</Title>
        <Text size="sm" c="dimmed" maw={420}>
          {description}
        </Text>
      </Stack>
    </Card>
  );
}
