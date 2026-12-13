"use client";

import { useAppSession } from "@/components/AppProviders";

export function useStudentProgress() {
  const {
    store,
    hydrated,
    updateStore,
    updateClassroom,
    resetProgress,
    syncStatus,
    firebaseConfigured,
    user,
    isTeacher,
  } = useAppSession();

  return {
    store,
    hydrated,
    updateStore,
    updateClassroom,
    resetProgress,
    syncStatus,
    firebaseConfigured,
    user,
    isTeacher,
  };
}
