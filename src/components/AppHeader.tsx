"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Cloud,
  GraduationCap,
  LogIn,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAppSession } from "@/components/AppProviders";
import { assetPath } from "@/lib/assets";
import { MODULE_CATALOG } from "@/lib/pedagogy-data";

export function AppHeader() {
  const pathname = usePathname();
  const {
    store,
    hydrated,
    firebaseConfigured,
    user,
    syncStatus,
    signInWithGoogle,
    signOutUser,
  } = useAppSession();

  const totalPoints = Object.values(store.moduleProgress).reduce(
    (sum, mod) => sum + mod.masteryPoints,
    0
  );
  const totalBadges = MODULE_CATALOG.filter(
    (m) => store.moduleProgress[m.id]?.badgeEarned
  ).length;

  const isTeacherView = pathname === "/teacher" || pathname === "/teacher/";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      {/* Sober ASB Navy top bar */}
      <div className="h-1 w-full bg-[#00008c]" />

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/"
            className="group flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00008c]"
          >
            <div className="flex shrink-0 items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs transition-colors group-hover:border-[#00008c]/30">
              <Image
                src={assetPath("/images/asb-logo-color.png")}
                alt="American School of Bilbao"
                width={2365}
                height={1106}
                priority
                className="h-8 w-auto object-contain sm:h-10"
              />
            </div>

            <div className="border-l border-slate-200 pl-3 sm:pl-4">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  MYP Mathematics Socratic Trainer
                </span>
                <span className="hidden rounded-md bg-[#00008c]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#00008c] md:inline-flex">
                  IB MYP 1–3
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                American School of Bilbao · Authored by Jokin Bitorika
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {hydrated && (
            <div className="hidden items-center gap-2 lg:flex">
              <div
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                title="Accumulated Mastery Points"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#00008c]" />
                <span>{totalPoints} pts</span>
              </div>
              <div
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                title="Unit Mastery Badges Earned"
              >
                <Award className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {totalBadges} {totalBadges === 1 ? "badge" : "badges"}
                </span>
              </div>
            </div>
          )}

          {firebaseConfigured &&
            (user ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800">
                <Cloud
                  className={`h-3.5 w-3.5 ${
                    syncStatus === "error"
                      ? "text-amber-600"
                      : syncStatus === "syncing"
                        ? "animate-pulse text-[#00008c]"
                        : "text-emerald-600"
                  }`}
                />
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {user.displayName?.split(" ")[0] || "Signed in"}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  title="Sign out"
                  className="ml-0.5 cursor-pointer rounded p-1 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#00008c] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#00006e] sm:text-sm"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            ))}

          <Link
            href={isTeacherView ? "/" : "/teacher"}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              isTeacherView
                ? "border-[#00008c]/30 bg-[#00008c]/5 text-[#00008c] hover:bg-[#00008c]/10"
                : "border-slate-300 bg-white text-slate-700 hover:border-[#00008c]/40 hover:bg-slate-50 hover:text-[#00008c]"
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            <span>{isTeacherView ? "Curriculum Map" : "Teacher Dashboard"}</span>
          </Link>
        </div>
      </div>

      {/* Compliance & IB MYP pedagogical strip */}
      <div className="border-t border-slate-200/80 bg-slate-100/80 px-4 py-1.5 text-center text-[11px] font-medium text-slate-600">
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#00008c]" />
          <strong className="font-semibold text-slate-800">
            100% Deterministic · Zero Generative AI in Classroom
          </strong>
          <span className="hidden text-slate-400 sm:inline">|</span>
          <span className="hidden sm:inline">
            {firebaseConfigured && user
              ? "Cloud class sync active via school Google account (EU Firestore)."
              : "IB MYP Criteria A & C · ATL Thinking & Self-Management."}
          </span>
        </span>
      </div>
    </header>
  );
}
