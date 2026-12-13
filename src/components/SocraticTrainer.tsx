"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  SearchCheck,
} from "lucide-react";
import { useStudentProgress } from "@/hooks/useStudentProgress";
import { getModuleCatalogItem } from "@/lib/pedagogy-data";
import {
  applyAttemptResult,
  buildInitialSessionQueue,
  POINTS_DIRECT,
  POINTS_REINFORCEMENT_DIRECT,
  POINTS_REINFORCEMENT_SOCRATIC,
  POINTS_SOCRATIC,
  scheduleReinforcementInQueue,
} from "@/lib/socratic-engine";
import type {
  ActiveSessionTask,
  ChallengePrompt,
  ModuleCatalogItem,
  ModuleId,
  SocraticOption,
  StudentProgressStore,
} from "@/types/pedagogy";

type TrainerPhase =
  | "active"
  | "direct_success"
  | "socratic_dialogue"
  | "socratic_resolved"
  | "completed";

interface CompletedSocraticTrailItem {
  stepId: string;
  question: string;
  chosenAnswer: string;
}

interface SessionStats {
  directHits: number;
  socraticSolved: number;
  reinforcementsMastered: number;
  pointsEarned: number;
}

function renderResolvedPrompt(prompt: ChallengePrompt) {
  if (prompt.type === "choice-gap") {
    return (
      <p className="text-lg font-medium leading-relaxed text-slate-800 sm:text-xl">
        {prompt.sentenceBefore}{" "}
        <span className="font-math inline-block rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-0.5 font-bold text-emerald-900">
          {prompt.correctOption}
        </span>{" "}
        {prompt.sentenceAfter}
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {prompt.tokens.map((tok, idx) => {
        if (tok.readOnly) {
          return (
            <div
              key={`${tok.text}-${idx}`}
              className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3"
            >
              {tok.stepLabel && (
                <span className="mr-2.5 inline-block rounded bg-slate-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  {tok.stepLabel}
                </span>
              )}
              <span className="font-math text-base font-semibold text-slate-900 sm:text-lg">
                {tok.text}
              </span>
            </div>
          );
        }

        if (tok.isErrorTarget) {
          return (
            <div
              key={`${tok.text}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                {tok.stepLabel && (
                  <span className="rounded bg-emerald-700 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    {tok.stepLabel} · Corrected
                  </span>
                )}
                <span className="font-math text-sm text-slate-500 line-through">
                  {tok.text}
                </span>
                <span className="font-math text-base font-bold text-emerald-950 sm:text-lg">
                  → {tok.correction ?? prompt.correctStep}
                </span>
              </div>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            </div>
          );
        }

        return (
          <div
            key={`${tok.text}-${idx}`}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-slate-600"
          >
            {tok.stepLabel && (
              <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                {tok.stepLabel}
              </span>
            )}
            <span className="font-math text-sm sm:text-base">{tok.text}</span>
          </div>
        );
      })}
    </div>
  );
}

export function SocraticTrainer({ moduleId }: { moduleId: ModuleId }) {
  const catalogItem = getModuleCatalogItem(moduleId);
  const { store, hydrated, updateStore } = useStudentProgress();

  if (!catalogItem || catalogItem.status !== "active") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-slate-50 px-4 py-12 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Unit Not Yet Available
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This MYP Mathematics unit is scheduled for Phase 2 of the pilot
            curriculum.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#00008c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00006e]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Curriculum Map
          </Link>
        </div>
      </main>
    );
  }

  if (!hydrated) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 text-center shadow-xs">
          <p className="text-sm font-semibold text-slate-700">
            Loading {catalogItem.title} session...
          </p>
        </div>
      </main>
    );
  }

  return (
    <ActiveTrainerSession
      key={moduleId}
      moduleId={moduleId}
      catalogItem={catalogItem}
      store={store}
      updateStore={updateStore}
    />
  );
}

function ActiveTrainerSession({
  moduleId,
  catalogItem,
  store,
  updateStore,
}: {
  moduleId: ModuleId;
  catalogItem: ModuleCatalogItem;
  store: StudentProgressStore;
  updateStore: (
    updater: (prev: StudentProgressStore) => StudentProgressStore
  ) => void;
}) {
  const [queue, setQueue] = useState<ActiveSessionTask[]>(() =>
    buildInitialSessionQueue(moduleId, store)
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<TrainerPhase>("active");

  const [wrongSelection, setWrongSelection] = useState<string | null>(null);
  const [clickedStepIndex, setClickedStepIndex] = useState<number | null>(null);

  const [socraticStepIndex, setSocraticStepIndex] = useState(0);
  const [socraticTrail, setSocraticTrail] = useState<
    CompletedSocraticTrailItem[]
  >([]);
  const [stepHint, setStepHint] = useState<string | null>(null);
  const [lastPointsEarned, setLastPointsEarned] = useState(0);

  const [sessionStats, setSessionStats] = useState<SessionStats>({
    directHits: 0,
    socraticSolved: 0,
    reinforcementsMastered: 0,
    pointsEarned: 0,
  });

  const startNewRound = () => {
    const freshQueue = buildInitialSessionQueue(moduleId, store);
    setQueue(freshQueue);
    setCurrentIndex(0);
    setPhase("active");
    setWrongSelection(null);
    setClickedStepIndex(null);
    setSocraticStepIndex(0);
    setSocraticTrail([]);
    setStepHint(null);
    setSessionStats({
      directHits: 0,
      socraticSolved: 0,
      reinforcementsMastered: 0,
      pointsEarned: 0,
    });
  };

  if (phase === "completed" || currentIndex >= queue.length) {
    const modProgress = store.moduleProgress[moduleId];
    const completedTotal = modProgress?.completedChallengeIds.length ?? 0;

    return (
      <main className="flex-1 bg-slate-50 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="animate-gentle-pop rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#00008c]/10 text-[#00008c]">
                <Award className="h-9 w-9" />
              </div>
              <span className="mt-4 rounded-md bg-[#00008c] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Session Complete · {catalogItem.mypLevel}
              </span>
              <h1 className="font-display mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
                {catalogItem.title}
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
                Each Socratic sequence strengthened your conceptual
                understanding and self-management reflection rather than relying
                on rote memorisation.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                <div className="font-math text-2xl font-bold text-emerald-800">
                  {sessionStats.directHits}
                </div>
                <div className="mt-1 text-xs font-semibold text-emerald-900">
                  Direct Solutions
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center">
                <div className="font-math text-2xl font-bold text-amber-800">
                  {sessionStats.socraticSolved}
                </div>
                <div className="mt-1 text-xs font-semibold text-amber-950">
                  With Socratic Guide
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="font-math text-2xl font-bold text-slate-900">
                  {sessionStats.reinforcementsMastered}
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-700">
                  Reinforcements Passed
                </div>
              </div>
              <div className="rounded-xl border border-[#00008c]/20 bg-[#00008c]/[0.04] p-4 text-center">
                <div className="font-math text-2xl font-bold text-[#00008c]">
                  +{sessionStats.pointsEarned}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#00008c]">
                  Mastery Points
                </div>
              </div>
            </div>

            {modProgress?.badgeEarned && (
              <div className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-emerald-950">
                <Award className="h-6 w-6 shrink-0 text-amber-600" />
                <div className="text-sm font-medium">
                  Unit Mastery Badge Unlocked:{" "}
                  <strong className="font-bold">{catalogItem.badgeName}</strong>{" "}
                  ({completedTotal}/{catalogItem.totalChallenges} challenges)
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00008c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00006e]"
              >
                <Compass className="h-4 w-4" />
                <span>Return to Curriculum Map</span>
              </Link>
              <button
                type="button"
                onClick={startNewRound}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Practice Another Round</span>
              </button>
              <Link
                href="/teacher"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                <GraduationCap className="h-4 w-4" />
                <span>Teacher Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const currentTask = queue[currentIndex];
  const { challenge, isReinforcement } = currentTask;
  const activePrompt = isReinforcement
    ? challenge.reinforcementPrompt
    : challenge.prompt;
  const progressPercent = Math.round(((currentIndex + 1) / queue.length) * 100);
  const currentSocraticStep = challenge.socraticTree[socraticStepIndex];

  const handleDirectSuccess = () => {
    const earned = isReinforcement
      ? POINTS_REINFORCEMENT_DIRECT
      : POINTS_DIRECT;
    updateStore((prev) =>
      applyAttemptResult(prev, {
        challenge,
        isReinforcement,
        neededSocraticHelp: false,
        socraticStepsUsed: 0,
      })
    );
    setLastPointsEarned(earned);
    setSessionStats((prev) => ({
      directHits: prev.directHits + 1,
      socraticSolved: prev.socraticSolved,
      reinforcementsMastered:
        prev.reinforcementsMastered + (isReinforcement ? 1 : 0),
      pointsEarned: prev.pointsEarned + earned,
    }));
    setPhase("direct_success");
  };

  const triggerSocraticTutor = (
    wrongText: string,
    stepIdx: number | null = null
  ) => {
    setWrongSelection(wrongText);
    setClickedStepIndex(stepIdx);
    setSocraticStepIndex(0);
    setSocraticTrail([]);
    setStepHint(null);
    setPhase("socratic_dialogue");
  };

  const handleChoiceGapClick = (option: string) => {
    if (phase !== "active" || activePrompt.type !== "choice-gap") return;
    if (option === activePrompt.correctOption) {
      handleDirectSuccess();
    } else {
      triggerSocraticTutor(option);
    }
  };

  const handleSolutionTokenClick = (idx: number) => {
    if (phase !== "active" || activePrompt.type !== "click-error") return;
    const token = activePrompt.tokens[idx];
    if (token.readOnly) return;
    if (token.isErrorTarget) {
      handleDirectSuccess();
    } else {
      const label = token.stepLabel
        ? `${token.stepLabel} (${token.text})`
        : token.text;
      triggerSocraticTutor(label, idx);
    }
  };

  const handleSocraticOptionClick = (option: SocraticOption) => {
    if (!currentSocraticStep) return;
    if (!option.isCorrect) {
      setStepHint(
        option.gentleHint ||
          "Re-read the prompt carefully and test your reasoning on the previous line."
      );
      return;
    }

    setStepHint(null);
    const nextTrail = [
      ...socraticTrail,
      {
        stepId: currentSocraticStep.id,
        question: currentSocraticStep.question,
        chosenAnswer: option.text,
      },
    ];
    setSocraticTrail(nextTrail);

    if (socraticStepIndex + 1 < challenge.socraticTree.length) {
      setSocraticStepIndex(socraticStepIndex + 1);
      return;
    }

    const earned = isReinforcement
      ? POINTS_REINFORCEMENT_SOCRATIC
      : POINTS_SOCRATIC;

    updateStore((prev) =>
      applyAttemptResult(prev, {
        challenge,
        isReinforcement,
        neededSocraticHelp: true,
        socraticStepsUsed: challenge.socraticTree.length,
        initialWrongSelection: wrongSelection ?? undefined,
      })
    );

    setQueue((prevQueue) =>
      scheduleReinforcementInQueue(prevQueue, currentIndex, challenge)
    );

    setLastPointsEarned(earned);
    setSessionStats((prev) => ({
      directHits: prev.directHits,
      socraticSolved: prev.socraticSolved + 1,
      reinforcementsMastered: prev.reinforcementsMastered,
      pointsEarned: prev.pointsEarned + earned,
    }));
    setPhase("socratic_resolved");
  };

  const handleNextChallenge = () => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= queue.length) {
      setPhase("completed");
      return;
    }
    setCurrentIndex(nextIdx);
    setPhase("active");
    setWrongSelection(null);
    setClickedStepIndex(null);
    setSocraticStepIndex(0);
    setSocraticTrail([]);
    setStepHint(null);
  };

  return (
    <main className="flex-1 bg-slate-50 px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        {/* Top Navigation & Session Progress */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#00008c]/40 hover:text-[#00008c] sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Curriculum Map</span>
            </Link>

            <div className="text-right">
              <div className="flex items-center justify-end gap-1.5">
                <span className="rounded bg-[#00008c]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#00008c]">
                  Module {catalogItem.order} · {catalogItem.mypLevel}
                </span>
                <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {challenge.criterionTag}
                </span>
              </div>
              <h1 className="font-display mt-1 text-lg font-bold text-slate-900 sm:text-xl">
                {catalogItem.title}
              </h1>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
              <span>
                Challenge {currentIndex + 1} of {queue.length}
              </span>
              {isReinforcement ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                  <RefreshCw className="h-3 w-3 text-amber-700" />
                  Adaptive Reinforcement · Transfer Variant
                </span>
              ) : (
                <span className="font-math text-[#00008c]">
                  {progressPercent}% complete
                </span>
              )}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#00008c] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Challenge Card */}
        <section
          className={`rounded-2xl border bg-white p-6 shadow-xs transition-colors sm:p-8 ${
            phase === "socratic_dialogue"
              ? "border-amber-300"
              : phase === "direct_success" || phase === "socratic_resolved"
                ? "border-emerald-300"
                : "border-slate-200"
          }`}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
              {activePrompt.type === "choice-gap" ? (
                <>
                  <HelpCircle className="h-3.5 w-3.5 text-[#00008c]" />
                  <span>Select the mathematically accurate result</span>
                </>
              ) : (
                <>
                  <SearchCheck className="h-3.5 w-3.5 text-[#00008c]" />
                  <span>
                    Audit the worked solution — click the first invalid step
                  </span>
                </>
              )}
            </span>

            {isReinforcement && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950">
                <RefreshCw className="h-3.5 w-3.5 text-amber-700" />
                Verify Conceptual Transfer
              </span>
            )}
          </div>

          {/* Prompt Area */}
          {phase === "direct_success" || phase === "socratic_resolved" ? (
            renderResolvedPrompt(activePrompt)
          ) : activePrompt.type === "choice-gap" ? (
            <div>
              <p className="text-lg font-medium leading-relaxed text-slate-900 sm:text-xl">
                {activePrompt.sentenceBefore}{" "}
                <span
                  className={`font-math inline-flex min-w-[96px] items-center justify-center rounded-lg border-2 border-dashed px-3 py-0.5 text-base font-bold sm:text-lg ${
                    phase === "socratic_dialogue"
                      ? "border-amber-400 bg-amber-50 text-amber-950"
                      : "border-[#00008c]/40 bg-[#00008c]/[0.04] text-[#00008c]"
                  }`}
                >
                  {phase === "socratic_dialogue" && wrongSelection
                    ? `${wrongSelection} ?`
                    : "_____"}
                </span>{" "}
                {activePrompt.sentenceAfter}
              </p>

              {phase === "active" && (
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {activePrompt.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => handleChoiceGapClick(option)}
                      className="font-math cursor-pointer rounded-xl border border-slate-300 bg-slate-50/70 px-5 py-4 text-lg font-bold text-slate-900 transition-all hover:border-[#00008c] hover:bg-[#00008c]/[0.04] hover:text-[#00008c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00008c]"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="mb-3.5 text-sm text-slate-600">
                Inspect each line of the student&apos;s worked solution below.
                Click the step where the mathematical error first occurs:
              </p>
              <div className="space-y-2.5">
                {activePrompt.tokens.map((tok, idx) => {
                  if (tok.readOnly) {
                    return (
                      <div
                        key={`${tok.text}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3.5"
                      >
                        {tok.stepLabel && (
                          <span className="mr-2.5 inline-block rounded bg-slate-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                            {tok.stepLabel}
                          </span>
                        )}
                        <span className="font-math text-base font-semibold text-slate-900 sm:text-lg">
                          {tok.text}
                        </span>
                      </div>
                    );
                  }

                  const isSelectedWrong =
                    phase === "socratic_dialogue" && clickedStepIndex === idx;

                  return (
                    <button
                      key={`${tok.text}-${idx}`}
                      type="button"
                      disabled={phase !== "active"}
                      onClick={() => handleSolutionTokenClick(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all ${
                        phase === "active"
                          ? "cursor-pointer border-slate-200 bg-white hover:border-[#00008c] hover:bg-[#00008c]/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00008c]"
                          : isSelectedWrong
                            ? "border-2 border-amber-400 bg-amber-50 text-amber-950"
                            : "cursor-default border-slate-200 bg-slate-50/70 text-slate-600"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        {tok.stepLabel && (
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                              isSelectedWrong
                                ? "bg-amber-200 text-amber-950"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {tok.stepLabel}
                          </span>
                        )}
                        <span className="font-math text-base font-semibold text-slate-900 sm:text-lg">
                          {tok.text}
                          {tok.suffix ?? ""}
                        </span>
                      </div>
                      {phase === "active" && (
                        <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                          Inspect
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Direct Success Feedback */}
          {phase === "direct_success" && (
            <div className="animate-gentle-pop mt-6 rounded-xl border border-emerald-300 bg-emerald-50/80 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-950">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                  <span className="font-display text-lg font-bold">
                    {isReinforcement
                      ? "Transfer Verified · Principle Consolidated"
                      : "Accurate First-Attempt Solution"}
                  </span>
                </div>
                <span className="font-math inline-flex items-center rounded-md border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-800">
                  +{lastPointsEarned} pts
                </span>
              </div>

              <div className="mt-3 rounded-lg border border-emerald-200/80 bg-white/80 px-4 py-3 text-sm leading-relaxed text-slate-800">
                <span className="mr-1.5 inline-flex items-center gap-1 font-bold text-emerald-900">
                  <BookOpen className="h-3.5 w-3.5" />
                  Mathematical Principle:
                </span>
                {challenge.deducedRuleSummary}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextChallenge}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#00008c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00006e]"
                >
                  <span>
                    {currentIndex + 1 >= queue.length
                      ? "View Session Summary"
                      : "Next Challenge"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Warm Amber Socratic Dialogue Panel (No aggressive red, no childish mascot) */}
          {phase === "socratic_dialogue" && currentSocraticStep && (
            <div className="animate-gentle-pop mt-6 rounded-xl border-2 border-amber-300 bg-[#FFFBEB] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800">
                    <Lightbulb className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-amber-950">
                      Socratic Reasoning Guide
                    </h2>
                    <p className="text-xs font-semibold text-amber-900/80">
                      Step {socraticStepIndex + 1} of{" "}
                      {challenge.socraticTree.length} · Deduce the mathematical
                      principle
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {challenge.socraticTree.map((step, idx) => (
                    <span
                      key={step.id}
                      className={`h-2 w-8 rounded-full transition-colors ${
                        idx < socraticStepIndex
                          ? "bg-emerald-600"
                          : idx === socraticStepIndex
                            ? "bg-amber-600"
                            : "bg-amber-200"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {activePrompt.type === "click-error" &&
                wrongSelection &&
                socraticStepIndex === 0 && (
                  <p className="mt-3.5 rounded-lg border border-amber-200 bg-white px-4 py-2.5 text-xs font-medium text-amber-950">
                    <strong className="font-semibold">{wrongSelection}</strong>{" "}
                    is consistent with the preceding line. Let&apos;s trace the
                    solution step by step to locate the first invalid operation:
                  </p>
                )}

              {socraticTrail.length > 0 && (
                <div className="mt-4 space-y-2">
                  {socraticTrail.map((item, idx) => (
                    <div
                      key={item.stepId}
                      className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <span className="font-bold text-emerald-800">
                          Step {idx + 1}:
                        </span>{" "}
                        {item.chosenAnswer}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 rounded-xl border border-amber-200 bg-white p-5">
                <p className="text-base font-semibold leading-relaxed text-slate-900">
                  {currentSocraticStep.question}
                </p>

                {stepHint && (
                  <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium leading-relaxed text-amber-950 sm:text-sm">
                    <strong className="font-bold">Hint:</strong> {stepHint}
                  </div>
                )}

                <div className="mt-4 grid gap-2.5">
                  {currentSocraticStep.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSocraticOptionClick(opt)}
                      className="cursor-pointer rounded-xl border border-amber-300 bg-amber-50/50 px-4 py-3 text-left text-sm font-semibold text-slate-900 transition-colors hover:border-amber-500 hover:bg-amber-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:text-base"
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Socratic Resolved Feedback */}
          {phase === "socratic_resolved" && (
            <div className="animate-gentle-pop mt-6 rounded-xl border border-emerald-300 bg-emerald-50/80 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-950">
                  <Lightbulb className="h-6 w-6 shrink-0 text-amber-600" />
                  <span className="font-display text-lg font-bold">
                    Principle Deduced via Socratic Inquiry
                  </span>
                </div>
                <span className="font-math inline-flex items-center rounded-md border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-800">
                  +{lastPointsEarned} pts
                </span>
              </div>

              <div className="mt-3 rounded-lg border border-emerald-200/80 bg-white/80 px-4 py-3 text-sm leading-relaxed text-slate-800">
                <span className="mr-1.5 inline-flex items-center gap-1 font-bold text-emerald-900">
                  <BookOpen className="h-3.5 w-3.5" />
                  Mathematical Principle:
                </span>
                {challenge.deducedRuleSummary}
              </div>

              <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950">
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span>
                  Added to your adaptive reinforcement queue: an isomorphic
                  variant will reappear later in this session to confirm
                  transfer.
                </span>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextChallenge}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#00008c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00006e]"
                >
                  <span>
                    {currentIndex + 1 >= queue.length
                      ? "View Session Summary"
                      : "Continue"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
