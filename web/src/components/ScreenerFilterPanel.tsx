import { useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/select';
import { CRITERIA_META, CRITERION_GROUPS } from '@/lib/valueEngine';
import { cn } from '@/lib/utils';
import type {
  CriterionFilterRule,
  CriterionGroupId,
  CriterionId,
  CriterionMeta,
  HorizonYears,
  ScreenerFilterState,
} from '@/types/screener';

const HORIZON_OPTIONS: HorizonYears[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const GROUP_SHORT_LABELS: Record<CriterionGroupId, string> = {
  balance_sheet: 'Nhóm 1: CĐKT',
  income_statement: 'Nhóm 2: KQKD',
  cash_flow: 'Nhóm 3: LCTT',
  composite: 'Nhóm 4: Tổng hợp',
};

interface ScreenerFilterPanelProps {
  state: ScreenerFilterState;
  maxYearsAvailable: number;
  onUpdateRule: (id: CriterionId, patch: Partial<CriterionFilterRule>) => void;
  onEnableGroupPass: (groupId: CriterionGroupId) => void;
  onClearGroup: (groupId: CriterionGroupId) => void;
  onResetAllCriteria: () => void;
}

export function ScreenerFilterPanel({
  state,
  maxYearsAvailable,
  onUpdateRule,
  onEnableGroupPass,
  onClearGroup,
  onResetAllCriteria,
}: ScreenerFilterPanelProps) {
  const [activeGroup, setActiveGroup] = useState<'all' | CriterionGroupId>('balance_sheet');

  const activeByGroup = (gid: CriterionGroupId) =>
    CRITERIA_META.filter((m) => m.group === gid && state.rules[m.id].enabled).length;

  const totalEnabled = CRITERIA_META.filter((m) => state.rules[m.id].enabled).length;

  const visibleCriteria =
    activeGroup === 'all'
      ? CRITERIA_META
      : CRITERIA_META.filter((m) => m.group === activeGroup);

  const renderCard = (meta: CriterionMeta) => {
    const rule = state.rules[meta.id];
    const opLabel = meta.direction === 'higher_better' ? '≥' : '≤';
    const exceedsAvailable = rule.horizon > maxYearsAvailable;

    return (
      <div
        key={meta.id}
        className={cn(
          'flex h-full flex-col rounded-xl border p-3.5 transition-all gap-2.5',
          rule.enabled
            ? 'border-primary/50 bg-primary/[0.03] dark:bg-primary/[0.06] shadow-xs'
            : 'border-border/85 bg-card hover:border-border'
        )}
      >
        {/* Header Row: Toggle button (checkbox + badge + title + formula) | Per-criterion Horizon */}
        <div className="flex items-start justify-between gap-2.5 md:min-h-[76px]">
          <button
            type="button"
            onClick={() => onUpdateRule(meta.id, { enabled: !rule.enabled })}
            aria-pressed={rule.enabled}
            className="group/hdr flex flex-1 min-w-0 items-start gap-2.5 text-left cursor-pointer"
          >
            <span
              className={cn(
                'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors',
                rule.enabled
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-background group-hover/hdr:border-primary/60'
              )}
            >
              {rule.enabled && <Check className="h-3 w-3 stroke-[3]" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-[13px] font-semibold leading-snug text-foreground group-hover/hdr:text-primary transition-colors">
                <span className="mr-1.5 inline-flex h-[18px] min-w-[18px] -translate-y-[1px] items-center justify-center rounded bg-muted px-1 text-[10px] font-bold text-muted-foreground align-middle tabular-nums">
                  {meta.order}
                </span>
                {meta.name}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug line-clamp-2">
                {meta.tt200Formula}
              </p>
            </div>
          </button>

          {/* Per-Criterion Horizon 1-10 Years */}
          <div className="shrink-0 flex flex-col items-end gap-1">
            <NativeSelect
              compact
              value={rule.horizon}
              onChange={(e) =>
                onUpdateRule(meta.id, { horizon: Number(e.target.value) as HorizonYears })
              }
              aria-label={`Kỳ hạn cho ${meta.name}`}
              title={`Chọn kỳ hạn soi 1–10 năm (Khuyến nghị: ${meta.recommendedHorizonLabel})`}
              wrapperClassName={cn(
                'w-[96px]',
                exceedsAvailable &&
                  'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              )}
            >
              {HORIZON_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr} năm{yr === meta.defaultHorizon ? ' ★' : ''}
                </option>
              ))}
            </NativeSelect>
            <span className="text-[10px] text-muted-foreground whitespace-nowrap">
              Chuẩn: {meta.recommendedHorizonLabel}
            </span>
          </div>
        </div>

        {/* Primary Threshold Control + Quick Tier Buttons (aligned across sibling cards) */}
        <div className="space-y-2 pt-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-lg border border-input bg-background h-8 overflow-hidden focus-within:ring-2 focus-within:ring-ring/35 focus-within:border-ring">
              <span className="inline-flex h-full items-center border-r border-border/70 bg-muted/65 px-2 text-xs font-bold text-foreground">
                {opLabel}
              </span>
              <input
                type="number"
                step={meta.step}
                value={rule.threshold}
                onChange={(e) => {
                  const parsed = parseFloat(e.target.value);
                  if (!Number.isNaN(parsed)) {
                    onUpdateRule(meta.id, { threshold: parsed, enabled: true });
                  }
                }}
                aria-label={`Ngưỡng lọc cho ${meta.name}`}
                className="no-spinner h-full w-16 bg-transparent px-2 text-xs font-semibold tabular-nums outline-none"
              />
              <span className="pr-2 text-[11px] font-medium text-muted-foreground whitespace-nowrap">
                {meta.unit}
              </span>
            </div>

            <div className="inline-flex rounded-lg border bg-muted/50 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() =>
                  onUpdateRule(meta.id, {
                    enabled: true,
                    threshold: meta.excellentThreshold,
                    ...(meta.id === 'roe_safe' ? { maxDebtToEquity: 0.5 } : {}),
                    ...(meta.id === 'net_margin' ? { minCoreProfitPct: 85 } : {}),
                    ...(meta.id === 'gross_margin' ? { maxSpreadPp: 5 } : {}),
                  })
                }
                className={cn(
                  'rounded-md px-2 py-1 transition-colors cursor-pointer whitespace-nowrap',
                  rule.enabled && rule.threshold === meta.excellentThreshold
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shadow-2xs'
                    : 'text-muted-foreground hover:text-emerald-700 dark:hover:text-emerald-300'
                )}
                title={`Áp dụng ngưỡng Xuất sắc: ${meta.excellentLabel}`}
              >
                Xuất sắc
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateRule(meta.id, {
                    enabled: true,
                    threshold: meta.passThreshold,
                    ...(meta.id === 'roe_safe' ? { maxDebtToEquity: 0.8 } : {}),
                    ...(meta.id === 'net_margin' ? { minCoreProfitPct: 75 } : {}),
                    ...(meta.id === 'gross_margin' ? { maxSpreadPp: null } : {}),
                  })
                }
                className={cn(
                  'rounded-md px-2 py-1 transition-colors cursor-pointer whitespace-nowrap',
                  rule.enabled && rule.threshold === meta.passThreshold
                    ? 'bg-primary/15 text-primary shadow-2xs'
                    : 'text-muted-foreground hover:text-primary'
                )}
                title={`Áp dụng ngưỡng Đạt chuẩn: ${meta.passLabel}`}
              >
                Đạt chuẩn
              </button>
            </div>
          </div>

          {/* Extra Criterion-Specific Rules */}
          {meta.id === 'gross_margin' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/50 pt-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span>Biên độ ≤</span>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  placeholder="5"
                  value={rule.maxSpreadPp ?? ''}
                  onChange={(e) =>
                    onUpdateRule(meta.id, {
                      maxSpreadPp: e.target.value === '' ? null : Number(e.target.value),
                      enabled: true,
                    })
                  }
                  className="no-spinner h-7 w-14 rounded-md border border-input bg-background px-2 text-[11px] font-semibold tabular-nums text-foreground outline-none focus:ring-2 focus:ring-ring/35"
                />
                <span>đ%</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(rule.blockRedFlagTrend)}
                  onChange={(e) =>
                    onUpdateRule(meta.id, { blockRedFlagTrend: e.target.checked, enabled: true })
                  }
                  className="accent-primary h-3.5 w-3.5 rounded"
                />
                <span>Chặn giảm ≥3N liên tiếp</span>
              </label>
            </div>
          )}

          {meta.id === 'ar_inv_vs_rev' && (
            <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(rule.blockRedFlagTrend)}
                  onChange={(e) =>
                    onUpdateRule(meta.id, { blockRedFlagTrend: e.target.checked, enabled: true })
                  }
                  className="accent-primary h-3.5 w-3.5 rounded"
                />
                <span>Chặn cờ đỏ (tăng ≥1,5× DT 2 năm liên tiếp)</span>
              </label>
            </div>
          )}

          {meta.id === 'net_margin' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/50 pt-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span>Tỷ trọng LN lõi ≥</span>
                <input
                  type="number"
                  step={5}
                  min={0}
                  max={100}
                  placeholder="75"
                  value={rule.minCoreProfitPct ?? ''}
                  onChange={(e) =>
                    onUpdateRule(meta.id, {
                      minCoreProfitPct: e.target.value === '' ? null : Number(e.target.value),
                      enabled: true,
                    })
                  }
                  className="no-spinner h-7 w-14 rounded-md border border-input bg-background px-2 text-[11px] font-semibold tabular-nums text-foreground outline-none focus:ring-2 focus:ring-ring/35"
                />
                <span>%</span>
              </label>
            </div>
          )}

          {meta.id === 'fcf_to_ni' && (
            <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(rule.blockRedFlagTrend)}
                  onChange={(e) =>
                    onUpdateRule(meta.id, { blockRedFlagTrend: e.target.checked, enabled: true })
                  }
                  className="accent-primary h-3.5 w-3.5 rounded"
                />
                <span>Chặn FCF âm ≥3 năm liên tiếp</span>
              </label>
            </div>
          )}

          {meta.id === 'roe_safe' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/50 pt-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span>Nợ/VCSH ≤</span>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  placeholder="0.8"
                  value={rule.maxDebtToEquity ?? ''}
                  onChange={(e) =>
                    onUpdateRule(meta.id, {
                      maxDebtToEquity: e.target.value === '' ? null : Number(e.target.value),
                      enabled: true,
                    })
                  }
                  className="no-spinner h-7 w-14 rounded-md border border-input bg-background px-2 text-[11px] font-semibold tabular-nums text-foreground outline-none focus:ring-2 focus:ring-ring/35"
                />
                <span>×</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span>RONTA ≥</span>
                <input
                  type="number"
                  step={5}
                  min={0}
                  placeholder="20"
                  value={rule.minRontaPct ?? ''}
                  onChange={(e) =>
                    onUpdateRule(meta.id, {
                      minRontaPct: e.target.value === '' ? null : Number(e.target.value),
                      enabled: true,
                    })
                  }
                  className="no-spinner h-7 w-14 rounded-md border border-input bg-background px-2 text-[11px] font-semibold tabular-nums text-foreground outline-none focus:ring-2 focus:ring-ring/35"
                />
                <span>%</span>
              </label>
            </div>
          )}

        </div>

        {/* Footer legend: pinned to bottom edge across sibling cards */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/45 pt-1.5 text-[10px] text-muted-foreground">
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span className="text-emerald-600 dark:text-emerald-400 truncate">
                ★ {meta.excellentLabel}
              </span>
              <span className="opacity-50">•</span>
              <span className="text-rose-600 dark:text-rose-400 truncate">
                ⚑ {meta.redFlagLabel}
              </span>
            </div>
            {rule.enabled && (
              <label className="inline-flex shrink-0 items-center gap-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rule.excludeNA}
                  onChange={(e) => onUpdateRule(meta.id, { excludeNA: e.target.checked })}
                  className="accent-primary h-3 w-3"
                />
                <span>Loại N/A</span>
              </label>
            )}
          </div>
      </div>
    );
  };

  return (
    <div className="rounded-xl border bg-card/85 shadow-xs overflow-hidden">
      {/* Filter Deck Header + Group Tabs */}
      <div className="border-b bg-muted/35 px-3 sm:px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="h-4 w-4 text-primary shrink-0" />
            <h2 className="text-xs sm:text-sm font-bold tracking-tight">
              Bộ lọc 13 tiêu chí Con hào Kinh tế (TT200)
            </h2>
            {totalEnabled > 0 && (
              <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                {totalEnabled}/13
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeGroup !== 'all' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onEnableGroupPass(activeGroup)}
                  className="h-7 px-2.5 text-[11px]"
                >
                  Bật đạt chuẩn nhóm này
                </Button>
                {activeByGroup(activeGroup) > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onClearGroup(activeGroup)}
                    className="h-7 px-2 text-[11px] text-muted-foreground"
                  >
                    Tắt nhóm
                  </Button>
                )}
              </>
            )}
            {totalEnabled > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetAllCriteria}
                className="h-7 px-2 text-[11px] text-rose-600 dark:text-rose-400"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Tắt tất cả</span>
              </Button>
            )}
          </div>
        </div>

        {/* Group Segmented Tab Bar */}
        <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border bg-background/70 p-1">
          {CRITERION_GROUPS.map((g) => {
            const cnt = activeByGroup(g.id);
            const active = activeGroup === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGroup(g.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                <span>{GROUP_SHORT_LABELS[g.id]}</span>
                {cnt > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0 text-[10px] font-bold tabular-nums',
                      active
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-primary/15 text-primary'
                    )}
                  >
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
              activeGroup === 'all'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <span>Tất cả 13 tiêu chí</span>
          </button>
        </div>
      </div>

      {/* Criteria Grid */}
      <div className="p-3 sm:p-4">
        {activeGroup !== 'all' && (
          <p className="text-xs text-muted-foreground mb-3">
            {CRITERION_GROUPS.find((g) => g.id === activeGroup)?.subtitle}
          </p>
        )}
        <div
          className={cn(
            'grid gap-3 items-stretch',
            activeGroup === 'income_statement'
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
          )}
        >
          {visibleCriteria.map(renderCard)}
        </div>
      </div>
    </div>
  );
}
