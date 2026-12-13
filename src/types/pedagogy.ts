export type ModuleId =
  | "directed-numbers-bedmas-fractions"
  | "algebraic-expressions-linear-equations"
  | "percentages-ratios"
  | "geometry-measurement"
  | "linear-functions-gradients"
  | "data-probability";

export type ModuleStatus = "active" | "coming_soon";

export type ChallengeType = "choice-gap" | "click-error";

export interface SolutionToken {
  text: string;
  /** Optional punctuation or notation rendered right after the token */
  suffix?: string;
  isErrorTarget?: boolean;
  correction?: string;
  /** Optional step label (e.g. "Step 1", "Given") for worked-solution analysis */
  stepLabel?: string;
  /** When true, rendered as problem context and cannot be selected as an error */
  readOnly?: boolean;
}

export interface ChoiceGapPrompt {
  type: "choice-gap";
  sentenceBefore: string;
  sentenceAfter: string;
  options: string[];
  correctOption: string;
}

export interface ClickErrorPrompt {
  type: "click-error";
  tokens: SolutionToken[];
  errorStep: string;
  correctStep: string;
}

export type ChallengePrompt = ChoiceGapPrompt | ClickErrorPrompt;

export interface SocraticOption {
  id: string;
  text: string;
  isCorrect: boolean;
  gentleHint: string;
}

export interface SocraticStep {
  id: string;
  question: string;
  options: SocraticOption[];
}

export interface ChallengeItem {
  id: string;
  moduleId: ModuleId;
  targetConcept: string;
  errorPattern: string;
  criterionTag: string;
  prompt: ChallengePrompt;
  deducedRuleSummary: string;
  socraticTree: SocraticStep[];
  /** Alternative problem shown later in the session if Socratic help was needed */
  reinforcementPrompt: ChallengePrompt;
}

export interface ModuleCatalogItem {
  id: ModuleId;
  order: number;
  title: string;
  subtitle: string;
  mypLevel: string;
  criteriaRef: string;
  atlFocus: string;
  status: ModuleStatus;
  icon:
    | "Calculator"
    | "Sigma"
    | "Percent"
    | "Compass"
    | "TrendingUp"
    | "BarChart3";
  accentColor: "navy" | "slate" | "indigo" | "teal" | "amber" | "sky";
  description: string;
  badgeName: string;
  totalChallenges: number;
}

export type AttemptOutcome =
  | "direct"
  | "socratic_guided"
  | "reinforcement_direct"
  | "reinforcement_socratic";

export interface AttemptLog {
  id: string;
  timestamp: string;
  moduleId: ModuleId;
  challengeId: string;
  targetConcept: string;
  errorPattern: string;
  outcome: AttemptOutcome;
  socraticStepsUsed: number;
  initialWrongSelection?: string;
}

export interface ReinforcementItem {
  challengeId: string;
  moduleId: ModuleId;
  targetConcept: string;
  errorPattern: string;
  queuedAt: string;
}

export interface ModuleProgress {
  masteryPoints: number;
  directHits: number;
  socraticHits: number;
  completedChallengeIds: string[];
  badgeEarned: boolean;
  lastPracticedAt: string | null;
}

export interface StudentProfile {
  id: string;
  displayName: string;
  email?: string;
  classroom?: string;
  grade: "IB MYP 1–3";
}

/**
 * Cleanly structured for localStorage and Firebase Auth + Firestore (students_myp_math)
 */
export interface StudentProgressStore {
  schemaVersion: number;
  studentProfile: StudentProfile;
  moduleProgress: Record<ModuleId, ModuleProgress>;
  sessionLogs: AttemptLog[];
  reinforcementQueue: ReinforcementItem[];
  updatedAt?: string;
}

export interface ActiveSessionTask {
  challenge: ChallengeItem;
  isReinforcement: boolean;
}
