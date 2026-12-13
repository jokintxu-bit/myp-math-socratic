# Firebase Activation Guide (Cloud Class Sync · `students_myp_math`)

This guide connects **MYP Mathematics Socratic Trainer** to **Firebase Authentication (Google)** and **Cloud Firestore (EU region)** while keeping static hosting on GitHub Pages with no backend server required.

> **GDPR / EU School Compliance:** Provision Cloud Firestore in an **European Union region** (`eur3` Europe / `europe-southwest1` Madrid) so student records remain inside the EEA.

---

## Step 1 · Reuse or Create a Firebase Project
1. Sign in to [console.firebase.google.com](https://console.firebase.google.com/).
2. You may reuse the existing ASB Socratic Trainer Firebase project (since this pilot uses its own isolated `students_myp_math` collection) or create a dedicated project.

## Step 2 · Enable Google Sign-In (Firebase Auth)
1. Navigate to **Build → Authentication → Sign-in method** and enable **Google**.
2. Under **Authentication → Settings → Authorized domains**, ensure the following domains are listed:
   - `jokintxu-bit.github.io`
   - `localhost`

## Step 3 · Deploy Firestore Security Rules
1. Navigate to **Build → Firestore Database → Rules**.
2. Copy and paste the contents of [`firestore.rules`](firestore.rules) from this repository. It preserves `students` (5.º Primaria) and `students_4p` (4.º Primaria) while adding `students_myp_math` (IB MYP 1–3) with identical student-owner / authorized-teacher protections.
3. Verify your teacher email is listed in `isTeacher()` and click **Publish**.

## Step 4 · Configure GitHub Actions Variables
In `jokintxu-bit/myp-math-socratic`, go to **Settings → Secrets and variables → Actions → Variables** and add:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_TEACHER_EMAILS` (e.g. `jokintxu@gmail.com`)
- *(Optional)* `NEXT_PUBLIC_ALLOWED_STUDENT_DOMAIN` (e.g. `asbilbao.org`)

Trigger **Actions → Deploy to GitHub Pages → Run workflow** to publish with cloud sync active. Student progress will be stored at `students_myp_math/{uid}` and aggregated live in `/teacher`.
