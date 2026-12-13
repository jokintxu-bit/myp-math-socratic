import { createInitialStore } from "@/lib/socratic-engine";
import type { StudentProgressStore } from "@/types/pedagogy";

export const STORAGE_KEY = "myp-math-socratic:progress:v1";
const STORE_EVENT = "myp-math-progress-updated";

/**
 * StorageRepository abstraction supporting localStorage fallback
 * and seamless Firebase Auth + Firestore synchronization.
 */
export interface ProgressStorageRepository {
  load(): StudentProgressStore;
  save(store: StudentProgressStore): void;
  reset(): StudentProgressStore;
}

const SERVER_SNAPSHOT: StudentProgressStore = createInitialStore();
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: StudentProgressStore = SERVER_SNAPSHOT;

function isValidStore(candidate: unknown): candidate is StudentProgressStore {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<StudentProgressStore>;
  return (
    typeof obj.schemaVersion === "number" &&
    Boolean(obj.moduleProgress) &&
    Array.isArray(obj.sessionLogs) &&
    Array.isArray(obj.reinforcementQueue)
  );
}

export function getServerProgressSnapshot(): StudentProgressStore {
  return SERVER_SNAPSHOT;
}

export const localProgressRepository: ProgressStorageRepository = {
  load(): StudentProgressStore {
    if (typeof window === "undefined") {
      return SERVER_SNAPSHOT;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === cachedRaw) {
        return cachedSnapshot;
      }
      cachedRaw = raw;
      if (!raw) {
        cachedSnapshot = createInitialStore();
        return cachedSnapshot;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidStore(parsed)) {
        cachedSnapshot = createInitialStore();
        return cachedSnapshot;
      }
      const defaults = createInitialStore();
      cachedSnapshot = {
        ...defaults,
        ...parsed,
        moduleProgress: {
          ...defaults.moduleProgress,
          ...parsed.moduleProgress,
        },
      };
      return cachedSnapshot;
    } catch {
      return SERVER_SNAPSHOT;
    }
  },

  save(store: StudentProgressStore): void {
    if (typeof window === "undefined") return;
    try {
      const serialized = JSON.stringify(store);
      cachedRaw = serialized;
      cachedSnapshot = store;
      window.localStorage.setItem(STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent(STORE_EVENT));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  reset(): StudentProgressStore {
    const fresh = createInitialStore();
    this.save(fresh);
    return fresh;
  },
};

export function subscribeProgressChanges(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(STORE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(STORE_EVENT, listener);
  };
}
