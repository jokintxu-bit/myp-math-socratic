"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  Lightbulb,
  Lock,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useAppSession } from "@/components/AppProviders";
import { assetPath } from "@/lib/assets";
import {
  buildClassCsvContent,
  computeClassTeacherMetrics,
  subscribeAllStudentsProgress,
} from "@/lib/firestore-repository";
import { computeTeacherMetrics } from "@/lib/socratic-engine";
import type { StudentProgressStore } from "@/types/pedagogy";

export function TeacherDashboard() {
  const {
    store,
    hydrated,
    firebaseConfigured,
    authLoading,
    user,
    isTeacher,
    authError,
    signInWithGoogle,
    signOutUser,
    resetProgress,
  } = useAppSession();

  const [confirmReset, setConfirmReset] = useState(false);
  const [cloudStudents, setCloudStudents] = useState<StudentProgressStore[]>(
    []
  );
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!firebaseConfigured || !isTeacher) {
      return;
    }

    const unsubscribe = subscribeAllStudentsProgress(
      (students) => {
        setCloudStudents(students);
        setCloudError(null);
      },
      () => {
        setCloudError(
          "Could not load class records from Firestore (students_myp_math). Verify your security rules and authorized teacher email."
        );
      }
    );

    return () => unsubscribe();
  }, [firebaseConfigured, isTeacher]);

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetProgress();
    setConfirmReset(false);
  };

  // Cloud Gate 1: Waiting for auth check
  if (firebaseConfigured && authLoading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 text-center shadow-xs">
          <p className="text-sm font-semibold text-slate-700">
            Verifying faculty session...
          </p>
        </div>
      </main>
    );
  }

  // Cloud Gate 2: Not signed in
  if (firebaseConfigured && !user) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#00008c]/10 text-[#00008c]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-slate-900">
            Teacher Dashboard · Restricted Access
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Sign in with your authorized faculty Google account to view
            real-time IB MYP 1–3 class analytics and export student progress.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
              {authError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#00008c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00006e]"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in with Google (Faculty)</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Curriculum Map</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Cloud Gate 3: Signed in as student (not teacher)
  if (firebaseConfigured && user && !isTeacher) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-slate-900">
            Faculty-Only Dashboard
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            You are signed in as <strong>{user.email}</strong>. To protect
            student privacy, cohort analytics are accessible only to authorized
            MYP mathematics teachers.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00008c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00006e]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Continue Practicing</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>Switch Account</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isCloudTeacherMode = firebaseConfigured && isTeacher;
  const classMetrics = computeClassTeacherMetrics(cloudStudents);
  const selectedStudent =
    selectedStudentId !== "all"
      ? cloudStudents.find((s) => s.studentProfile.id === selectedStudentId)
      : undefined;

  const activeMetrics = isCloudTeacherMode
    ? selectedStudent
      ? computeTeacherMetrics(selectedStudent)
      : classMetrics
    : computeTeacherMetrics(store);

  const filteredStudentRows = classMetrics.studentRows.filter((row) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      row.displayName.toLowerCase().includes(q) ||
      row.email.toLowerCase().includes(q) ||
      row.classroom.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    const csvSource = isCloudTeacherMode
      ? classMetrics
      : computeClassTeacherMetrics([store]);
    const csv = buildClassCsvContent(csvSource);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `myp-math-socratic-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="flex-1 bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-start gap-4">
            <div className="hidden shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs sm:block">
              <Image
                src={assetPath("/images/asb-logo-color.png")}
                alt="American School of Bilbao"
                width={2365}
                height={1106}
                className="h-11 w-auto object-contain"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#00008c] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  Teacher Dashboard · IB MYP 1–3
                </span>
                {isCloudTeacherMode ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    <Cloud className="h-3.5 w-3.5" />
                    Real-time Class Sync (Firestore EU · students_myp_math)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#00008c]" />
                    Local Mode · 100% Deterministic
                  </span>
                )}
              </div>
              <h1 className="font-display mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                {isCloudTeacherMode
                  ? selectedStudent
                    ? `Student Profile: ${selectedStudent.studentProfile.displayName}`
                    : "MYP Mathematics Formative Analytics"
                  : "Local Session Formative Analytics"}
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">
                Authorship: Jokin Bitorika (American School of Bilbao) ·{" "}
                {isCloudTeacherMode
                  ? `Signed in as ${user?.email}`
                  : "Configure Firebase (FIREBASE_SETUP.md) to monitor all MYP students in real time."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Curriculum Map</span>
            </Link>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#00008c] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#00006e]"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>

            {!isCloudTeacherMode && (
              <button
                type="button"
                onClick={handleReset}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                  confirmReset
                    ? "border-amber-400 bg-amber-100 text-amber-950 hover:bg-amber-200"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Trash2 className="h-4 w-4" />
                <span>
                  {confirmReset ? "Confirm Reset" : "Reset Local Data"}
                </span>
              </button>
            )}
          </div>
        </div>

        {cloudError && (
          <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-950">
            {cloudError}
          </div>
        )}

        {/* KPI Cards */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Direct Solutions</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="font-math mt-2 text-3xl font-bold text-slate-900">
              {hydrated ? activeMetrics.totalDirectHits : 0}
            </div>
            <p className="mt-1 text-xs font-medium text-emerald-700">
              {hydrated ? activeMetrics.overallDirectRate : 0}% solved without
              Socratic scaffolding
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>With Socratic Guide</span>
              <Lightbulb className="h-4 w-4 text-amber-600" />
            </div>
            <div className="font-math mt-2 text-3xl font-bold text-slate-900">
              {hydrated ? activeMetrics.totalSocraticHits : 0}
            </div>
            <p className="mt-1 text-xs font-medium text-amber-800">
              Resolved via guided ATL reasoning
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Reinforcement Queue</span>
              <RefreshCw className="h-4 w-4 text-[#00008c]" />
            </div>
            <div className="font-math mt-2 text-3xl font-bold text-slate-900">
              {hydrated ? activeMetrics.pendingReinforcementCount : 0}
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Concepts awaiting transfer verification
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>
                {isCloudTeacherMode ? "Connected Students" : "Storage Engine"}
              </span>
              {isCloudTeacherMode ? (
                <Users className="h-4 w-4 text-[#00008c]" />
              ) : (
                <Database className="h-4 w-4 text-[#00008c]" />
              )}
            </div>
            <div className="font-math mt-2 text-2xl font-bold text-slate-900">
              {isCloudTeacherMode
                ? `${classMetrics.studentCount} students`
                : `localStorage v${store.schemaVersion}`}
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {isCloudTeacherMode
                ? `${classMetrics.totalAttempts} logged attempts`
                : `${hydrated ? store.sessionLogs.length : 0} local attempt logs`}
            </p>
          </div>
        </section>

        {/* Cloud Student Roster Table */}
        {isCloudTeacherMode && (
          <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Student Roster (IB MYP 1–3)
                </h2>
                <p className="text-xs text-slate-500">
                  Click any student row to filter the unit mastery and
                  misconception tables below.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {selectedStudentId !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedStudentId("all")}
                    className="cursor-pointer rounded-lg bg-[#00008c]/10 px-3 py-1.5 text-xs font-semibold text-[#00008c] hover:bg-[#00008c]/20"
                  >
                    Show All Students
                  </button>
                )}
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by student or MYP cohort..."
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#00008c] focus:outline-none"
                />
              </div>
            </div>

            {filteredStudentRows.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm font-medium text-slate-500">
                No students recorded in <code>students_myp_math</code> yet. As
                soon as a student signs in with Google and completes a
                challenge, they will appear here automatically.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3.5">Student</th>
                      <th className="px-4 py-3.5">MYP Cohort</th>
                      <th className="px-4 py-3.5 text-center">Points</th>
                      <th className="px-4 py-3.5 text-center">Badges</th>
                      <th className="px-4 py-3.5 text-center">Direct</th>
                      <th className="px-4 py-3.5 text-center">Socratic</th>
                      <th className="px-4 py-3.5 text-center">
                        Direct Accuracy
                      </th>
                      <th className="px-6 py-3.5 text-center">In Queue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudentRows.map((row) => {
                      const isSelected = selectedStudentId === row.uid;
                      return (
                        <tr
                          key={row.uid}
                          onClick={() =>
                            setSelectedStudentId(isSelected ? "all" : row.uid)
                          }
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-[#00008c]/[0.05]"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="px-6 py-3.5">
                            <div className="font-semibold text-slate-900">
                              {row.displayName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.email}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-slate-600">
                            {row.classroom}
                          </td>
                          <td className="font-math px-4 py-3.5 text-center font-bold text-[#00008c]">
                            {row.totalPoints}
                          </td>
                          <td className="font-math px-4 py-3.5 text-center font-bold text-emerald-700">
                            {row.badgesEarned}
                          </td>
                          <td className="font-math px-4 py-3.5 text-center font-semibold text-emerald-700">
                            {row.directHits}
                          </td>
                          <td className="font-math px-4 py-3.5 text-center font-semibold text-amber-700">
                            {row.socraticHits}
                          </td>
                          <td className="font-math px-4 py-3.5 text-center font-bold text-slate-800">
                            {row.totalAttempts > 0
                              ? `${row.directRatePercent}%`
                              : "—"}
                          </td>
                          <td className="px-6 py-3.5 text-center">
                            {row.pendingReinforcements > 0 ? (
                              <span className="font-math inline-flex rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                                {row.pendingReinforcements}
                              </span>
                            ) : (
                              <span className="font-math text-xs text-slate-400">
                                0
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Table 1: Summary by MYP Curriculum Unit */}
        <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Summary by Curriculum Unit (IB MYP Criteria A &amp; C)
            </h2>
            <p className="text-xs text-slate-500">
              Comparison of direct mastery versus Socratic-guided resolutions
              and formative reinforcement flags.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Curriculum Unit</th>
                  <th className="px-4 py-3.5 text-center">Direct</th>
                  <th className="px-4 py-3.5 text-center">Socratic</th>
                  <th className="px-4 py-3.5 text-center">Direct Accuracy</th>
                  <th className="px-4 py-3.5">Formative Status</th>
                  <th className="px-6 py-3.5">Most Missed Concepts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeMetrics.moduleRows.map((row) => (
                  <tr key={row.moduleId} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">
                        {row.title}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500">
                        {row.criteriaRef}
                      </div>
                    </td>
                    <td className="font-math px-4 py-4 text-center font-semibold text-emerald-700">
                      {hydrated ? row.directHits : 0}
                    </td>
                    <td className="font-math px-4 py-4 text-center font-semibold text-amber-700">
                      {hydrated ? row.socraticHits : 0}
                    </td>
                    <td className="font-math px-4 py-4 text-center font-bold text-slate-800">
                      {hydrated && row.totalAttempts > 0
                        ? `${row.directRatePercent}%`
                        : "—"}
                    </td>
                    <td className="px-4 py-4">
                      {!hydrated || row.totalAttempts === 0 ? (
                        <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                          No activity yet
                        </span>
                      ) : row.needsReinforcement ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950">
                          <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                          Needs reinforcement ({row.pendingReinforcements})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Consolidated
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-600">
                      {hydrated && row.topFailedConcepts.length > 0
                        ? row.topFailedConcepts.join(", ")
                        : "None recorded yet"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Table 2: Most Missed Concepts & Adaptive Reinforcement */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Diagnostic Misconceptions &amp; Adaptive Reinforcement
            </h2>
            <p className="text-xs text-slate-500">
              Mathematical concepts that triggered Socratic scaffolding and
              whether students subsequently mastered their isomorphic transfer
              variant.
            </p>
          </div>

          {!hydrated || activeMetrics.failedConcepts.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-500">
                No misconceptions logged yet. When students activate the Socratic
                Reasoning Guide, the targeted concept and error pattern will
                appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3.5">Mathematical Concept</th>
                    <th className="px-4 py-3.5">Unit</th>
                    <th className="px-4 py-3.5">Misconception Pattern</th>
                    <th className="px-4 py-3.5 text-center">
                      Socratic Triggers
                    </th>
                    <th className="px-4 py-3.5 text-center">
                      Transfer Verified
                    </th>
                    <th className="px-6 py-3.5">Adaptive Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeMetrics.failedConcepts.map((item) => (
                    <tr
                      key={`${item.moduleId}-${item.concept}`}
                      className="hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        {item.concept}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                        {item.moduleTitle}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {item.errorPattern}
                      </td>
                      <td className="font-math px-4 py-3.5 text-center font-bold text-amber-800">
                        {item.failCount}
                      </td>
                      <td className="font-math px-4 py-3.5 text-center font-bold text-emerald-700">
                        {item.reinforcedSuccessCount}
                      </td>
                      <td className="px-6 py-3.5">
                        {item.pendingReinforcement ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950">
                            <RefreshCw className="h-3 w-3 text-amber-700" />
                            In reinforcement queue
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3 text-emerald-700" />
                            Principle internalized
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
