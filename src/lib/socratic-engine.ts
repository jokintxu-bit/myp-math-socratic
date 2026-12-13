import { getChallengesForModule, MODULE_CATALOG } from "@/lib/pedagogy-data";
import type {
  ActiveSessionTask,
  AttemptLog,
  AttemptOutcome,
  ChallengeItem,
  ModuleId,
  ModuleProgress,
  StudentProgressStore,
} from "@/types/pedagogy";

export const POINTS_DIRECT = 10;
export const POINTS_SOCRATIC = 6;
export const POINTS_REINFORCEMENT_DIRECT = 12;
export const POINTS_REINFORCEMENT_SOCRATIC = 4;

function emptyModuleProgress(): ModuleProgress {
  return {
    masteryPoints: 0,
    directHits: 0,
    socraticHits: 0,
    completedChallengeIds: [],
    badgeEarned: false,
    lastPracticedAt: null,
  };
}

export function createInitialModuleProgress(): Record<
  ModuleId,
  ModuleProgress
> {
  return {
    "directed-numbers-bedmas-fractions": emptyModuleProgress(),
    "algebraic-expressions-linear-equations": emptyModuleProgress(),
    "percentages-ratios": emptyModuleProgress(),
    "geometry-measurement": emptyModuleProgress(),
    "linear-functions-gradients": emptyModuleProgress(),
    "data-probability": emptyModuleProgress(),
  };
}

export function createInitialStore(): StudentProgressStore {
  return {
    schemaVersion: 1,
    studentProfile: {
      id: "myp-local-student",
      displayName: "MYP Student",
      grade: "IB MYP 1–3",
    },
    moduleProgress: createInitialModuleProgress(),
    sessionLogs: [],
    reinforcementQueue: [],
  };
}

/**
 * Builds an ordered list of challenges for a practice session.
 * Pending reinforcement items from prior sessions are interleaved early
 * using their alternative variant (`reinforcementPrompt`).
 */
export function buildInitialSessionQueue(
  moduleId: ModuleId,
  store: StudentProgressStore
): ActiveSessionTask[] {
  const allChallenges = getChallengesForModule(moduleId);
  if (allChallenges.length === 0) return [];

  const pendingReinforcementIds = new Set(
    store.reinforcementQueue
      .filter((item) => item.moduleId === moduleId)
      .map((item) => item.challengeId)
  );

  const currentProgress = store.moduleProgress[moduleId];
  const completedSet = new Set(currentProgress?.completedChallengeIds ?? []);

  const uncompleted = allChallenges.filter((c) => !completedSet.has(c.id));
  const completed = allChallenges.filter((c) => completedSet.has(c.id));
  const orderedBase: ChallengeItem[] =
    uncompleted.length > 0 ? [...uncompleted, ...completed] : [...allChallenges];

  const sessionLimit = allChallenges.length <= 12 ? allChallenges.length : 8;
  const sessionBase = orderedBase.slice(0, sessionLimit);

  const tasks: ActiveSessionTask[] = sessionBase.map((challenge) => ({
    challenge,
    isReinforcement: false,
  }));

  const extraReinforcements = allChallenges.filter(
    (c) =>
      pendingReinforcementIds.has(c.id) &&
      !sessionBase.some((b) => b.id === c.id)
  );

  extraReinforcements.forEach((challenge, idx) => {
    const insertAt = Math.min(2 + idx * 2, tasks.length);
    tasks.splice(insertAt, 0, {
      challenge,
      isReinforcement: true,
    });
  });

  return tasks;
}

/**
 * Schedules a missed item later in the active session with an isomorphic variant
 * so the student can verify they internalized the deduced mathematical rule.
 */
