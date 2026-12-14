import type { DataTable, TData } from '@e-burgos/tucu-ui';

export type TableColumns = Parameters<typeof DataTable<TData>>[0]['columns'];

export function originalOf<Row>(cell: { row: { original: unknown } }): Row {
  return cell.row.original as Row;
}
