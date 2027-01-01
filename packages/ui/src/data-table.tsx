"use client";

import { Button, Group, Paper, Skeleton, Stack, Table, Text } from "@mantine/core";
import {
  createSortedRowModel,
  flexRender,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";

const dataTableFeatures = tableFeatures({
  rowSortingFeature,
});

export type AppTableColumn<TData extends RowData> = ColumnDef<
  typeof dataTableFeatures,
  TData,
  unknown
>;

export interface AppDataTableProps<TData extends RowData> {
  data: TData[];
  columns: AppTableColumn<TData>[];
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: TData) => void;
}

export function AppDataTable<TData extends RowData>({
  data,
  columns,
  isLoading = false,
  emptyMessage = "No items found.",
  onRowClick,
}: AppDataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useTable<typeof dataTableFeatures, TData>({
    features: dataTableFeatures,
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    sortedRowModel: createSortedRowModel(),
    sortFns,
  });

  if (isLoading) {
    return (
      <Stack gap="xs">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} height={44} radius="sm" />
        ))}
      </Stack>
    );
  }

  if (data.length === 0) {
    return (
      <Paper p="xl" withBorder ta="center">
        <Text c="dimmed">{emptyMessage}</Text>
      </Paper>
    );
  }

  return (
    <Paper withBorder radius="md" style={{ overflowX: "auto" }}>
      <Table striped highlightOnHover verticalSpacing="sm">
        <Table.Thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <Table.Tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const sortDir = header.column.getIsSorted();
                return (
                  <Table.Th key={header.id}>
                    {header.isPlaceholder ? null : canSort ? (
                      <Button
                        variant="subtle"
                        size="compact-xs"
                        color="dark"
                        onClick={header.column.getToggleSortingHandler()}
                        px={0}
                      >
                        <Group gap={4}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <Text span size="xs" c="dimmed">
                            {sortDir === "asc" ? "↑" : sortDir === "desc" ? "↓" : "↕"}
                          </Text>
                        </Group>
                      </Button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </Table.Th>
                );
              })}
            </Table.Tr>
          ))}
        </Table.Thead>
        <Table.Tbody>
          {table.getRowModel().rows.map((row) => (
            <Table.Tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              style={onRowClick ? { cursor: "pointer" } : undefined}
            >
              {row.getAllCells().map((cell) => (
                <Table.Td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Paper>
  );
}
