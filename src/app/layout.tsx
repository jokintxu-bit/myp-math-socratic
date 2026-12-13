import type { Metadata } from "next";
import { AppProviders } from "@/components/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: "MYP Mathematics Socratic Trainer | American School of Bilbao",
  description:
    "Deterministic Socratic mathematics trainer for IB MYP 1–3 (Criteria A & C, ATL Thinking & Self-Management). 100% Deterministic · Zero Generative AI in Classroom. Authored by Jokin Bitorika (American School of Bilbao).",
  authors: [{ name: "Jokin Bitorika" }],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 selection:bg-[#00008c]/15 selection:text-[#00008c]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
