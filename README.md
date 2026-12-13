# MYP Mathematics Socratic Trainer · American School of Bilbao

An interactive, deterministic Socratic mathematics trainer designed for **IB MYP 1–3 (ages 11–16)** at the **American School of Bilbao**, aligned with **IB MYP Criteria A & C** and **ATL Thinking & Self-Management** skills.

- **Authorship & Pedagogical Direction:** Jokin Bitorika · American School of Bilbao
- **Classroom Safety & AI Transparency:** Technical development, curriculum structuring, and initial item authoring were assisted by AI (Gemini / Antigravity) under the pedagogical supervision of Jokin Bitorika. **In classroom use, the platform is 100% Deterministic · Zero Generative AI in Classroom** — all Socratic reasoning trees run locally without calling external generative AI APIs.

## Key Features (Pilot Phase 1)

- **IB MYP Curriculum Map:**
  - **2 Active Pilot Units** (10 challenges + 10 isomorphic reinforcement variants each, combining `choice-gap` problems and `click-error` worked-solution audits):
    1. *Directed Numbers, BEDMAS & Fractions* (MYP 1–2 · Criterion A)
    2. *Algebraic Expressions & Linear Equations* (MYP 2–3 · Criteria A & C)
  - **4 Upcoming Units (Coming Soon):** *Percentages & Ratios*, *Geometry & Measurement*, *Linear Functions & Gradients*, and *Data & Probability*.
- **Deterministic Socratic Dialogue:** When a misconception occurs, the trainer avoids punitive red feedback and opens a warm amber guided reasoning sequence (2–3 micro-steps with constructive hints) so students deduce the underlying mathematical principle themselves.
- **Adaptive Reinforcement Queue:** Any challenge requiring Socratic guidance is automatically re-queued later in the session with an isomorphic variant (fresh numbers/expressions) to verify genuine conceptual transfer.
- **Teacher Dashboard (`/teacher`):** Tracks direct accuracy, Socratic-guided resolutions, reinforcement status, and most-missed concepts per student and across the class, with one-click **CSV export**. Works seamlessly offline (`localStorage` key `myp-math-socratic:progress:v1`) or synced in real time with **Firebase Auth + Cloud Firestore** (`students_myp_math`).

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Static Export & GitHub Pages Deployment

The repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which automatically builds the static export (`out/`) and deploys to GitHub Pages on every push to `main`.

1. Create the repository `myp-math-socratic` under `jokintxu-bit` on GitHub.
2. Push your local `main` branch:
   ```powershell
   git push -u origin main
   ```
3. In GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. The live pilot will be published at `https://jokintxu-bit.github.io/myp-math-socratic/`.
