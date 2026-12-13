import Image from "next/image";
import { Cpu, ShieldCheck, UserCheck } from "lucide-react";
import { assetPath } from "@/lib/assets";

export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        {/* Institutional Identity: American School of Bilbao + Authorship */}
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
            <Image
              src={assetPath("/images/asb-logo-color.png")}
              alt="American School of Bilbao Logo"
              width={2365}
              height={1106}
              className="h-12 w-auto object-contain sm:h-14"
            />
          </div>

          <div className="space-y-1 text-xs leading-relaxed text-slate-600">
            <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <UserCheck className="h-4 w-4 shrink-0 text-[#00008c]" />
              <span>
                Authorship &amp; Pedagogical Direction: Jokin Bitorika ·
                American School of Bilbao
              </span>
            </p>
            <p className="font-medium text-slate-600">
              Pilot educational application for IB Middle Years Programme (MYP
              1–3 · Ages 11–16).
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              Aligned with IB MYP Criteria A &amp; C and ATL Thinking &amp;
              Self-Management skills.
            </p>
          </div>
        </div>

        {/* AI Assistance Transparency & Classroom Safety */}
        <div className="max-w-md rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-[11px] leading-relaxed text-slate-700">
          <p className="flex items-center gap-1.5 font-bold text-slate-900">
            <Cpu className="h-3.5 w-3.5 shrink-0 text-[#00008c]" />
            <span>AI Transparency &amp; Classroom Governance</span>
          </p>
          <p className="mt-1 font-medium text-slate-600">
            Technical architecture, curriculum alignment, and initial item
            drafting were assisted by AI (Gemini / Antigravity) under the direct
            pedagogical supervision of Jokin Bitorika.
          </p>
          <p className="mt-1.5 flex items-start gap-1.5 font-semibold text-slate-900">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span>
              100% Deterministic · Zero Generative AI in Classroom: all Socratic
              dialogues execute locally with zero live LLM calls.
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
