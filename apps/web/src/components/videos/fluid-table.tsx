import { DataTable } from '@e-burgos/tucu-ui';
import type { TData } from '@e-burgos/tucu-ui';
import { useRef } from 'react';

import { useFluidTableBehaviors, useRowClick } from '../../hooks/use-fluid-table-behaviors';
import type { TableColumns } from './table-columns';

const PAGE_SIZE = 10;

export type FluidTableProps = {
  tableId: string;
  columns: TableColumns;
  data: TData[];
  noData: string;
  noDataDescription: string;
  getRowId: (row: TData) => string;
  getRowLabel: (row: TData) => string;
  onRowClick?: (row: TData) => void;
};

export function FluidTable({
  tableId,
  columns,
  data,
  noData,
  noDataDescription,
  getRowId,
  getRowLabel,
  onRowClick,
}: FluidTableProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { rememberTarget, setCurrentRow, activateFocusedRow } = useRowClick<TData>(onRowClick);
  useFluidTableBehaviors(wrapperRef, onRowClick !== undefined);

  return (
    <div
      ref={wrapperRef}
      data-video-table=""
      data-row-clickable={onRowClick ? 'true' : undefined}
      className="glass w-full min-w-0 overflow-hidden rounded-[20px] p-0 shadow-[var(--tucu-shadow-panel)]"
      onClickCapture={rememberTarget}
      onKeyDown={activateFocusedRow}
    >
      <DataTable<TData>
        key={data.length}
        tableId={tableId}
        columns={columns}
        data={data}
        columnSizing="fill"
        enableHideColumns={false}
        sx={{ tableContainer: { maxHeight: 'none' } }}
        pagination={{ showPagination: true, pageSize: PAGE_SIZE }}
        stateMessage={{ noData, noDataDescription }}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        setCurrentRow={setCurrentRow}
      />
    </div>
  );
}
