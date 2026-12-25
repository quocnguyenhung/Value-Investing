import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Binoculars,
  BookOpen,
  Brain,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  Gauge,
  Gem,
  Globe,
  GraduationCap,
  Lightbulb,
  LineChart,
  Menu,
  Quote,
  Search,
  Shield,
  Sparkles,
  Wallet,
  X,
  AlertTriangle,
} from 'lucide-react';
import { AcademyLab } from '@/components/AcademyLabs';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ACADEMY_MODULES, COURSE_LEVEL_META, TOTAL_LESSONS } from '@/data/academyCurriculum';
import { cn, stripAccents } from '@/lib/utils';
import type {
  AcademyActionTarget,
  AcademyLesson,
  AcademyModule,
  CourseLevel,
  LessonBlock,
} from '@/types/academy';

interface LearnPageProps {
  onNavigateHome: () => void;
  onNavigateScreener: () => void;
  onNavigateValuation: (symbol?: string) => void;
  onNavigateCharts: (symbol?: string) => void;
  onSelectTicker: (ticker: string) => void;
  onOpenCommandSearch: () => void;
}

const PROGRESS_STORAGE_KEY = 'vn-bctc-academy-completed-v1';

const MODULE_ICONS = {
  wallet: Wallet,
  crown: Crown,
  file_text: FileText,
  gem: Gem,
  brain: Brain,
  binoculars: Binoculars,
  globe: Globe,
  gauge: Gauge,
  shield: Shield,
};

function loadCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function renderBoldText(text: string): ReactNode[] {
  // Parser đệ quy an toàn cho **in đậm**, *in nghiêng* và `code` (hỗ trợ lồng nhau, không dùng dangerouslySetInnerHTML)
  const nodes: ReactNode[] = [];
  let buf = '';
  let i = 0;
  let key = 0;

  const flushBuf = () => {
    if (buf) {
      nodes.push(<span key={key++}>{buf}</span>);
      buf = '';
    }
  };

  while (i < text.length) {
    // Inline code `...`
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      if (end > i + 1) {
        flushBuf();
        nodes.push(
          <code
            key={key++}
            className="rounded bg-muted px-1.5 py-0.5 text-[0.88em] font-mono font-semibold text-primary"
          >
            {text.slice(i + 1, end)}
          </code>
        );
        i = end + 1;
        continue;
      }
    }

    // Bold **...** (hỗ trợ trường hợp *** kết thúc cả * nghiêng bên trong lẫn ** đậm bên ngoài)
    if (text.startsWith('**', i)) {
      let end = text.indexOf('**', i + 2);
      if (end > i + 2) {
        if (text[end + 2] === '*') {
          const innerSingle = text.slice(i + 2, end).replace(/\*\*/g, '').split('*').length - 1;
          if (innerSingle % 2 === 1) {
            end += 1;
          }
        }
        flushBuf();
        nodes.push(
          <strong key={key++} className="font-bold text-foreground">
            {renderBoldText(text.slice(i + 2, end))}
          </strong>
        );
        i = end + 2;
        continue;
      }
    }

    // Italic *...* (bỏ qua cặp ** bên trong khi tìm dấu * đóng)
    if (text[i] === '*' && !text.startsWith('**', i)) {
      let j = i + 1;
      let end = -1;
      while (j < text.length && text[j] !== '\n') {
        if (text.startsWith('**', j)) {
          j += 2;
          continue;
        }
        if (text[j] === '*') {
          end = j;
          break;
        }
        j += 1;
      }
      if (end > i + 1) {
        flushBuf();
        nodes.push(
          <em key={key++} className="italic">
            {renderBoldText(text.slice(i + 1, end))}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    buf += text[i];
    i += 1;
  }

  flushBuf();
  return nodes;
}

function renderRichParagraphs(text: string) {
  return text.split('\n').map((line, i) => (
    <p key={i} className="leading-relaxed">
      {renderBoldText(line)}
    </p>
  ));
}

export function LearnPage({
  onNavigateHome,
  onNavigateScreener,
  onNavigateValuation,
  onNavigateCharts,
  onSelectTicker,
  onOpenCommandSearch,
}: LearnPageProps) {
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedIds());
  const [levelFilter, setLevelFilter] = useState<'all' | CourseLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});

  // Flatten all lessons for Prev/Next & progress lookup
  const allFlatLessons = useMemo(() => {
    const out: Array<{ module: AcademyModule; lesson: AcademyLesson }> = [];
    for (const mod of ACADEMY_MODULES) {
      for (const lesson of mod.lessons) {
        out.push({ module: mod, lesson });
      }
    }
    return out;
  }, []);

  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    const done = new Set(loadCompletedIds());
    const firstUnfinished = ACADEMY_MODULES.flatMap((m) => m.lessons).find((l) => !done.has(l.id));
    return firstUnfinished?.id ?? ACADEMY_MODULES[0].lessons[0].id;
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [completedIds]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const completedCount = completedIds.filter((id) => allFlatLessons.some((x) => x.lesson.id === id)).length;
  const progressPct = TOTAL_LESSONS > 0 ? Math.round((completedCount / TOTAL_LESSONS) * 100) : 0;

  const filteredModules = useMemo(() => {
    const q = stripAccents(searchQuery);
    return ACADEMY_MODULES.filter((m) => {
      if (levelFilter !== 'all' && m.level !== levelFilter) return false;
      if (!q) return true;
      const hay = stripAccents(
        `${m.title} ${m.shortTitle} ${m.mentor} ${m.bookRef} ${m.summary} ${m.lessons
          .map((l) => `${l.title} ${l.subtitle}`)
          .join(' ')}`
      );
      return hay.includes(q);
    });
  }, [levelFilter, searchQuery]);

  const activeIdx = allFlatLessons.findIndex((x) => x.lesson.id === activeLessonId);
  const currentEntry = allFlatLessons[activeIdx >= 0 ? activeIdx : 0];
  const prevEntry = activeIdx > 0 ? allFlatLessons[activeIdx - 1] : null;
  const nextEntry = activeIdx < allFlatLessons.length - 1 ? allFlatLessons[activeIdx + 1] : null;

  const toggleComplete = (id: string) => {
    setCompletedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSelectLesson = (id: string) => {
    setActiveLessonId(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAction = (a: AcademyActionTarget) => {
    if (a.kind === 'screener') onNavigateScreener();
    else if (a.kind === 'valuation') onNavigateValuation(a.symbol);
    else onSelectTicker(a.symbol);
  };

  const renderBlock = (block: LessonBlock, idx: number) => {
    switch (block.type) {
      case 'heading':
        return (
          <h3 key={idx} className="text-base sm:text-lg font-extrabold tracking-tight pt-2 text-foreground">
            {block.text}
          </h3>
        );
      case 'paragraph':
        return (
          <p key={idx} className="text-sm leading-7 text-foreground/90">
            {renderBoldText(block.text)}
          </p>
        );
      case 'bullets':
        return (
          <div key={idx} className="space-y-2 rounded-xl border bg-background/60 p-3.5 sm:p-4">
            {block.title && <div className="text-sm font-bold text-foreground">{block.title}</div>}
            <ul className="space-y-2 text-sm leading-relaxed text-foreground/90">
              {block.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-primary shrink-0 mt-1" />
                  <span>{renderBoldText(item)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 'callout': {
        const toneCfg = {
          insight: {
            cls: 'border-primary/35 bg-primary/[0.06]',
            icon: <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />,
          },
          tip: {
            cls: 'border-emerald-500/35 bg-emerald-500/[0.07]',
            icon: <Lightbulb className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />,
          },
          trick: {
            cls: 'border-amber-500/35 bg-amber-500/[0.07]',
            icon: <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />,
          },
          warning: {
            cls: 'border-rose-500/35 bg-rose-500/[0.07]',
            icon: <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />,
          },
          quote: {
            cls: 'border-l-4 border-l-primary border-y border-r border-border bg-muted/40',
            icon: <Quote className="h-4 w-4 text-primary shrink-0 mt-0.5" />,
          },
        }[block.tone];
        return (
          <div key={idx} className={cn('rounded-xl border p-3.5 sm:p-4 space-y-1.5 text-sm', toneCfg.cls)}>
            <div className="flex items-start gap-2 font-bold text-foreground">
              {toneCfg.icon}
              <span>{block.title}</span>
            </div>
            <div className="pl-6 space-y-1 text-foreground/90 text-[13.5px]">
              {renderRichParagraphs(block.text)}
              {block.author && (
                <div className="pt-1 text-xs font-semibold text-muted-foreground italic">
                  - {block.author}
                </div>
              )}
            </div>
          </div>
        );
      }
      case 'formula':
        return (
          <div key={idx} className="rounded-xl border border-primary/25 bg-card p-3.5 space-y-1.5 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wide text-primary">
              {block.label}
            </div>
            <div className="font-mono text-xs sm:text-sm font-bold text-foreground bg-muted/60 rounded-lg px-3 py-2 overflow-x-auto">
              {block.expression}
            </div>
            {block.note && (
              <p className="text-xs text-muted-foreground leading-relaxed">
                {renderBoldText(block.note)}
              </p>
            )}
          </div>
        );
      case 'table':
        return (
          <div key={idx} className="space-y-1.5">
            {block.caption && (
              <div className="text-xs font-bold text-muted-foreground">
                {renderBoldText(block.caption)}
              </div>
            )}
            <div className="overflow-x-auto rounded-xl border bg-card">
              <table className="w-full text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b bg-muted/60 text-left text-muted-foreground">
                    {block.headers.map((h) => (
                      <th key={h} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-border/50 last:border-0 align-top">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={cn(
                            'px-3 py-2.5 leading-relaxed',
                            cIdx === 0 ? 'font-semibold text-foreground min-w-[140px]' : 'text-foreground/85'
                          )}
                        >
                          {renderBoldText(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'pair_grid':
        return (
          <div key={idx} className="space-y-2.5">
            {block.title && (
              <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {block.title}
              </div>
            )}
            <div className="space-y-2">
              {block.items.map((pair, pIdx) => (
                <div
                  key={pIdx}
                  className="grid grid-cols-1 md:grid-cols-12 rounded-xl border bg-card overflow-hidden"
                >
                  <div className="md:col-span-5 bg-muted/45 p-3.5 border-b md:border-b-0 md:border-r">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      {pair.leftLabel}
                    </div>
                    <p className="text-sm font-bold text-foreground mt-1 leading-snug">
                      {renderBoldText(pair.leftText)}
                    </p>
                  </div>
                  <div className="md:col-span-7 p-3.5 bg-primary/[0.03]">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-primary">
                      {pair.rightLabel}
                    </div>
                    <p className="text-[13px] text-foreground/90 mt-1 leading-relaxed">
                      {renderBoldText(pair.rightText)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'lab':
        return (
          <div key={idx} className="rounded-2xl border-2 border-primary/25 bg-primary/[0.025] p-3.5 sm:p-4 space-y-3">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Thực hành tương tác trực quan</span>
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-foreground">{block.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{block.subtitle}</p>
            </div>
            <AcademyLab
              labId={block.labId}
              onNavigateTicker={onSelectTicker}
              onNavigateValuation={onNavigateValuation}
            />
          </div>
        );
      default:
        return null;
    }
  };

  const renderSidebarContent = () => (
    <div className="space-y-3">
      {/* Search + Level Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bài học (Dalio, Marks, Float...)"
            className="h-8.5 w-full rounded-lg border border-input bg-background pl-8 pr-7 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'all', label: 'Tất cả (9)' },
              { id: 'co-ban', label: 'Cơ bản' },
              { id: 'trung-cap', label: 'Trung cấp' },
              { id: 'nang-cao', label: 'Nâng cao' },
            ] as const
          ).map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => setLevelFilter(lvl.id)}
              className={cn(
                'rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer',
                levelFilter === lvl.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              {lvl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Module List */}
      <div className="space-y-2">
        {filteredModules.map((mod) => {
          const ModIcon = MODULE_ICONS[mod.iconName];
          const doneInMod = mod.lessons.filter((l) => completedSet.has(l.id)).length;
          const isCurrentMod = currentEntry.module.id === mod.id;
          return (
            <div
              key={mod.id}
              className={cn(
                'rounded-xl border bg-card overflow-hidden transition-colors',
                isCurrentMod && 'border-primary/45 shadow-2xs'
              )}
            >
              <div className="px-3 py-2 bg-muted/35 border-b border-border/50 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ModIcon className={cn('h-3.5 w-3.5 shrink-0', mod.accentClass)} />
                  <span className="text-xs font-bold truncate">
                    {mod.order}. {mod.shortTitle}
                  </span>
                </div>
                <span className="text-[10px] font-bold tabular-nums text-muted-foreground shrink-0">
                  {doneInMod}/{mod.lessons.length}
                </span>
              </div>

              <div className="p-1 space-y-0.5">
                {mod.lessons.map((lesson) => {
                  const isSelected = currentEntry.lesson.id === lesson.id;
                  const isDone = completedSet.has(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => handleSelectLesson(lesson.id)}
                      className={cn(
                        'w-full flex items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-primary/12 text-primary font-semibold'
                          : 'text-foreground/85 hover:bg-accent/60'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          isDone
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : isSelected
                              ? 'border-primary bg-primary/10'
                              : 'border-muted-foreground/40'
                        )}
                      >
                        {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </span>
                      <span className="line-clamp-2 leading-snug flex-1">{lesson.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {filteredModules.length === 0 && (
          <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
            Không tìm thấy bài học phù hợp.
          </div>
        )}
      </div>
    </div>
  );

  const isCurrentDone = completedSet.has(currentEntry.lesson.id);
  const activeQuiz = currentEntry.lesson.quiz;
  const chosenOpt = quizChoice[currentEntry.lesson.id];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Unified 4-Page Sticky Header */}
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 py-2.5">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="hidden sm:flex items-center gap-2 text-left cursor-pointer group shrink-0"
              aria-label="Về trang chủ VN BCTC"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-primary text-white dark:text-primary-foreground shadow-xs">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
              <div className="hidden lg:block min-w-0">
                <div className="text-sm font-bold tracking-tight leading-none group-hover:text-primary transition-colors">
                  VN BCTC
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 whitespace-nowrap">
                  BCTC • Lọc • Định Giá • Học
                </div>
              </div>
            </button>

            <nav
              aria-label="Điều hướng chính"
              className="inline-flex h-8 items-center rounded-lg border bg-muted/60 p-0.5 text-[11px] sm:text-xs font-semibold"
            >
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex h-full items-center whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <span className="sm:hidden">BCTC</span>
                <span className="hidden sm:inline">Tra cứu BCTC</span>
              </button>
              <button
                type="button"
                onClick={onNavigateScreener}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Gem className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span className="sm:hidden">Lọc</span>
                <span className="hidden sm:inline">Lọc Giá Trị</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateValuation()}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Calculator className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span>Định giá</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateCharts()}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-2 sm:px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <LineChart className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span>Biểu đồ</span>
              </button>
              <button
                type="button"
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md bg-card px-2 sm:px-2.5 text-primary shadow-2xs cursor-default"
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                <span className="sm:hidden">Học</span>
                <span className="hidden sm:inline">Học Viện</span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden"
              aria-label="Mở mục lục khóa học"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onOpenCommandSearch}
              aria-label="Tìm nhanh mã cổ phiếu"
              title="Tìm nhanh (⌘K)"
            >
              <Search className="h-4 w-4" />
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 py-4 space-y-4">
        {/* Academy Hero & Progress */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="default" className="text-[11px] gap-1">
                <GraduationCap className="h-3.5 w-3.5" />
                9 Học phần • {TOTAL_LESSONS} bài học tương tác
              </Badge>
              <Badge variant="outline" className="text-[11px] whitespace-normal text-left leading-snug max-w-full">
                Kỹ sư → Buffett → Munger → Fisher → Dalio → Howard Marks → Klarman
              </Badge>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
              Học Viện Đầu Tư Giá Trị &amp; Tài Chính Cá Nhân (Vừa Lọc Vừa Học)
            </h1>
            <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
              Từ nền tảng tăng thu nhập kỹ sư mới ra trường, bóc trần 5 cơ chế làm giàu thật sự, đến
              bộ công cụ thực chiến nối thẳng vào <strong>/screener</strong> và{' '}
              <strong>/valuation</strong>.
            </p>
          </div>

          <div className="w-full md:w-64 shrink-0 rounded-xl border bg-background/70 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-muted-foreground">Tiến độ học tập</span>
              <span className="font-extrabold tabular-nums text-primary">
                {completedCount}/{TOTAL_LESSONS} bài ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-full rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary cursor-pointer"
            >
              Mở mục lục 9 Học phần
            </button>
          </div>
        </section>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Desktop Module Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-18 max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-1 bctc-scroll">
            {renderSidebarContent()}
          </aside>

          {/* Active Lesson Reader */}
          <article className="lg:col-span-9 rounded-2xl border bg-card p-4 sm:p-7 shadow-xs space-y-5">
            {/* Lesson Header */}
            <header className="space-y-3 pb-4 border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className={cn('text-[10px]', COURSE_LEVEL_META[currentEntry.module.level].badgeClass)}>
                    {COURSE_LEVEL_META[currentEntry.module.level].label}
                  </Badge>
                  <Badge variant="outline" className={cn('text-[10px]', currentEntry.module.badgeClass)}>
                    Học phần {currentEntry.module.order}: {currentEntry.module.mentor}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground ml-1">
                    <Clock className="h-3 w-3" /> ~{currentEntry.lesson.readMinutes} phút đọc
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={isCurrentDone ? 'default' : 'outline'}
                  onClick={() => toggleComplete(currentEntry.lesson.id)}
                  className={cn(
                    'h-8 text-xs gap-1.5',
                    isCurrentDone && 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  )}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isCurrentDone ? 'Đã học xong' : 'Đánh dấu hoàn thành'}</span>
                </Button>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                  {currentEntry.lesson.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {currentEntry.lesson.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>
                  Tài liệu gốc gợi ý: <strong className="text-foreground">{currentEntry.module.bookRef}</strong>
                </span>
              </div>
            </header>

            {/* Key Takeaways Box */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.05] p-3.5 sm:p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Ý cốt lõi cần nhớ (TL;DR)
              </div>
              <ul className="space-y-1 text-[13px] text-foreground/90">
                {currentEntry.lesson.keyTakeaways.map((kt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="leading-relaxed">{renderBoldText(kt)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Content Blocks */}
            <div className="space-y-4">
              {currentEntry.lesson.blocks.map((block, i) => renderBlock(block, i))}
            </div>

            {/* Quick Practice Links ("Vừa học vừa lọc") */}
            {currentEntry.lesson.actions && currentEntry.lesson.actions.length > 0 && (
              <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-3.5 space-y-2">
                <div className="text-xs font-bold text-primary">
                  Thực hành ngay trên dữ liệu 1.513 mã Việt Nam:
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentEntry.lesson.actions.map((act, i) => (
                    <Button
                      key={i}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleAction(act)}
                      className="h-8 text-xs gap-1.5 bg-card hover:border-primary/50 hover:text-primary"
                    >
                      <span>{act.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Active Recall Mini Quiz */}
            {activeQuiz && (
              <div className="rounded-xl border bg-muted/35 p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wide text-primary">
                  Kiểm tra nhanh tư duy
                </div>
                <p className="text-sm font-bold text-foreground leading-snug">
                  {activeQuiz.question}
                </p>
                <div className="space-y-1.5">
                  {activeQuiz.options.map((opt, idx) => {
                    const isPicked = chosenOpt === idx;
                    const isCorrect = idx === activeQuiz.correctIndex;
                    const showResult = chosenOpt !== undefined;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setQuizChoice((prev) => ({ ...prev, [currentEntry.lesson.id]: idx }));
                          if (idx === activeQuiz.correctIndex && !isCurrentDone) {
                            toggleComplete(currentEntry.lesson.id);
                          }
                        }}
                        className={cn(
                          'w-full rounded-lg border px-3 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer flex items-start gap-2',
                          !showResult && 'bg-card hover:border-primary/50 hover:bg-accent/40',
                          showResult && isCorrect && 'border-emerald-500 bg-emerald-500/12 font-semibold text-emerald-800 dark:text-emerald-200',
                          showResult && isPicked && !isCorrect && 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300',
                          showResult && !isPicked && !isCorrect && 'bg-card opacity-65'
                        )}
                      >
                        <span className="font-bold shrink-0">{String.fromCharCode(65 + idx)}.</span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {chosenOpt !== undefined && (
                  <div
                    className={cn(
                      'rounded-lg border p-2.5 text-xs leading-relaxed',
                      chosenOpt === activeQuiz.correctIndex
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                    )}
                  >
                    <strong>
                      {chosenOpt === activeQuiz.correctIndex ? 'Chính xác! ' : 'Chưa đúng lắm - '}
                    </strong>
                    {renderBoldText(activeQuiz.explanation)}
                  </div>
                )}
              </div>
            )}

            {/* Prev / Next Navigation Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t">
              {prevEntry ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectLesson(prevEntry.lesson.id)}
                  className="h-9 text-xs gap-1.5 max-w-[48%]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{prevEntry.lesson.title}</span>
                </Button>
              ) : (
                <span />
              )}

              {nextEntry && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (!isCurrentDone) toggleComplete(currentEntry.lesson.id);
                    handleSelectLesson(nextEntry.lesson.id);
                  }}
                  className="h-9 text-xs gap-1.5 max-w-[48%]"
                >
                  <span className="truncate">Tiếp: {nextEntry.lesson.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Button>
              )}
            </footer>
          </article>
        </div>
      </main>

      {/* Mobile Module Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/55 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mục lục khóa học"
            className="w-[88vw] max-w-sm h-full bg-background border-r p-4 overflow-y-auto shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b">
              <div className="flex items-center gap-2 font-bold text-sm">
                <GraduationCap className="h-4.5 w-4.5 text-primary" />
                <span>Mục lục 9 Học phần</span>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => setMobileMenuOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <footer className="border-t bg-card/50 py-4 px-4 text-center text-[11px] text-muted-foreground">
        Học Viện VN BCTC • Lưu tiến độ học tập trực tiếp trên trình duyệt • Kiến thức phục vụ nghiên
        cứu &amp; giáo dục tài chính cá nhân, không phải khuyến nghị mua/bán.
      </footer>
    </div>
  );
}
