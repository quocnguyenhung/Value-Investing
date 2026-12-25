import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AcademyLabId } from '@/types/academy';

interface AcademyLabProps {
  labId: AcademyLabId;
  onNavigateTicker?: (symbol: string) => void;
  onNavigateValuation?: (symbol?: string) => void;
}

function fmtTri(val: number): string {
  if (!Number.isFinite(val)) return '-';
  if (val >= 1000) {
    return `${(val / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  }
  return `${Math.round(val).toLocaleString('vi-VN')} tr`;
}

function SliderRow({
  label,
  value,
  display,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] gap-2">
        <span className="text-muted-foreground font-medium">{label}</span>
        <span className="font-bold tabular-nums text-foreground">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 accent-primary cursor-pointer"
      />
    </div>
  );
}

// ============================================================================
// 1. LAB: TÀI CHÍNH CÁ NHÂN & ĐIỂM UỐN LÃI KÉP CHO KỸ SƯ
// ============================================================================
function EngineerCompoundLab() {
  const [salaryTr, setSalaryTr] = useState(18);
  const [raisePct, setRaisePct] = useState(10);
  const [savePct, setSavePct] = useState(45);
  const [initialTr, setInitialTr] = useState(50);
  const [returnPct, setReturnPct] = useState(13);
  const [years, setYears] = useState(25);

  const sim = useMemo(() => {
    const pts: Array<{ y: number; total: number; principal: number; passiveYear: number; savedYear: number }> = [];
    let total = initialTr;
    let principal = initialTr;
    let monthlySal = salaryTr;
    let inflectionYear: number | null = null;
    for (let y = 1; y <= years; y++) {
      const savedYear = monthlySal * 12 * (savePct / 100);
      const startTotal = total;
      const passiveYear = (startTotal + savedYear * 0.5) * (returnPct / 100);
      total = total * (1 + returnPct / 100) + savedYear * (1 + returnPct / 200);
      principal += savedYear;
      if (inflectionYear === null && passiveYear >= savedYear) {
        inflectionYear = y;
      }
      pts.push({ y, total, principal, passiveYear, savedYear });
      // Tăng lương chậm lại tự nhiên sau 10 năm đầu để thực tế hơn
      const effRaise = y < 10 ? raisePct : Math.min(raisePct, 5);
      monthlySal = monthlySal * (1 + effRaise / 100);
    }
    return { pts, inflectionYear, finalTotal: total, finalPrincipal: principal };
  }, [salaryTr, raisePct, savePct, initialTr, returnPct, years]);

  const W = 560;
  const H = 200;
  const padL = 48;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxY = Math.max(sim.finalTotal, 100) * 1.08;
  const xPos = (y: number) => padL + ((y - 1) / Math.max(1, years - 1)) * plotW;
  const yPos = (v: number) => padT + plotH - (v / maxY) * plotH;

  const totalPath = sim.pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(p.y).toFixed(1)} ${yPos(p.total).toFixed(1)}`)
    .join(' ');
  const totalArea = `${totalPath} L ${xPos(years).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${padL} ${(padT + plotH).toFixed(1)} Z`;
  const prinPath = sim.pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(p.y).toFixed(1)} ${yPos(p.principal).toFixed(1)}`)
    .join(' ');
  const gainSharePct = sim.finalTotal > 0 ? ((sim.finalTotal - sim.finalPrincipal) / sim.finalTotal) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl border bg-background/60 p-3.5">
        <SliderRow label="Lương ròng khởi điểm" value={salaryTr} display={`${salaryTr} tr/tháng`} min={8} max={80} onChange={setSalaryTr} />
        <SliderRow label="Tăng lương 10N đầu" value={raisePct} display={`${raisePct}%/năm`} min={0} max={25} onChange={setRaisePct} />
        <SliderRow label="Tỷ lệ tiết kiệm/đầu tư" value={savePct} display={`${savePct}%`} min={10} max={75} onChange={setSavePct} />
        <SliderRow label="Vốn ban đầu" value={initialTr} display={`${initialTr} tr`} min={0} max={1000} step={25} onChange={setInitialTr} />
        <SliderRow label="Lợi suất kỳ vọng" value={returnPct} display={`${returnPct}%/năm`} min={5} max={22} step={0.5} onChange={setReturnPct} />
        <SliderRow label="Số năm tích lũy" value={years} display={`${years} năm`} min={5} max={35} onChange={setYears} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
        <div className="rounded-xl border bg-card p-2.5">
          <div className="text-[10px] text-muted-foreground">Tổng vốn tự nạp</div>
          <div className="text-sm sm:text-base font-bold mt-0.5">{fmtTri(sim.finalPrincipal)}</div>
        </div>
        <div className="rounded-xl border border-primary/35 bg-primary/[0.06] p-2.5">
          <div className="text-[10px] text-muted-foreground">Tài sản sau {years} năm</div>
          <div className="text-sm sm:text-base font-extrabold text-primary mt-0.5">{fmtTri(sim.finalTotal)}</div>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-2.5">
          <div className="text-[10px] text-muted-foreground">Lãi kép tự đẻ ra</div>
          <div className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {gainSharePct.toFixed(0)}% tổng TS
          </div>
        </div>
        <div className="rounded-xl border bg-card p-2.5">
          <div className="text-[10px] text-muted-foreground">Điểm uốn (Lãi ≥ Lương TK)</div>
          <div className="text-sm sm:text-base font-bold mt-0.5 text-amber-600 dark:text-amber-400">
            {sim.inflectionYear ? `Năm thứ ${sim.inflectionYear}` : `> ${years} năm`}
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label="Biểu đồ lãi kép kỹ sư">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const val = maxY * f;
            const y = yPos(val);
            return (
              <g key={f}>
                <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.1} strokeDasharray="3 3" />
                <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="currentColor" fillOpacity={0.55}>
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}tỷ` : `${Math.round(val)}tr`}
                </text>
              </g>
            );
          })}
          <path d={totalArea} fill="var(--color-primary)" fillOpacity={0.14} />
          <path d={totalPath} fill="none" stroke="var(--color-primary)" strokeWidth={2.5} strokeLinecap="round" />
          <path d={prinPath} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.8} strokeDasharray="4 3" />
          {sim.inflectionYear && (
            <g>
              <circle
                cx={xPos(sim.inflectionYear)}
                cy={yPos(sim.pts[sim.inflectionYear - 1].total)}
                r={5}
                fill="#10b981"
                stroke="white"
                strokeWidth={1.5}
              />
              <text
                x={Math.min(W - padR - 55, Math.max(padL + 35, xPos(sim.inflectionYear)))}
                y={Math.max(padT + 10, yPos(sim.pts[sim.inflectionYear - 1].total) - 10)}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#10b981"
              >
                Điểm uốn N{sim.inflectionYear}
              </text>
            </g>
          )}
          {[1, Math.round(years / 2), years].map((yr) => (
            <text key={yr} x={xPos(yr)} y={H - 8} textAnchor="middle" fontSize="9.5" fill="currentColor" fillOpacity={0.6}>
              Năm {yr}
            </text>
          ))}
        </svg>
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground mt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-primary inline-block" /> Tổng tài sản (Lãi kép)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-muted-foreground inline-block" /> Tổng vốn tự nạp từ lương
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" /> Năm tiền đẻ ra ≥ tiền lương tiết kiệm
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. LAB: GIÀU CHẬM VS ĐỨT GÃY & FLOAT VS MARGIN
// ============================================================================
function BuffettTruthLab() {
  const [mode, setMode] = useState<'slow_vs_crash' | 'float_vs_margin'>('slow_vs_crash');

  const years = 20;
  const slowPts = Array.from({ length: years + 1 }, (_, y) => 100 * Math.pow(1.13, y));
  // Đuổi nhanh: +25%/năm nhưng cứ 5 năm bị sập 1 lần -50% (cháy tâm lý / đứt gãy)
  const fastPts: number[] = [100];
  for (let y = 1; y <= years; y++) {
    const prev = fastPts[y - 1];
    fastPts.push(y % 5 === 0 ? prev * 0.5 : prev * 1.25);
  }
  // Float 1.65x lãi 0% không bị call margin (giả sử danh mục sinh 11%/năm + năm 6 sập -35%)
  const floatPts: number[] = [100];
  const marginPts: number[] = [100];
  for (let y = 1; y <= years; y++) {
    const r = y === 6 || y === 14 ? -0.35 : 0.14;
    // Float: vốn 100 + float 65 (lãi 0%, không giải chấp)
    const fPrev = floatPts[y - 1];
    const fLev = fPrev * 1.65;
    floatPts.push(Math.max(10, fPrev + fLev * r));
    // Margin cá nhân: vốn 100 + vay 65 (lãi 11%/năm), sập -35% => equity mất 57.7% + trả lãi => call margin buộc bán đáy!
    const mPrev = marginPts[y - 1];
    const mDebt = mPrev * 0.65;
    const mNext = mPrev + (mPrev + mDebt) * r - mDebt * 0.11;
    // Khi sập sâu bị giải chấp ép bán và phải cắt lỗ nặng
    marginPts.push(Math.max(5, y === 6 || y === 14 ? mNext * 0.72 : mNext));
  }

  const seriesA = mode === 'slow_vs_crash' ? slowPts : floatPts;
  const seriesB = mode === 'slow_vs_crash' ? fastPts : marginPts;
  const labelA = mode === 'slow_vs_crash' ? 'Giàu chậm (13%/năm đều đặn)' : 'Berkshire Float (1,65×, lãi 0%, không call)';
  const labelB = mode === 'slow_vs_crash' ? 'Đuổi nhanh (+25%/N nhưng sập −50% mỗi 5N)' : 'Margin cá nhân (1,65×, lãi 11%, bị call đáy)';
  const maxY = Math.max(...seriesA, ...seriesB) * 1.1;
  const W = 560;
  const H = 195;
  const padL = 46;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const xPos = (y: number) => padL + (y / years) * (W - padL - padR);
  const yPos = (v: number) => padT + (H - padT - padB) - (v / maxY) * (H - padT - padB);
  const toPath = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(v).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-3">
      <div className="inline-flex flex-wrap rounded-xl border bg-muted/55 p-1 gap-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setMode('slow_vs_crash')}
          className={cn(
            'rounded-lg px-3 py-1.5 cursor-pointer transition-colors',
            mode === 'slow_vs_crash' ? 'bg-card text-primary shadow-2xs' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Thí nghiệm 1: Giàu chậm vs. Sập −50%
        </button>
        <button
          type="button"
          onClick={() => setMode('float_vs_margin')}
          className={cn(
            'rounded-lg px-3 py-1.5 cursor-pointer transition-colors',
            mode === 'float_vs_margin' ? 'bg-card text-primary shadow-2xs' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Thí nghiệm 2: Insurance Float vs. Margin
        </button>
      </div>

      <div className="rounded-xl border bg-card p-3 space-y-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="So sánh lợi suất Buffett">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const v = maxY * f;
            const y = yPos(v);
            return (
              <g key={f}>
                <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.1} strokeDasharray="3 3" />
                <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="9.5" fill="currentColor" fillOpacity={0.55}>
                  {Math.round(v)}
                </text>
              </g>
            );
          })}
          <path d={toPath(seriesA)} fill="none" stroke="#10b981" strokeWidth={2.6} />
          <path d={toPath(seriesB)} fill="none" stroke="#ef4444" strokeWidth={2.1} strokeDasharray="5 3" />
          {[0, 5, 10, 15, 20].map((yr) => (
            <text key={yr} x={xPos(yr)} y={H - 8} textAnchor="middle" fontSize="9.5" fill="currentColor" fillOpacity={0.6}>
              N{yr}
            </text>
          ))}
        </svg>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] px-3 py-2 flex items-center justify-between gap-2">
            <span className="font-medium">{labelA}</span>
            <strong className="tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
              100 → {Math.round(seriesA[years]).toLocaleString('vi-VN')}
            </strong>
          </div>
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3 py-2 flex items-center justify-between gap-2">
            <span className="font-medium">{labelB}</span>
            <strong className="tabular-nums text-rose-700 dark:text-rose-300 shrink-0">
              100 → {Math.round(seriesB[years]).toLocaleString('vi-VN')}
            </strong>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed px-1">
          {mode === 'slow_vs_crash'
            ? 'Kết luận: Lãi 25%/năm nghe cực oách, nhưng chỉ cần bị sập −50% định kỳ là tổng tài sản sau 20 năm thua THẢM trước người chỉ cần đều đặn 13%/năm không bị đứt gãy!'
            : 'Kết luận: Cùng tỷ lệ đòn bẩy 1,65×, nhưng Float của Berkshire (lãi 0%, không bị ép bán) biến 100 thành gia sản khổng lồ, còn Margin cá nhân (lãi 11% + bị call đáy năm 6 và năm 14) phá hủy hoàn toàn lãi kép!'}
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 3. LAB: SƠ ĐỒ 3 BÁO CÁO TÀI CHÍNH & TT99/2025
// ============================================================================
function AccountingFlowLab({ onNavigateTicker }: { onNavigateTicker?: (sym: string) => void }) {
  const nodes = [
    {
      id: 'bs',
      title: 'Báo cáo Tình hình Tài chính',
      sub: 'Tên mới của CĐKT (TT99/2025)',
      formula: 'Tài sản (270) = Nợ (300) + VCSH (400)',
      keyItems: 'Tiền 110 + HTM 123 (trừ DP 11457) • Phải thu 131 • HTK 140 • Vay NH 321 (cũ 320) • Vay DH 339 (cũ 338) • NCI 429',
      redFlag: 'Phải thu (131) & HTK (140) phình nhanh hơn doanh thu, Goodwill (269) > 30% VCSH, nợ vay ngắn hạn nuôi tài sản dài hạn.',
      sample: 'BMP',
      color: 'border-sky-500/45 bg-sky-500/[0.07]',
    },
    {
      id: 'is',
      title: 'Báo cáo Kết quả Kinh doanh',
      sub: 'Nguyên tắc dồn tích (chưa chắc là tiền!)',
      formula: 'DT (10) − Giá vốn = LNG (20) → LNST mẹ (61)',
      keyItems: 'DTTC 21 • Chi phí đi vay 24 (cũ 23) • SG&A 25+26 • LN khác 40 • Thuế 51+52',
      redFlag: 'Biên gộp < 20% giảm dần 3-4 năm, SG&A/LNG > 80%, hoặc lợi nhuận tăng đột biến nhờ Mã 40 (bán đất/thanh lý).',
      sample: 'FPT',
      color: 'border-emerald-500/45 bg-emerald-500/[0.07]',
    },
    {
      id: 'cf',
      title: 'Báo cáo Lưu chuyển Tiền tệ',
      sub: 'Nói sự thật về tiền mặt vào/ra két',
      formula: 'FCF = CFO (20) − |CapEx (21)|',
      keyItems: 'Khấu hao (02) • ΔVốn lưu động • Cổ tức tiền mặt đã trả (36) • Lãi tiền gửi nằm ở CFI Mã 27 (32700)!',
      redFlag: 'CFO / LNST < 0,7-0,8 liên tiếp 3-5 năm (lãi trên giấy); FCF âm kéo dài phải sống bằng phát hành thêm cổ phiếu/vay nợ.',
      sample: 'MWG',
      color: 'border-amber-500/45 bg-amber-500/[0.07]',
    },
  ];
  const [selected, setSelected] = useState('bs');
  const active = nodes.find((n) => n.id === selected) ?? nodes[0];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-stretch">
        {nodes.map((n, i) => (
          <div key={n.id} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelected(n.id)}
              className={cn(
                'flex-1 h-full rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                selected === n.id
                  ? `${n.color} ring-2 ring-primary/20 shadow-xs`
                  : 'border-border bg-card hover:bg-accent/40'
              )}
            >
              <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Báo cáo #{i + 1}
              </div>
              <div className="text-xs sm:text-sm font-bold mt-0.5">{n.title}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{n.sub}</div>
            </button>
            {i < 2 && <ArrowRight className="hidden md:block h-4 w-4 text-muted-foreground shrink-0" />}
          </div>
        ))}
      </div>

      <div className={cn('rounded-xl border p-3.5 space-y-2 text-xs', active.color)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-sm">{active.title}</div>
          {onNavigateTicker && (
            <button
              type="button"
              onClick={() => onNavigateTicker(active.sample)}
              className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-background/70 px-2.5 py-1 text-[11px] font-bold hover:bg-background cursor-pointer"
            >
              <span>Xem BCTC thật {active.sample}</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
        <div className="font-mono text-[11px] rounded-lg bg-background/75 px-2.5 py-1.5 font-semibold">
          {active.formula}
        </div>
        <p className="leading-relaxed">
          <strong>Mã số trọng yếu:</strong> {active.keyItems}
        </p>
        <p className="leading-relaxed text-rose-700 dark:text-rose-300 flex items-start gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            <strong>Cờ đỏ cần tránh:</strong> {active.redFlag}
          </span>
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 4. LAB: CỖ MÁY NGỐN VỐN VS NHẸ VỐN (BUFFETT CAPITAL ALLOCATION)
// ============================================================================
function BuffettCapitalLab({ onNavigateValuation }: { onNavigateValuation?: (sym?: string) => void }) {
  const [growth, setGrowth] = useState(12);
  const rows = useMemo(() => {
    let capHeavyCash = 0;
    let capLightCash = 0;
    let heavyNi = 100;
    let lightNi = 100;
    for (let y = 1; y <= 10; y++) {
      // Ngốn vốn: phải tái đầu tư 85% LNST vào máy móc để giữ tăng trưởng
      capHeavyCash += heavyNi * 0.15;
      // Nhẹ vốn (con hào): chỉ cần tái đầu tư 20% LNST, bỏ túi 80% làm tiền mặt!
      capLightCash += lightNi * 0.8;
      heavyNi *= 1 + growth / 100;
      lightNi *= 1 + growth / 100;
    }
    return { capHeavyCash, capLightCash, finalNi: heavyNi };
  }, [growth]);

  const maxCash = Math.max(rows.capLightCash, 1);

  return (
    <div className="space-y-3 rounded-xl border bg-card p-3.5">
      <SliderRow
        label="Cùng tốc độ tăng trưởng lợi nhuận (LNST ban đầu = 100 tỷ)"
        value={growth}
        display={`${growth}%/năm suốt 10 năm`}
        min={5}
        max={20}
        onChange={setGrowth}
      />

      <div className="space-y-2.5 text-xs tabular-nums">
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
              Cỗ máy nhẹ vốn (CapEx = 20% LNST • kiểu See’s, BMP, FPT)
            </span>
            <strong>{fmtTri(rows.capLightCash * 1000)} tiền thật bỏ túi</strong>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: '100%' }} />
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="font-semibold text-rose-700 dark:text-rose-300">
              Cỗ máy ngốn vốn (CapEx = 85% LNST • thay máy liên tục)
            </span>
            <strong>{fmtTri(rows.capHeavyCash * 1000)} tiền thật bỏ túi</strong>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-rose-500/80 transition-all"
              style={{ width: `${(rows.capHeavyCash / maxCash) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-[11px] text-muted-foreground">
        <span>
          Dù báo lãi (EPS) <strong>giống hệt nhau</strong> (100 → {Math.round(rows.finalNi)} tỷ), DN nhẹ vốn tạo ra tiền mặt gấp{' '}
          <strong className="text-emerald-600 dark:text-emerald-400">
            {(rows.capLightCash / rows.capHeavyCash).toFixed(1)}×
          </strong>{' '}
          để trả cổ tức hoặc mua lại cổ phiếu!
        </span>
        {onNavigateValuation && (
          <button
            type="button"
            onClick={() => onNavigateValuation('BMP')}
            className="inline-flex items-center gap-1 font-bold text-primary hover:underline cursor-pointer"
          >
            Xem BMP <ExternalLink className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 5. LAB: BẢNG KIỂM PRE-MORTEM & 10 THIÊN KIẾN MUNGER
// ============================================================================
const MUNGER_CHECKS = [
  'Tôi mua vì đã đọc BCTC & định giá chứ KHÔNG phải nghe room/bạn bè (Chống Social Proof)',
  'Tôi đã viết ra 3 lý do khiến luận điểm đầu tư này CÓ THỂ SAI (Chống Confirmation Bias)',
  'Nếu cổ phiếu giảm 30% ngày mai, tôi sẽ vui vẻ mua thêm thay vì hoảng loạn (Chống Loss Aversion)',
  'Tôi KHÔNG dùng tiền vay margin hay tiền cần dùng trong 3 năm tới (Tự tạo lưới an toàn)',
  'Tôi hiểu rõ doanh nghiệp kiếm tiền từ đâu trong 3 câu đơn giản (Vòng tròn năng lực)',
  'Lợi ích ban lãnh đạo gắn chặt với cổ đông nhỏ lẻ, không có lịch sử rút ruột (Incentives)',
  'Tôi KHÔNG cố "gỡ lại" từ một mã đang lỗ trước đó (Chống Sunk Cost & Revenge Trading)',
  'Tôi đã kiểm tra Reverse DCF xem giá hiện tại có đòi tăng trưởng phi thực tế không (Chống Anchoring)',
  'Tôi KHÔNG mua đuổi chỉ vì giá đã tăng mạnh 3 tháng qua (Chống FOMO / Recency Bias)',
  'Tôi đã so sánh lợi nhuận kỳ vọng với gửi tiết kiệm 12T và cổ phiếu tốt nhất đang có (Chi phí cơ hội)',
];

function MungerPremortemLab() {
  const [checked, setChecked] = useState<boolean[]>(() => MUNGER_CHECKS.map(() => false));
  const count = checked.filter(Boolean).length;
  const status =
    count >= 9
      ? { label: 'Rất tỉnh táo - Đủ kỷ luật cân nhắc giải ngân', cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', Icon: ShieldCheck }
      : count >= 6
        ? { label: 'Cẩn trọng - Còn vài điểm mù cần kiểm chứng thêm', cls: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300', Icon: AlertTriangle }
        : { label: 'DỪNG LẠI - Rủi ro dính bẫy cảm xúc / thiên kiến rất cao!', cls: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300', Icon: ShieldAlert };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={cn('inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold', status.cls)}>
          <status.Icon className="h-4 w-4 shrink-0" />
          <span>
            {count}/10 đạt • {status.label}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setChecked(MUNGER_CHECKS.map(() => false))}
          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" /> Đặt lại
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {MUNGER_CHECKS.map((txt, idx) => {
          const on = checked[idx];
          return (
            <button
              key={idx}
              type="button"
              onClick={() =>
                setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
              }
              className={cn(
                'flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11.5px] transition-colors cursor-pointer',
                on
                  ? 'border-emerald-500/40 bg-emerald-500/[0.06] text-foreground'
                  : 'border-border bg-background/60 text-muted-foreground hover:text-foreground hover:border-primary/40'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                  on ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-muted-foreground/40'
                )}
              >
                {on && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span className="leading-snug">{txt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 6. LAB: CHU KỲ NỢ RAY DALIO (INTERACTIVE SLIDER)
// ============================================================================
function DalioCycleLab() {
  const [pos, setPos] = useState(25); // 0..100
  const phase =
    pos < 25
      ? {
          name: 'Pha 1: Phục hồi & Nới lỏng sớm',
          rate: 'Thấp / Đang hạ',
          inflation: 'Thấp & ổn định',
          credit: 'Mới bắt đầu tăng trở lại',
          winners: 'Cổ phiếu tăng trưởng, Công nghệ, Bán lẻ, Ngân hàng, Thép',
          action: 'Tăng tỷ trọng cổ phiếu có con hào + chu kỳ đầu ngành khi định giá còn chiết khấu.',
          badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        }
      : pos < 52
        ? {
            name: 'Pha 2: Mở rộng nóng & Lạm phát nhích lên',
            rate: 'Bắt đầu tăng dần',
            inflation: 'Tăng rõ rệt',
            credit: 'Tăng nhanh, tài sản tăng mạnh',
            winners: 'Hàng hóa, Dầu khí, Phân bón/Hóa chất, DN có quyền định giá mạnh',
            action: 'Bắt đầu siết chuẩn Biên an toàn, chốt dần cổ phiếu nóng không có dòng tiền thật.',
            badge: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
          }
        : pos < 76
          ? {
              name: 'Pha 3: Thắt chặt & Đỉnh chu kỳ nợ',
              rate: 'Cao để kiềm lạm phát & giữ tỷ giá',
              inflation: 'Cao / Khó chịu',
              credit: 'Bị siết, chi phí vay đắt đỏ',
              winners: 'Tiền gửi kỳ hạn ngắn (lãi cao!), Vàng, Điện/Nước Net Cash trả cổ tức',
              action: 'Phòng thủ mạnh! Tránh DN vay nợ/trái phiếu cao, gom tiền mặt chờ cơ hội.',
              badge: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
            }
          : {
              name: 'Pha 4: Giảm đòn bẩy / Đáy suy thoái',
              rate: 'Bắt đầu quay đầu hạ giải cứu',
              inflation: 'Hạ nhiệt nhanh',
              credit: 'Đóng băng, xảy ra ép bán tháo',
              winners: 'Trái phiếu dài hạn, Tiền mặt sẵn có để GOM cổ phiếu con hào giá hời',
              action: 'Thời điểm vàng của người cầm tiền mặt! Áp dụng Biên an toàn 30-40% mua dần.',
              badge: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
            };

  const W = 560;
  const H = 175;
  const xStart = 20;
  const xEnd = W - 20;
  const ptsProd = `${xStart},122 ${xEnd},55`;
  const wavePath = Array.from({ length: 101 }, (_, i) => {
    const x = xStart + (i / 100) * (xEnd - xStart);
    const trendY = 122 - (i / 100) * 67;
    const waveY = -Math.sin((i / 100) * Math.PI * 2) * 34;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(trendY + waveY).toFixed(1)}`;
  }).join(' ');
  const curX = xStart + (pos / 100) * (xEnd - xStart);
  const curY = 122 - (pos / 100) * 67 - Math.sin((pos / 100) * Math.PI * 2) * 34;

  return (
    <div className="space-y-3 rounded-xl border bg-card p-3.5">
      <SliderRow
        label="Vị trí hiện tại trên Chu kỳ nợ ngắn hạn (5-8 năm)"
        value={pos}
        display={phase.name}
        min={0}
        max={100}
        onChange={setPos}
      />

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Biểu đồ chu kỳ nợ Ray Dalio">
        {/* Colored background zones */}
        <rect x={xStart} y={10} width={(xEnd - xStart) * 0.25} height={140} fill="#10b981" fillOpacity={0.07} />
        <rect x={xStart + (xEnd - xStart) * 0.25} y={10} width={(xEnd - xStart) * 0.27} height={140} fill="#f59e0b" fillOpacity={0.07} />
        <rect x={xStart + (xEnd - xStart) * 0.52} y={10} width={(xEnd - xStart) * 0.24} height={140} fill="#ef4444" fillOpacity={0.07} />
        <rect x={xStart + (xEnd - xStart) * 0.76} y={10} width={(xEnd - xStart) * 0.24} height={140} fill="#0ea5e9" fillOpacity={0.07} />
        {/* Productivity line */}
        <polyline points={ptsProd} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.8} strokeDasharray="5 4" />
        {/* Debt cycle wave */}
        <path d={wavePath} fill="none" stroke="var(--color-primary)" strokeWidth={2.8} />
        {/* Active marker */}
        <line x1={curX} x2={curX} y1={10} y2={150} stroke="var(--color-primary)" strokeOpacity={0.35} strokeDasharray="3 2" />
        <circle cx={curX} cy={curY} r={6.5} fill="var(--color-primary)" stroke="white" strokeWidth={2} />
        <text x={xStart + 4} y={165} fontSize="9.5" fill="currentColor" fillOpacity={0.6}>Phục hồi</text>
        <text x={W * 0.36} y={165} fontSize="9.5" fill="currentColor" fillOpacity={0.6}>Bùng nổ</text>
        <text x={W * 0.61} y={165} fontSize="9.5" fill="currentColor" fillOpacity={0.6}>Thắt chặt</text>
        <text x={W * 0.82} y={165} fontSize="9.5" fill="currentColor" fillOpacity={0.6}>Giảm đòn bẩy</text>
      </svg>

      <div className={cn('rounded-xl border p-3 text-xs space-y-1.5', phase.badge)}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <span className="opacity-75 text-[10px] block">Lãi suất NHTW (Fed/NHNN)</span>
            <strong>{phase.rate}</strong>
          </div>
          <div>
            <span className="opacity-75 text-[10px] block">Lạm phát</span>
            <strong>{phase.inflation}</strong>
          </div>
          <div>
            <span className="opacity-75 text-[10px] block">Tín dụng</span>
            <strong>{phase.credit}</strong>
          </div>
        </div>
        <div className="pt-1.5 border-t border-current/15 space-y-1">
          <p>
            <strong>Nhóm tài sản hưởng lợi:</strong> {phase.winners}
          </p>
          <p>
            <strong>Hành động gợi ý:</strong> {phase.action}
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. LAB: CON LẮC TÂM LÝ HOWARD MARKS (INTERACTIVE SVG PENDULUM)
// ============================================================================
function MarksPendulumLab() {
  const [swing, setSwing] = useState(0); // -100 (Sợ hãi) .. +100 (Tham lam)
  // SVG y hướng xuống nên trừ góc: swing < 0 -> lệch TRÁI (Sợ hãi), swing > 0 -> lệch PHẢI (Tham lam)
  const angleDeg = -(swing / 100) * 58;
  const rad = ((angleDeg + 90) * Math.PI) / 180;
  const cx = 200;
  const cy = 22;
  const len = 108;
  const bx = cx + len * Math.cos(rad);
  const by = cy + len * Math.sin(rad);

  const zone =
    swing <= -45
      ? {
          title: 'Sợ hãi tột độ ("Không có giá nào quá thấp!")',
          lvl1: 'Kinh tế sụp rồi, bán sạch đi giữ mạng!',
          lvl2: 'Mọi tin xấu nhất đã phản ánh quá đà vào giá; biên an toàn rất lớn và xuất hiện người buộc phải bán.',
          stance: 'TẤN CÔNG MẠNH (75%-85% cổ phiếu con hào)',
          cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
          ballColor: '#10b981',
        }
      : swing < 40
        ? {
            title: 'Vùng cân bằng tương đối (Tâm lý bình thường)',
            lvl1: 'Thị trường đi ngang nhàm chán.',
            lvl2: 'Phân hóa cao - cơ hội nằm ở chọn đúng doanh nghiệp có con hào & định giá ngược hợp lý.',
            stance: 'CÂN BẰNG (50%-65% cổ phiếu chất lượng + tiền mặt dự phòng)',
            cls: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
            ballColor: '#0ea5e9',
          }
        : {
            title: 'Tham lam tột độ ("Lần này sẽ khác!")',
            lvl1: 'Ai cũng khoe lãi, không mua ngay sẽ lỡ cơ hội!',
            lvl2: 'Rủi ro đạt ĐỈNH dù bề ngoài trông an toàn nhất! Giá không còn biên an toàn, margin căng cứng.',
            stance: 'PHÒNG THỦ MẠNH (Giữ 40%-60% tiền mặt/tiền gửi, hạ đòn bẩy về 0)',
            cls: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
            ballColor: '#ef4444',
          };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-3.5">
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 400 155" className="w-full max-w-md h-auto" role="img" aria-label="Con lắc tâm lý Howard Marks">
          {/* Arc path */}
          <path d="M 108 80 A 108 108 0 0 0 292 80" fill="none" stroke="currentColor" strokeOpacity={0.14} strokeWidth={8} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={4} fill="currentColor" fillOpacity={0.5} />
          <line x1={cx} y1={cy} x2={bx} y2={by} stroke={zone.ballColor} strokeWidth={2.5} />
          <circle cx={bx} cy={by} r={14} fill={zone.ballColor} stroke="white" strokeWidth={2.5} />
          <text x={32} y={76} fontSize="10" fontWeight="700" fill="#10b981">SỢ HÃI</text>
          <text x={18} y={90} fontSize="9" fill="currentColor" fillOpacity={0.6}>(Cơ hội lớn)</text>
          <text x={312} y={76} fontSize="10" fontWeight="700" fill="#ef4444">THAM LAM</text>
          <text x={312} y={90} fontSize="9" fill="currentColor" fillOpacity={0.6}>(Rủi ro đỉnh)</text>
          <text x={cx} y={148} textAnchor="middle" fontSize="9" fill="currentColor" fillOpacity={0.55}>
            Vị trí cân bằng (hiếm khi dừng ở đây)
          </text>
        </svg>

        <div className="w-full max-w-md space-y-1">
          <SliderRow
            label="Kéo tâm lý thị trường hiện tại"
            value={swing}
            display={swing > 0 ? `+${swing} (Lạc quan)` : swing < 0 ? `${swing} (Bi quan)` : '0 (Trung tính)'}
            min={-100}
            max={100}
            onChange={setSwing}
          />
        </div>
      </div>

      <div className={cn('rounded-xl border p-3.5 text-xs space-y-2', zone.cls)}>
        <div className="font-bold text-sm">{zone.title}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="rounded-lg bg-background/70 p-2.5">
            <div className="text-[10px] font-bold uppercase opacity-70">Tư duy Bậc 1 (Đám đông)</div>
            <p className="mt-0.5 font-medium">{zone.lvl1}</p>
          </div>
          <div className="rounded-lg bg-background/75 p-2.5 border border-current/20">
            <div className="text-[10px] font-bold uppercase opacity-80">Tư duy Bậc 2 (Howard Marks)</div>
            <p className="mt-0.5 font-semibold">{zone.lvl2}</p>
          </div>
        </div>
        <div className="font-bold pt-1 border-t border-current/15 flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 shrink-0" />
          <span>Chiến lược gợi ý: {zone.stance}</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. LAB: SETH KLARMAN - TOÁN HỌC THUA LỖ & BIÊN AN TOÀN
// ============================================================================
function KlarmanMosLab() {
  const [lossPct, setLossPct] = useState(50);
  const [mosPct, setMosPct] = useState(35);

  const recoveryNeeded = (1 / (1 - lossPct / 100) - 1) * 100;
  // Giả sử giá trị thực = 100đ, mua tại 100*(1 - mosPct%)
  const buyPrice = 100 * (1 - mosPct / 100);
  const upsideToFair = ((100 - buyPrice) / buyPrice) * 100;
  // Nếu ta định giá sai bị giảm 25% (giá trị thực chỉ còn 75đ)
  const downsideIfWrong25 = ((75 - buyPrice) / buyPrice) * 100;

  const lossBars = [10, 20, 30, 50, 70, 80];

  return (
    <div className="space-y-4 rounded-xl border bg-card p-3.5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Loss recovery */}
        <div className="space-y-3 rounded-xl border bg-background/60 p-3">
          <SliderRow
            label="Nếu danh mục bị lỗ"
            value={lossPct}
            display={`−${lossPct}%`}
            min={5}
            max={90}
            step={5}
            onChange={setLossPct}
          />
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.08] p-2.5 flex items-center justify-between text-xs tabular-nums">
            <span>Cần lãi để quay về hòa vốn:</span>
            <strong className="text-base sm:text-lg text-rose-600 dark:text-rose-400">
              +{Math.round(recoveryNeeded).toLocaleString('vi-VN')}%
            </strong>
          </div>
          <div className="space-y-1.5 text-[11px] tabular-nums">
            {lossBars.map((l) => {
              const rec = Math.round((1 / (1 - l / 100) - 1) * 100);
              return (
                <div key={l} className="grid grid-cols-12 items-center gap-1.5">
                  <span className="col-span-3 text-muted-foreground">Lỗ −{l}%</span>
                  <div className="col-span-6 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn('h-full rounded-full', l >= 50 ? 'bg-rose-500' : 'bg-amber-500')}
                      style={{ width: `${Math.min(100, (rec / 400) * 100)}%` }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-semibold">+{rec}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Asymmetric Margin of Safety */}
        <div className="space-y-3 rounded-xl border bg-background/60 p-3">
          <SliderRow
            label="Biên an toàn áp dụng (Giá trị thực ước tính = 100k)"
            value={mosPct}
            display={`${mosPct}% (Mua ở ${Math.round(buyPrice)}k)`}
            min={0}
            max={60}
            step={5}
            onChange={setMosPct}
          />
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/[0.08] p-2.5 space-y-0.5">
              <div className="text-[10px] text-muted-foreground">Đúng (về 100k)</div>
              <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                +{upsideToFair.toFixed(1)}%
              </div>
            </div>
            <div
              className={cn(
                'rounded-lg border p-2.5 space-y-0.5',
                downsideIfWrong25 >= 0
                  ? 'border-emerald-500/35 bg-emerald-500/[0.08]'
                  : 'border-rose-500/35 bg-rose-500/[0.08]'
              )}
            >
              <div className="text-[10px] text-muted-foreground">Sai −25% (còn 75k)</div>
              <div
                className={cn(
                  'text-lg font-extrabold',
                  downsideIfWrong25 >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                )}
              >
                {downsideIfWrong25 >= 0 ? '+' : ''}
                {downsideIfWrong25.toFixed(1)}%
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-muted/60 p-2.5 text-[11px] leading-relaxed text-foreground/90 flex items-start gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <span>
              {mosPct >= 25
                ? `Với biên an toàn ${mosPct}%, ngay cả khi bạn định giá HỚ −25% (giá trị thực chỉ còn 75k), kết quả vẫn là ${downsideIfWrong25 >= 0 ? 'LÃI' : 'LỖ RẤT NHẸ'} (${downsideIfWrong25.toFixed(1)}%) - còn đúng thì ăn +${upsideToFair.toFixed(1)}%!`
                : 'Biên an toàn mỏng khiến sai số định giá nhỏ cũng biến thành lỗ nặng. Tăng lên ≥ 25-35% để thấy sức mạnh bất đối xứng!'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// DISPATCHER
// ============================================================================
export function AcademyLab({ labId, onNavigateTicker, onNavigateValuation }: AcademyLabProps) {
  switch (labId) {
    case 'engineer_compound':
      return <EngineerCompoundLab />;
    case 'buffett_truth':
      return <BuffettTruthLab />;
    case 'accounting_flow':
      return <AccountingFlowLab onNavigateTicker={onNavigateTicker} />;
    case 'buffett_capital_lab':
      return <BuffettCapitalLab onNavigateValuation={onNavigateValuation} />;
    case 'munger_premortem':
      return <MungerPremortemLab />;
    case 'dalio_cycle':
      return <DalioCycleLab />;
    case 'marks_pendulum':
      return <MarksPendulumLab />;
    case 'klarman_mos':
      return <KlarmanMosLab />;
    default:
      return null;
  }
}
