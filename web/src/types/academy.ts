export type CourseLevel = 'co-ban' | 'trung-cap' | 'nang-cao';

export type AcademyLabId =
  | 'engineer_compound'
  | 'buffett_truth'
  | 'accounting_flow'
  | 'buffett_capital_lab'
  | 'munger_premortem'
  | 'dalio_cycle'
  | 'marks_pendulum'
  | 'klarman_mos';

export type AcademyActionTarget =
  | { kind: 'screener'; label: string }
  | { kind: 'valuation'; symbol?: string; label: string }
  | { kind: 'ticker'; symbol: string; label: string };

export type LessonBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'bullets'; title?: string; items: string[] }
  | {
      type: 'callout';
      tone: 'insight' | 'warning' | 'quote' | 'tip' | 'trick';
      title: string;
      text: string;
      author?: string;
    }
  | {
      type: 'table';
      caption?: string;
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'formula';
      label: string;
      expression: string;
      note?: string;
    }
  | {
      type: 'pair_grid';
      title?: string;
      items: Array<{
        leftLabel: string;
        leftText: string;
        rightLabel: string;
        rightText: string;
      }>;
    }
  | {
      type: 'lab';
      labId: AcademyLabId;
      title: string;
      subtitle: string;
    };

export interface LessonQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyLesson {
  id: string;
  title: string;
  subtitle: string;
  readMinutes: number;
  keyTakeaways: string[];
  blocks: LessonBlock[];
  actions?: AcademyActionTarget[];
  quiz?: LessonQuiz;
}

export interface AcademyModule {
  id: string;
  order: number;
  level: CourseLevel;
  shortTitle: string;
  title: string;
  mentor: string;
  bookRef: string;
  accentClass: string;
  badgeClass: string;
  summary: string;
  iconName:
    | 'wallet'
    | 'crown'
    | 'file_text'
    | 'gem'
    | 'brain'
    | 'binoculars'
    | 'globe'
    | 'gauge'
    | 'shield';
  lessons: AcademyLesson[];
}