export function scheduleReinforcementInQueue(
  queue: ActiveSessionTask[],
  currentIndex: number,
  challenge: ChallengeItem
): ActiveSessionTask[] {
  const alreadyQueuedAhead = queue
    .slice(currentIndex + 1)
    .some(
      (task) => task.challenge.id === challenge.id && task.isReinforcement
    );
  if (alreadyQueuedAhead) {
    return queue;
  }

  const nextQueue = [...queue];
  const insertIndex = Math.min(currentIndex + 3, nextQueue.length);
  nextQueue.splice(insertIndex, 0, {
    challenge,
    isReinforcement: true,
  });
  return nextQueue;
}

export function applyAttemptResult(
  store: StudentProgressStore,
  params: {
    challenge: ChallengeItem;
    isReinforcement: boolean;
    neededSocraticHelp: boolean;
    socraticStepsUsed: number;
    initialWrongSelection?: string;
  }
): StudentProgressStore {
  const {
    challenge,
    isReinforcement,
    neededSocraticHelp,
    socraticStepsUsed,
    initialWrongSelection,
  } = params;

  const now = new Date().toISOString();
  const outcome: AttemptOutcome = isReinforcement
    ? neededSocraticHelp
      ? "reinforcement_socratic"
      : "reinforcement_direct"
    : neededSocraticHelp
      ? "socratic_guided"
      : "direct";

  const pointsEarned =
    outcome === "direct"
      ? POINTS_DIRECT
      : outcome === "socratic_guided"
        ? POINTS_SOCRATIC
        : outcome === "reinforcement_direct"
          ? POINTS_REINFORCEMENT_DIRECT
          : POINTS_REINFORCEMENT_SOCRATIC;

  const prevModule =
    store.moduleProgress[challenge.moduleId] ?? emptyModuleProgress();
  const catalogItem = MODULE_CATALOG.find((m) => m.id === challenge.moduleId);
  const totalInModule = catalogItem?.totalChallenges ?? 10;

  const nextCompleted = prevModule.completedChallengeIds.includes(challenge.id)
    ? prevModule.completedChallengeIds
    : [...prevModule.completedChallengeIds, challenge.id];

  const nextDirectHits =
    prevModule.directHits + (neededSocraticHelp ? 0 : 1);
  const nextSocraticHits =
    prevModule.socraticHits + (neededSocraticHelp ? 1 : 0);
  const nextMasteryPoints = Math.min(
    totalInModule * POINTS_DIRECT,
    prevModule.masteryPoints + pointsEarned
  );

  // Badge earned once student completes at least 8 challenges in the module
  const badgeEarned =
    prevModule.badgeEarned || nextCompleted.length >= Math.min(8, totalInModule);

  const newLog: AttemptLog = {
    id: `${challenge.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    moduleId: challenge.moduleId,
    challengeId: challenge.id,
    targetConcept: challenge.targetConcept,
    errorPattern: challenge.errorPattern,
    outcome,
    socraticStepsUsed,
    initialWrongSelection,
  };

  let nextQueue = [...store.reinforcementQueue];
  if (neededSocraticHelp) {
    const exists = nextQueue.some((item) => item.challengeId === challenge.id);
    if (!exists) {
      nextQueue.push({
        challengeId: challenge.id,
        moduleId: challenge.moduleId,
        targetConcept: challenge.targetConcept,
        errorPattern: challenge.errorPattern,
        queuedAt: now,
      });
    }
  } else if (isReinforcement) {
    // Student solved the reinforcement variant directly -> internalized
    nextQueue = nextQueue.filter((item) => item.challengeId !== challenge.id);
  }

  return {
    ...store,
    moduleProgress: {
      ...store.moduleProgress,
      [challenge.moduleId]: {
        masteryPoints: nextMasteryPoints,
        directHits: nextDirectHits,
        socraticHits: nextSocraticHits,
        completedChallengeIds: nextCompleted,
        badgeEarned,
        lastPracticedAt: now,
      },
    },
    sessionLogs: [newLog, ...store.sessionLogs].slice(0, 200),
    reinforcementQueue: nextQueue,
  };
}

export interface ModuleTeacherRow {
  moduleId: ModuleId;
  title: string;
  criteriaRef: string;
  directHits: number;
  socraticHits: number;
  totalAttempts: number;
  directRatePercent: number;
  pendingReinforcements: number;
  needsReinforcement: boolean;
  topFailedConcepts: string[];
}

export interface FailedConceptSummary {
  concept: string;
  moduleId: ModuleId;
  moduleTitle: string;
  errorPattern: string;
  failCount: number;
  reinforcedSuccessCount: number;
  pendingReinforcement: boolean;
}

export interface TeacherDashboardMetrics {
  totalDirectHits: number;
  totalSocraticHits: number;
  totalAttempts: number;
  overallDirectRate: number;
  pendingReinforcementCount: number;
  moduleRows: ModuleTeacherRow[];
  failedConcepts: FailedConceptSummary[];
}

export function computeTeacherMetrics(
  store: StudentProgressStore
): TeacherDashboardMetrics {
  const activeModules = MODULE_CATALOG.filter((m) => m.status === "active");

  let totalDirectHits = 0;
  let totalSocraticHits = 0;

  const conceptMap = new Map<string, FailedConceptSummary>();

  for (const log of store.sessionLogs) {
    const modTitle =
      MODULE_CATALOG.find((m) => m.id === log.moduleId)?.title ?? log.moduleId;
    const isFail =
      log.outcome === "socratic_guided" ||
      log.outcome === "reinforcement_socratic";
    const isReinforcedDirect = log.outcome === "reinforcement_direct";

    if (isFail || isReinforcedDirect) {
      const key = `${log.moduleId}:${log.targetConcept}`;
      const existing = conceptMap.get(key) ?? {
        concept: log.targetConcept,
        moduleId: log.moduleId,
        moduleTitle: modTitle,
        errorPattern: log.errorPattern,
        failCount: 0,
        reinforcedSuccessCount: 0,
        pendingReinforcement: store.reinforcementQueue.some(
          (r) => r.challengeId === log.challengeId
        ),
      };
      if (isFail) existing.failCount += 1;
      if (isReinforcedDirect) existing.reinforcedSuccessCount += 1;
      existing.pendingReinforcement = store.reinforcementQueue.some(
        (r) => r.challengeId === log.challengeId
      );
      conceptMap.set(key, existing);
    }
  }

  const failedConcepts = Array.from(conceptMap.values())
    .filter((c) => c.failCount > 0)
    .sort((a, b) => b.failCount - a.failCount);

  const moduleRows: ModuleTeacherRow[] = activeModules.map((mod) => {
    const prog = store.moduleProgress[mod.id];
    const directHits = prog?.directHits ?? 0;
    const socraticHits = prog?.socraticHits ?? 0;
    const totalAttempts = directHits + socraticHits;
    const directRatePercent =
      totalAttempts > 0 ? Math.round((directHits / totalAttempts) * 100) : 0;
    const pendingReinforcements = store.reinforcementQueue.filter(
      (r) => r.moduleId === mod.id
    ).length;

    totalDirectHits += directHits;
    totalSocraticHits += socraticHits;

    const topFailedConcepts = failedConcepts
      .filter((c) => c.moduleId === mod.id)
      .slice(0, 3)
      .map((c) => `${c.concept} (${c.failCount})`);

    return {
      moduleId: mod.id,
      title: mod.title,
      criteriaRef: mod.criteriaRef,
      directHits,
      socraticHits,
      totalAttempts,
      directRatePercent,
      pendingReinforcements,
      needsReinforcement:
        pendingReinforcements > 0 ||
        (totalAttempts > 0 && directRatePercent < 75),
      topFailedConcepts,
    };
  });

  const totalAttempts = totalDirectHits + totalSocraticHits;
  const overallDirectRate =
    totalAttempts > 0 ? Math.round((totalDirectHits / totalAttempts) * 100) : 0;

  return {
    totalDirectHits,
    totalSocraticHits,
    totalAttempts,
    overallDirectRate,
    pendingReinforcementCount: store.reinforcementQueue.length,
    moduleRows,
    failedConcepts,
  };
}
