import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { formatPeriodShort, formatSummaryValue, UNIT_META } from '@/lib/utils';
import type { SummaryBlock, UnitMode } from '@/types/bctc';

interface SummaryCardsProps {
  summary: SummaryBlock | undefined;
  unit: UnitMode;
}

export function SummaryCards({ summary, unit }: SummaryCardsProps) {
  if (!summary || !summary.items || summary.items.length === 0) {
    return null;
  }

  const unitLabel = UNIT_META[unit].shortLabel;
  const periodLabel = summary.period ? formatPeriodShort(summary.period) : '';
  const compareLabel = summary.compare_period ? formatPeriodShort(summary.compare_period) : '';

  return (
    <section aria-label="Chỉ tiêu trọng yếu" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
      {summary.items.map((item) => {
        const yoy = item.yoy_pct;
        const isPos = yoy !== null && yoy > 0;
        const isNeg = yoy !== null && yoy < 0;
        const isValNeg = item.value !== null && item.value < 0;

        return (
          <Card key={item.key} className="overflow-hidden border-border/80 transition-colors hover:border-primary/35">
            <CardContent className="p-3 sm:p-4 flex flex-col justify-between h-full gap-1.5">
              <div className="flex items-start justify-between gap-1.5">
                <span className="text-[11px] sm:text-xs font-medium text-muted-foreground leading-tight line-clamp-1">
                  {item.label}
                </span>
                {periodLabel && (
                  <span className="shrink-0 text-[10px] font-medium text-muted-foreground/80">
                    {periodLabel}
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1">
                <span
                  className={`text-base sm:text-xl font-bold tracking-tight tabular-nums leading-tight ${
                    isValNeg ? 'text-loss' : 'text-foreground'
                  }`}
                >
                  {formatSummaryValue(item.value, unit)}
                </span>
                {item.value !== null && (
                  <span className="text-[10px] sm:text-xs text-muted-foreground font-medium shrink-0">
                    {unitLabel}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-1 pt-0.5">
                {yoy !== null ? (
                  <Badge variant={isPos ? 'gain' : isNeg ? 'loss' : 'secondary'} className="gap-0.5 px-1.5 py-0.5 text-[10px] sm:text-[11px] tabular-nums">
                    {isPos ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : isNeg ? (
                      <ArrowDownRight className="h-3 w-3" />
                    ) : (
                      <Minus className="h-3 w-3" />
                    )}
                    {isPos ? '+' : ''}
                    {yoy.toFixed(1).replace('.', ',')}% YoY
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="px-1.5 py-0.5 text-[10px]">
                    {item.is_turnaround ? 'Có lãi lại' : 'N/A YoY'}
                  </Badge>
                )}
                {compareLabel && (
                  <span className="hidden sm:inline text-[10px] text-muted-foreground/75 truncate">
                    vs {compareLabel}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
