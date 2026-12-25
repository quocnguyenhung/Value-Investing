import { useEffect, useMemo, useRef, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn, formatFinancialValue, formatPeriodShort, stripAccents } from '@/lib/utils';
import type { StatementRow, UnitMode } from '@/types/bctc';

interface TreeRow extends StatementRow {
  rowIndex: number;
  hasChildren: boolean;
  parentIndex: number | null;
  isMajor: boolean;
}

interface StatementTableProps {
  rows: StatementRow[];
  periods: string[];
  unit: UnitMode;
  searchQuery: string;
  expandAllSignal: number;
  collapseAllSignal: number;
}

const MAJOR_REGEX = /^(tổng cộng|tổng tài sản|tổng nguồn vốn|tổng doanh thu|doanh thu thuần|lợi nhuận gộp|lợi nhuận thuần|lợi nhuận kế toán trước thuế|lợi nhuận sau thuế|thu nhập lãi thuần|tổng thu nhập hoạt động|lưu chuyển tiền thuần|tiền và các khoản tương đương tiền cuối kỳ|vốn chủ sở hữu|nợ phải trả|tài sản ngắn hạn|tài sản dài hạn)/i;

function buildTreeRows(rows: StatementRow[]): TreeRow[] {
  const stack: Array<{ idx: number; level: number }> = [];
  const tree: TreeRow[] = rows.map((row, idx) => {
    while (stack.length > 0 && stack[stack.length - 1].level >= row.level) {
      stack.pop();
    }
    const parentIndex = stack.length > 0 ? stack[stack.length - 1].idx : null;
    const nextRow = rows[idx + 1];
    const hasChildren = Boolean(nextRow && nextRow.level > row.level);
    stack.push({ idx, level: row.level });

    return {
      ...row,
      rowIndex: idx,
      hasChildren,
      parentIndex,
      isMajor: row.level <= 0 || MAJOR_REGEX.test(row.label.trim()),
    };
  });
  return tree;
}

