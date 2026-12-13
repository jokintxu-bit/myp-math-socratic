"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Clock,
  Cloud,
  Compass,
  Lock,
  LogIn,
  Percent,
  RefreshCw,
  ShieldCheck,
  Sigma,
  TrendingUp,
} from "lucide-react";
import { useAppSession } from "@/components/AppProviders";
import { assetPath } from "@/lib/assets";
import { MODULE_CATALOG } from "@/lib/pedagogy-data";
import type { ModuleCatalogItem } from "@/types/pedagogy";

const ICON_MAP = {
  Calculator,
  Sigma,
  Percent,
  Compass,
  TrendingUp,
  BarChart3,
};

const ACTIVE_CARD_STYLES: Record<
  ModuleCatalogItem["accentColor"],
  {
    topBar: string;
    iconBox: string;
    pill: string;
    progressBar: string;
  }
> = {
  navy: {
    topBar: "bg-[#00008c]",
    iconBox: "bg-[#00008c] text-white",
    pill: "bg-[#00008c]/10 text-[#00008c]",
    progressBar: "bg-[#00008c]",
  },
  slate: {
    topBar: "bg-slate-800",
    iconBox: "bg-slate-800 text-white",
    pill: "bg-slate-100 text-slate-800",
    progressBar: "bg-slate-800",
  },
  indigo: {
    topBar: "bg-indigo-800",
    iconBox: "bg-indigo-800 text-white",
    pill: "bg-indigo-50 text-indigo-900",
    progressBar: "bg-indigo-700",
  },
  teal: {
    topBar: "bg-teal-800",
    iconBox: "bg-teal-800 text-white",
    pill: "bg-teal-50 text-teal-900",
    progressBar: "bg-teal-700",
  },
  amber: {
    topBar: "bg-amber-700",
    iconBox: "bg-amber-700 text-white",
    pill: "bg-amber-50 text-amber-900",
    progressBar: "bg-amber-600",
  },
  sky: {
    topBar: "bg-sky-800",
    iconBox: "bg-sky-800 text-white",
    pill: "bg-sky-50 text-sky-900",
    progressBar: "bg-sky-700",
  },
};

