import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

const TEACHER_EMAILS_RAW =
  process.env.NEXT_PUBLIC_TEACHER_EMAILS ?? "jokintxu@gmail.com";

const ALLOWED_STUDENT_DOMAIN = (
  process.env.NEXT_PUBLIC_ALLOWED_STUDENT_DOMAIN ?? ""
)
  .trim()
  .toLowerCase();

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export function getTeacherEmails(): string[] {
  return TEACHER_EMAILS_RAW.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isTeacherEmail(email?: string | null): boolean {
  if (!email) return false;
  return getTeacherEmails().includes(email.trim().toLowerCase());
}

export function getAllowedStudentDomain(): string {
  return ALLOWED_STUDENT_DOMAIN;
}

export function isAllowedStudentEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (isTeacherEmail(normalized)) return true;
  if (!ALLOWED_STUDENT_DOMAIN) return true;
  return normalized.endsWith(`@${ALLOWED_STUDENT_DOMAIN}`);
}

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
}

let cachedServices: FirebaseServices | null = null;

export function getFirebaseServices(): FirebaseServices | null {
  if (typeof window === "undefined" || !isFirebaseConfigured()) {
    return null;
  }
  if (cachedServices) {
    return cachedServices;
  }

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({
    prompt: "select_account",
    ...(ALLOWED_STUDENT_DOMAIN ? { hd: ALLOWED_STUDENT_DOMAIN } : {}),
  });

  cachedServices = { app, auth, db, googleProvider };
  return cachedServices;
}

