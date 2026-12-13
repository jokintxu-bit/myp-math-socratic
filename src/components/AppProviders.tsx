"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  getAllowedStudentDomain,
  getFirebaseServices,
  isAllowedStudentEmail,
  isFirebaseConfigured,
  isTeacherEmail,
} from "@/lib/firebase-client";
import {
  loadOrCreateStudentProgress,
  saveStudentProgressToFirestore,
} from "@/lib/firestore-repository";
import { createInitialStore } from "@/lib/socratic-engine";
import {
  getServerProgressSnapshot,
  localProgressRepository,
  subscribeProgressChanges,
} from "@/lib/storage";
import type { StudentProfile, StudentProgressStore } from "@/types/pedagogy";

interface AppSessionContextValue {
  firebaseConfigured: boolean;
  authLoading: boolean;
  user: User | null;
  isTeacher: boolean;
  authError: string | null;
  syncStatus: "local" | "syncing" | "synced" | "error";
  store: StudentProgressStore;
  hydrated: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateStore: (
    updater: (prev: StudentProgressStore) => StudentProgressStore
  ) => void;
  updateClassroom: (classroom: string) => void;
  resetProgress: () => void;
}

const emptySubscribe = () => () => {};
const AppSessionContext = createContext<AppSessionContextValue | null>(null);

export function AppProviders({ children }: { children: ReactNode }) {
  const firebaseConfigured = isFirebaseConfigured();

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const localStore = useSyncExternalStore(
    subscribeProgressChanges,
    () => localProgressRepository.load(),
    getServerProgressSnapshot
  );

  const [user, setUser] = useState<User | null>(null);
  const [cloudStore, setCloudStore] = useState<StudentProgressStore | null>(
    null
  );
  const [authLoading, setAuthLoading] = useState<boolean>(firebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<
    "local" | "syncing" | "synced" | "error"
  >("local");

  const store = user && cloudStore ? cloudStore : localStore;
  const storeRef = useRef(store);
  const userRef = useRef<User | null>(null);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    if (!firebaseConfigured) {
      return;
    }

    const services = getFirebaseServices();
    if (!services) {
      return;
    }

    const unsubscribe = onAuthStateChanged(services.auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setCloudStore(null);
        userRef.current = null;
        setSyncStatus("local");
        setAuthLoading(false);
        return;
      }

      if (!isAllowedStudentEmail(nextUser.email)) {
        const domain = getAllowedStudentDomain();
        setAuthError(
          `Please sign in with your school Google account (@${domain}) to join the class.`
        );
        await signOut(services.auth);
        setUser(null);
        setCloudStore(null);
        userRef.current = null;
        setAuthLoading(false);
        return;
      }

      setAuthError(null);
      setUser(nextUser);
      userRef.current = nextUser;
      setSyncStatus("syncing");

      const profile: StudentProfile = {
        id: nextUser.uid,
        displayName: nextUser.displayName || nextUser.email || "MYP Student",
        email: nextUser.email ?? undefined,
        grade: "IB MYP 1–3",
      };

      try {
        const localCurrent = localProgressRepository.load();
        const loaded = await loadOrCreateStudentProgress(
          profile,
          localCurrent
        );
        storeRef.current = loaded;
        setCloudStore(loaded);
        localProgressRepository.save(loaded);
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [firebaseConfigured]);

  const signInWithGoogle = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services) return;
    setAuthError(null);
    try {
      await signInWithPopup(services.auth, services.googleProvider);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code !== "auth/popup-closed-by-user") {
        setAuthError(
          "Google sign-in could not be completed. Please try again."
        );
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services) return;
    await signOut(services.auth);
    setCloudStore(null);
    const freshLocal = localProgressRepository.reset();
    storeRef.current = freshLocal;
    setSyncStatus("local");
  }, []);

  const updateStore = useCallback(
    (updater: (prev: StudentProgressStore) => StudentProgressStore) => {
      const next = updater(storeRef.current);
      storeRef.current = next;
      localProgressRepository.save(next);

      const activeUser = userRef.current;
      if (activeUser && isFirebaseConfigured()) {
        setCloudStore(next);
        setSyncStatus("syncing");
        void saveStudentProgressToFirestore(activeUser.uid, next)
          .then(() => setSyncStatus("synced"))
          .catch(() => setSyncStatus("error"));
      }
    },
    []
  );

  const updateClassroom = useCallback(
    (classroom: string) => {
      updateStore((prev) => ({
        ...prev,
        studentProfile: {
          ...prev.studentProfile,
          classroom: classroom.trim() || undefined,
        },
      }));
    },
    [updateStore]
  );

  const resetProgress = useCallback(() => {
    const activeUser = userRef.current;
    const fresh = createInitialStore();
    if (activeUser) {
      fresh.studentProfile = {
        id: activeUser.uid,
        displayName:
          activeUser.displayName || activeUser.email || "MYP Student",
        email: activeUser.email ?? undefined,
        classroom: storeRef.current.studentProfile.classroom,
        grade: "IB MYP 1–3",
      };
    }
    storeRef.current = fresh;
    localProgressRepository.save(fresh);

    if (activeUser && isFirebaseConfigured()) {
      setCloudStore(fresh);
      setSyncStatus("syncing");
      void saveStudentProgressToFirestore(activeUser.uid, fresh)
        .then(() => setSyncStatus("synced"))
        .catch(() => setSyncStatus("error"));
    }
  }, []);

  const isTeacher = Boolean(user && isTeacherEmail(user.email));

  return (
    <AppSessionContext.Provider
      value={{
        firebaseConfigured,
        authLoading,
        user,
        isTeacher,
        authError,
        syncStatus,
        store,
        hydrated,
        signInWithGoogle,
        signOutUser,
        updateStore,
        updateClassroom,
        resetProgress,
      }}
    >
      {children}
    </AppSessionContext.Provider>
  );
}

export function useAppSession(): AppSessionContextValue {
  const ctx = useContext(AppSessionContext);
  if (!ctx) {
    throw new Error("useAppSession must be used inside AppProviders");
  }
  return ctx;
}
