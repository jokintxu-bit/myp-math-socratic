import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase-client";
import { MODULE_CATALOG } from "@/lib/pedagogy-data";
import {
  computeTeacherMetrics,
  createInitialModuleProgress,
  createInitialStore,
  type FailedConceptSummary,
  type ModuleTeacherRow,
} from "@/lib/socratic-engine";
import type { StudentProfile, StudentProgressStore } from "@/types/pedagogy";

const STUDENTS_COLLECTION = "students_myp_math";

/**
 * Firestore rejects `undefined` values inside nested objects/arrays.
 * Strip undefined properties recursively before saving.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    }
    return result as T;
  }
  return value;
}

export function normalizeStoreForStudent(
  raw: Partial<StudentProgressStore> | null | undefined,
  profile: StudentProfile
): StudentProgressStore {
  const defaults = createInitialStore();
  return {
    schemaVersion: raw?.schemaVersion ?? defaults.schemaVersion,
    studentProfile: {
      id: profile.id,
      displayName:
        raw?.studentProfile?.displayName || profile.displayName || "MYP Student",
      email: profile.email ?? raw?.studentProfile?.email,
      classroom: raw?.studentProfile?.classroom ?? profile.classroom,
      grade: "IB MYP 1–3",
    },
    moduleProgress: {
      ...createInitialModuleProgress(),
      ...(raw?.moduleProgress ?? {}),
    },
    sessionLogs: Array.isArray(raw?.sessionLogs) ? raw.sessionLogs : [],
    reinforcementQueue: Array.isArray(raw?.reinforcementQueue)
      ? raw.reinforcementQueue
      : [],
    updatedAt: raw?.updatedAt,
  };
}

export async function loadOrCreateStudentProgress(
  profile: StudentProfile,
  localFallbackStore?: StudentProgressStore
): Promise<StudentProgressStore> {
  const services = getFirebaseServices();
  if (!services) {
    return normalizeStoreForStudent(localFallbackStore, profile);
  }

  const ref = doc(services.db, STUDENTS_COLLECTION, profile.id);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    return normalizeStoreForStudent(
      snap.data() as Partial<StudentProgressStore>,
      profile
    );
  }

  // First cloud login: seed from local progress if this browser already practiced
  const initialStore = normalizeStoreForStudent(
    localFallbackStore && localFallbackStore.sessionLogs.length > 0
      ? localFallbackStore
      : undefined,
    profile
  );
  initialStore.updatedAt = new Date().toISOString();
  await setDoc(ref, stripUndefined(initialStore));
  return initialStore;
}

export async function saveStudentProgressToFirestore(
  uid: string,
  store: StudentProgressStore
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  const ref = doc(services.db, STUDENTS_COLLECTION, uid);
  const payload = stripUndefined({
    ...store,
    studentProfile: {
      ...store.studentProfile,
      id: uid,
    },
    updatedAt: new Date().toISOString(),
  });
  await setDoc(ref, payload, { merge: true });
}

export function subscribeAllStudentsProgress(
  onUpdate: (students: StudentProgressStore[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const services = getFirebaseServices();
  if (!services) {
    return () => {};
  }

  const colRef = collection(services.db, STUDENTS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data() as Partial<StudentProgressStore>;
        return normalizeStoreForStudent(data, {
          id: d.id,
          displayName: data.studentProfile?.displayName ?? "MYP Student",
          email: data.studentProfile?.email,
          classroom: data.studentProfile?.classroom,
          grade: "IB MYP 1–3",
        });
      });
      list.sort((a, b) =>
        a.studentProfile.displayName.localeCompare(
          b.studentProfile.displayName,
          "en"
        )
      );
      onUpdate(list);
    },
    (err) => onError(err)
  );
}

export interface StudentSummaryRow {
  uid: string;
  displayName: string;
  email: string;
  classroom: string;
  totalPoints: number;
  badgesEarned: number;
  directHits: number;
  socraticHits: number;
  totalAttempts: number;
  directRatePercent: number;
  pendingReinforcements: number;
  lastActivityAt: string | null;
  store: StudentProgressStore;
}

export interface ClassFailedConceptSummary extends FailedConceptSummary {
  studentsAffectedCount: number;
}

export interface ClassTeacherMetrics {
  studentCount: number;
  totalDirectHits: number;
  totalSocraticHits: number;
  totalAttempts: number;
  overallDirectRate: number;
  pendingReinforcementCount: number;
  studentRows: StudentSummaryRow[];
  moduleRows: ModuleTeacherRow[];
  failedConcepts: ClassFailedConceptSummary[];
}

export function computeClassTeacherMetrics(
  students: StudentProgressStore[]
): ClassTeacherMetrics {
  const activeModules = MODULE_CATALOG.filter((m) => m.status === "active");

  const studentRows: StudentSummaryRow[] = students.map((st) => {
    const m = computeTeacherMetrics(st);
    const totalPoints = Object.values(st.moduleProgress).reduce(
      (sum, mod) => sum + mod.masteryPoints,
      0
    );
    const badgesEarned = activeModules.filter(
      (mod) => st.moduleProgress[mod.id]?.badgeEarned
    ).length;

    const latestDates = Object.values(st.moduleProgress)
      .map((mod) => mod.lastPracticedAt)
      .filter((d): d is string => Boolean(d))
      .sort()
      .reverse();

    return {
      uid: st.studentProfile.id,
      displayName: st.studentProfile.displayName,
      email: st.studentProfile.email ?? "—",
      classroom: st.studentProfile.classroom ?? "IB MYP 1–3",
      totalPoints,
      badgesEarned,
      directHits: m.totalDirectHits,
      socraticHits: m.totalSocraticHits,
      totalAttempts: m.totalAttempts,
      directRatePercent: m.overallDirectRate,
      pendingReinforcements: m.pendingReinforcementCount,
      lastActivityAt: latestDates[0] ?? st.updatedAt ?? null,
      store: st,
    };
  });

  let totalDirectHits = 0;
  let totalSocraticHits = 0;
  let pendingReinforcementCount = 0;

  const conceptMap = new Map<
    string,
    ClassFailedConceptSummary & { studentIds: Set<string> }
  >();

  for (const st of students) {
    const individual = computeTeacherMetrics(st);
    for (const fc of individual.failedConcepts) {
      const key = `${fc.moduleId}:${fc.concept}`;
      const existing = conceptMap.get(key) ?? {
        ...fc,
        failCount: 0,
        reinforcedSuccessCount: 0,
        pendingReinforcement: false,
        studentsAffectedCount: 0,
        studentIds: new Set<string>(),
      };
      existing.failCount += fc.failCount;
      existing.reinforcedSuccessCount += fc.reinforcedSuccessCount;
      existing.pendingReinforcement =
        existing.pendingReinforcement || fc.pendingReinforcement;
      existing.studentIds.add(st.studentProfile.id);
      existing.studentsAffectedCount = existing.studentIds.size;
      conceptMap.set(key, existing);
    }
  }

  const failedConcepts: ClassFailedConceptSummary[] = Array.from(
    conceptMap.values()
  )
    .map(({ studentIds: _omit, ...rest }) => {
      void _omit;
      return rest;
    })
    .sort((a, b) => b.failCount - a.failCount);

  const moduleRows: ModuleTeacherRow[] = activeModules.map((mod) => {
    let modDirect = 0;
    let modSocratic = 0;
    let modPending = 0;

    for (const st of students) {
      const prog = st.moduleProgress[mod.id];
      modDirect += prog?.directHits ?? 0;
      modSocratic += prog?.socraticHits ?? 0;
      modPending += st.reinforcementQueue.filter(
        (r) => r.moduleId === mod.id
      ).length;
    }

    const modAttempts = modDirect + modSocratic;
    const modRate =
      modAttempts > 0 ? Math.round((modDirect / modAttempts) * 100) : 0;

    totalDirectHits += modDirect;
    totalSocraticHits += modSocratic;
    pendingReinforcementCount += modPending;

    const topFailedConcepts = failedConcepts
      .filter((c) => c.moduleId === mod.id)
      .slice(0, 3)
      .map((c) => `${c.concept} (${c.failCount})`);

    return {
      moduleId: mod.id,
      title: mod.title,
      criteriaRef: mod.criteriaRef,
      directHits: modDirect,
      socraticHits: modSocratic,
      totalAttempts: modAttempts,
      directRatePercent: modRate,
      pendingReinforcements: modPending,
      needsReinforcement:
        modPending > 0 || (modAttempts > 0 && modRate < 75),
      topFailedConcepts,
    };
  });

  const totalAttempts = totalDirectHits + totalSocraticHits;
  const overallDirectRate =
    totalAttempts > 0 ? Math.round((totalDirectHits / totalAttempts) * 100) : 0;

  return {
    studentCount: students.length,
    totalDirectHits,
    totalSocraticHits,
    totalAttempts,
    overallDirectRate,
    pendingReinforcementCount,
    studentRows,
    moduleRows,
    failedConcepts,
  };
}

export function buildClassCsvContent(metrics: ClassTeacherMetrics): string {
  const escape = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headers = [
    "Student",
    "Email",
    "MYP Group",
    "Mastery Points",
    "Badges",
    "Direct Solutions",
    "With Socratic Guidance",
    "Direct Accuracy (%)",
    "Pending Reinforcements",
    "Last Activity",
  ];

  const rows = metrics.studentRows.map((r) => [
    escape(r.displayName),
    escape(r.email),
    escape(r.classroom),
    r.totalPoints,
    r.badgesEarned,
    r.directHits,
    r.socraticHits,
    r.directRatePercent,
    r.pendingReinforcements,
    escape(
      r.lastActivityAt
        ? new Date(r.lastActivityAt).toLocaleString("en-GB")
        : "No activity"
    ),
  ]);

  // UTF-8 BOM for clean Excel compatibility
  return `\uFEFF${[headers.join(","), ...rows.map((r) => r.join(","))].join("\n")}`;
}