export function StatementTable({
  rows,
  periods,
  unit,
  searchQuery,
  expandAllSignal,
  collapseAllSignal,
}: StatementTableProps) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [isScrolledX, setIsScrolledX] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const treeRows = useMemo(() => buildTreeRows(rows), [rows]);
  const periodsKey = periods.join(',');

  // Reset collapse state khi đổi báo cáo hoặc kỳ
  useEffect(() => {
    setCollapsed(new Set());
  }, [rows]);

  // Cũ -> mới (trái -> phải): tự cuộn về phía bên phải để thấy các kỳ mới nhất ngay khi mở
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
      setIsScrolledX(el.scrollLeft > 4);
    });
    return () => cancelAnimationFrame(raf);
  }, [periodsKey]);

  useEffect(() => {
    if (expandAllSignal > 0) setCollapsed(new Set());
  }, [expandAllSignal]);

  useEffect(() => {
    if (collapseAllSignal > 0) {
      const topParents = new Set<number>();
      for (const r of treeRows) {
        if (r.hasChildren && r.level <= 1) topParents.add(r.rowIndex);
      }
      setCollapsed(topParents);
    }
  }, [collapseAllSignal, treeRows]);

  const toggleRow = (idx: number) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const visibleRows = useMemo(() => {
    const q = stripAccents(searchQuery);
    if (q) {
      return treeRows.filter(
        (r) => stripAccents(r.label).includes(q) || r.key.toLowerCase().includes(q)
      );
    }

    const rowByIdx = treeRows;
    return treeRows.filter((r) => {
      let cur = r.parentIndex;
      while (cur !== null) {
        if (collapsed.has(cur)) return false;
        cur = rowByIdx[cur]?.parentIndex ?? null;
      }
      return true;
    });
  }, [treeRows, collapsed, searchQuery]);

  const columns = useMemo<ColumnDef<TreeRow>[]>(() => {
    const labelCol: ColumnDef<TreeRow> = {
      id: 'label',
      header: () => <span>Chỉ tiêu</span>,
      cell: ({ row }) => {
        const r = row.original;
        const indentPx = Math.min(Math.max(r.level, 0), 4) * 10;
        const isSearching = Boolean(stripAccents(searchQuery));
        const isCollapsed = collapsed.has(r.rowIndex);

        return (
          <div
            className="flex items-start gap-1 py-0.5"
            style={{ paddingLeft: isSearching ? 0 : `${indentPx}px` }}
          >
            {!isSearching && r.hasChildren ? (
              <button
                type="button"
                onClick={() => toggleRow(r.rowIndex)}
                className="mt-0.5 shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                aria-label={isCollapsed ? 'Mở rộng nhóm' : 'Thu gọn nhóm'}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              !isSearching && <span className="inline-block w-3.5 shrink-0" />
            )}
            <span
              className={cn(
                'line-clamp-2 text-xs sm:text-[13px] leading-snug break-words',
                r.isMajor ? 'font-semibold text-foreground' : 'font-normal text-foreground/90',
                r.level === 0 && 'uppercase tracking-[0.01em] text-[11px] sm:text-xs font-bold'
              )}
              title={`${r.label} (Mã: ${r.key})`}
            >
              {r.label}
            </span>
          </div>
        );
      },
    };

    const periodCols: ColumnDef<TreeRow>[] = periods.map((p) => ({
      id: p,
      header: () => (
        <span className="block text-right whitespace-nowrap tabular-nums">
          {formatPeriodShort(p)}
        </span>
      ),
      cell: ({ row }) => {
        const val = row.original.values[p];
        const isNeg = typeof val === 'number' && val < 0;
        return (
          <span
            className={cn(
              'block text-right whitespace-nowrap tabular-nums text-xs sm:text-[13px]',
              row.original.isMajor ? 'font-semibold' : 'font-normal',
              val === null || val === undefined
                ? 'text-muted-foreground/50'
                : isNeg
                  ? 'text-loss'
                  : 'text-foreground'
            )}
          >
            {formatFinancialValue(val, unit)}
          </span>
        );
      },
    }));

    return [labelCol, ...periodCols];
  }, [periods, unit, collapsed, searchQuery]);

  const table = useReactTable({
    data: visibleRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
        Chưa có dữ liệu cho báo cáo này.
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
      <div
        ref={scrollRef}
        onScroll={(e) => setIsScrolledX(e.currentTarget.scrollLeft > 4)}
        className="overflow-x-auto bctc-scroll overscroll-x-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header, idx) => {
                  const isFirst = idx === 0;
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        'sticky top-0 z-20 border-b bg-muted/95 backdrop-blur-xs px-2.5 sm:px-3 py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground',
                        isFirst
                          ? cn(
                              'left-0 z-30 w-[166px] min-w-[166px] max-w-[178px] sm:w-[270px] sm:min-w-[250px] sm:max-w-[310px] border-r border-border/60 bg-muted',
                              isScrolledX && 'sticky-shadow-right'
                            )
                          : 'min-w-[92px] sm:min-w-[112px]'
                      )}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={periods.length + 1}
                  className="px-4 py-10 text-center text-sm text-muted-foreground"
                >
                  Không tìm thấy chỉ tiêu khớp với &ldquo;{searchQuery}&rdquo;
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, rowPos) => {
                const r = row.original;
                const rowBg = r.level === 0
                  ? 'bg-primary/[0.06] dark:bg-primary/[0.11]'
                  : r.isMajor
                    ? 'bg-muted/45 dark:bg-muted/35'
                    : rowPos % 2 === 0
                      ? 'bg-card'
                      : 'bg-muted/[0.18]';

                return (
                  <tr
                    key={row.id}
                    className={cn('group transition-colors hover:bg-accent/55', rowBg)}
                  >
                    {row.getVisibleCells().map((cell, idx) => {
                      const isFirst = idx === 0;
                      const stickyBg = r.level === 0
                        ? 'bg-[#f1f6fd] dark:bg-[#192638]'
                        : r.isMajor
                          ? 'bg-[#f4f6f9] dark:bg-[#1e2633]'
                          : rowPos % 2 === 0
                            ? 'bg-card'
                            : 'bg-[#fafbfc] dark:bg-[#171e2a]';

                      return (
                        <td
                          key={cell.id}
                          className={cn(
                            'border-b border-border/55 px-2.5 sm:px-3 py-2 align-middle',
                            isFirst
                              ? cn(
                                  'sticky left-0 z-10 w-[166px] min-w-[166px] max-w-[178px] sm:w-[270px] sm:min-w-[250px] sm:max-w-[310px] border-r border-border/60 transition-colors group-hover:bg-accent',
                                  stickyBg,
                                  isScrolledX && 'sticky-shadow-right'
                                )
                              : 'min-w-[92px] sm:min-w-[112px]'
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>Hiển thị {visibleRows.length}/{rows.length} chỉ tiêu</span>
        <span className="truncate">
          {periods.length >= 2
            ? `${formatPeriodShort(periods[0])} -> ${formatPeriodShort(periods[periods.length - 1])} • Cuộn trái xem kỳ cũ`
            : `Cuộn ngang xem ${periods.length} kỳ`}
        </span>
      </div>
    </div>
  );
}