export function KnowledgeMap() {
  const {
    store,
    hydrated,
    firebaseConfigured,
    user,
    authError,
    signInWithGoogle,
    updateClassroom,
  } = useAppSession();

  const activeModules = MODULE_CATALOG.filter((m) => m.status === "active");
  const upcomingModules = MODULE_CATALOG.filter(
    (m) => m.status === "coming_soon"
  );
  const totalPoints = Object.values(store.moduleProgress).reduce(
    (sum, mod) => sum + mod.masteryPoints,
    0
  );
  const earnedBadgesCount = activeModules.filter(
    (m) => store.moduleProgress[m.id]?.badgeEarned
  ).length;
  const reinforcementCount = store.reinforcementQueue.length;

  return (
    <main className="flex flex-1 flex-col">
      {/* Band 1: Sober Academic Hero */}
      <section className="border-b border-slate-200 bg-white py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-start gap-8 lg:grid-cols-[1.3fr_0.9fr]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-[#00008c] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  IB MYP 1–3 · Ages 11–16
                </span>
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                  Criteria A &amp; C
                </span>
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                  ATL Thinking &amp; Self-Management
                </span>
              </div>

              <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Build mathematical precision through{" "}
                <span className="text-[#00008c]">Socratic inquiry</span>
              </h1>

              <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
                Select an active curriculum unit to practice core procedural
                fluency and audit worked solutions. When a misconception arises,
                structured Socratic questioning guides you to deduce the
                mathematical principle independently before testing transfer on a
                fresh variant.
              </p>

              {/* Academic KPI Pills */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00008c] text-white">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Mastery Points
                    </div>
                    <div className="font-math text-lg font-bold text-slate-900">
                      {hydrated ? totalPoints : 0} pts
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-white">
                    <Award className="h-4.5 w-4.5 text-amber-400" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Unit Mastery Badges
                    </div>
                    <div className="font-math text-lg font-bold text-slate-900">
                      {hydrated ? earnedBadgesCount : 0} / {activeModules.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cloud Auth / Group Selector */}
              {firebaseConfigured && !user && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00008c]/20 bg-[#00008c]/[0.03] px-4 py-3">
                  <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 sm:text-sm">
                    <Cloud className="h-4.5 w-4.5 shrink-0 text-[#00008c]" />
                    <span>
                      Sign in with your school Google account to save progress
                      and sync with your teacher&apos;s MYP dashboard.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#00008c] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00006e]"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in with Google</span>
                  </button>
                </div>
              )}

              {firebaseConfigured && user && (
                <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 text-xs font-medium text-slate-700">
                  <Cloud className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Signed in as{" "}
                    <strong className="font-semibold text-slate-900">
                      {store.studentProfile.displayName}
                    </strong>
                    . MYP Cohort:
                  </span>
                  <select
                    aria-label="Select MYP cohort"
                    value={store.studentProfile.classroom ?? "IB MYP 1–3"}
                    onChange={(e) => updateClassroom(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-[#00008c] focus:outline-none"
                  >
                    <option value="IB MYP 1–3">IB MYP 1–3</option>
                    <option value="MYP 1">MYP 1</option>
                    <option value="MYP 2">MYP 2</option>
                    <option value="MYP 3">MYP 3</option>
                  </select>
                </div>
              )}

              {authError && (
                <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
                  {authError}
                </div>
              )}

              {hydrated && reinforcementCount > 0 && (
                <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950 sm:text-sm">
                  <RefreshCw className="h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    You have{" "}
                    <strong>
                      {reinforcementCount}{" "}
                      {reinforcementCount === 1 ? "concept" : "concepts"}
                    </strong>{" "}
                    queued for adaptive reinforcement with fresh problem
                    variants.
                  </span>
                </div>
              )}
            </div>

            {/* Right Academic Framework Card (Replaces childish hero illustration) */}
            <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#00008c]">
                    Pedagogical Framework
                  </p>
                  <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                    IB MYP Mathematics · ASB Pilot
                  </h2>
                </div>
                <Image
                  src={assetPath("/images/asb-logo-color.png")}
                  alt="American School of Bilbao"
                  width={2365}
                  height={1106}
                  className="h-9 w-auto object-contain"
                />
              </div>

              <div className="divide-y divide-slate-200/80 px-5 py-2 text-xs">
                <div className="flex items-start gap-3 py-3.5">
                  <BookOpenCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00008c]" />
                  <div>
                    <p className="font-bold text-slate-900">
                      MYP Criteria A &amp; C Alignment
                    </p>
                    <p className="mt-0.5 leading-relaxed text-slate-600">
                      Combines procedural accuracy (<em>Criterion A: Knowing
                      and understanding</em>) with worked-solution error
                      auditing (<em>Criterion C: Communicating</em>).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3.5">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold text-slate-900">
                      ATL Thinking &amp; Self-Management
                    </p>
                    <p className="mt-0.5 leading-relaxed text-slate-600">
                      Socratic micro-steps cultivate critical thinking and
                      metacognitive reflection, followed by isomorphic transfer
                      checks.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="font-bold text-slate-900">
                      100% Deterministic · Zero Generative AI in Classroom
                    </p>
                    <p className="mt-0.5 leading-relaxed text-slate-600">
                      Every hint and decision tree is teacher-verified and
                      deterministic, guaranteeing mathematical accuracy and full
                      student data safety.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Band 2: Active Pilot Modules */}
      <section className="bg-slate-50 py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#00008c]">
                Active Pilot Curriculum
              </span>
              <h2 className="font-display mt-1 text-2xl font-bold text-slate-900">
                Active Training Units
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                10 core challenges + 10 isomorphic reinforcement variants per
                unit, combining choice-gap and worked-solution error audits.
              </p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {activeModules.map((mod) => {
              const Icon = ICON_MAP[mod.icon];
              const styles = ACTIVE_CARD_STYLES[mod.accentColor];
              const prog = store.moduleProgress[mod.id];
              const completedCount = hydrated
                ? prog?.completedChallengeIds.length ?? 0
                : 0;
              const percent = Math.round(
                (completedCount / mod.totalChallenges) * 100
              );
              const moduleReinforcements = hydrated
                ? store.reinforcementQueue.filter((r) => r.moduleId === mod.id)
                    .length
                : 0;

              return (
                <article
                  key={mod.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:border-[#00008c]/40 hover:shadow-md"
                >
                  <div>
                    <div className={`h-1.5 w-full ${styles.topBar}`} />
                    <div className="p-6 sm:p-7">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${styles.iconBox}`}
                          >
                            <Icon className="h-6 w-6" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${styles.pill}`}
                              >
                                Module {mod.order} · {mod.mypLevel}
                              </span>
                              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                {mod.criteriaRef.split(" · ")[0]}
                              </span>
                            </div>
                            <h3 className="font-display mt-1.5 text-xl font-bold text-slate-900">
                              {mod.title}
                            </h3>
                          </div>
                        </div>

                        {hydrated && prog?.badgeEarned && (
                          <div
                            className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                            title={`Badge earned: ${mod.badgeName}`}
                          >
                            <Award className="h-3.5 w-3.5 text-amber-600" />
                            <span className="hidden sm:inline">Mastered</span>
                          </div>
                        )}
                      </div>

                      <p className="mt-4 text-sm font-semibold text-slate-800">
                        {mod.subtitle}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {mod.description}
                      </p>

                      <div className="mt-3 text-xs font-medium text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {mod.criteriaRef}
                        </span>{" "}
                        · {mod.atlFocus}
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>
                            Challenges completed: {completedCount} of{" "}
                            {mod.totalChallenges}
                          </span>
                          <span className="font-math text-[#00008c]">
                            {hydrated ? prog?.masteryPoints ?? 0 : 0} pts
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${styles.progressBar}`}
                            style={{ width: `${Math.min(100, percent)}%` }}
                          />
                        </div>
                      </div>

                      {moduleReinforcements > 0 && (
                        <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950">
                          <RefreshCw className="h-3.5 w-3.5 text-amber-700" />
                          <span>
                            {moduleReinforcements}{" "}
                            {moduleReinforcements === 1
                              ? "concept pending reinforcement"
                              : "concepts pending reinforcement"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:px-7">
                    <Link
                      href={`/practice/${mod.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00008c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00006e]"
                    >
                      <span>
                        {completedCount > 0
                          ? "Continue Practice Session"
                          : "Start Practice Session"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Coming Soon Modules */}
      <section className="flex-1 border-t border-slate-200 bg-white py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Curriculum Roadmap
            </span>
            <h2 className="font-display mt-1 text-2xl font-bold text-slate-900">
              Upcoming Units · Coming Soon
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Scheduled for Phase 2 of the IB MYP 1–3 Mathematics Socratic
              curriculum at American School of Bilbao.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingModules.map((mod) => {
              const Icon = ICON_MAP[mod.icon];
              return (
                <article
                  key={mod.id}
                  className="flex flex-col justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        <Clock className="h-3 w-3" />
                        Coming Soon
                      </span>
                    </div>

                    <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[#00008c]">
                      {mod.mypLevel} · {mod.criteriaRef.split(" · ")[0]}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {mod.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {mod.subtitle}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-slate-200/80 pt-3 text-[11px] font-semibold text-slate-500">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{mod.badgeName}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
