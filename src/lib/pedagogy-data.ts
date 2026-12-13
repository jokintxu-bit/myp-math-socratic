import catalogData from "@/data/catalog.json";
import algebraData from "@/data/modules/algebraic-expressions-linear-equations.json";
import directedNumbersData from "@/data/modules/directed-numbers-bedmas-fractions.json";
import type {
  ChallengeItem,
  ModuleCatalogItem,
  ModuleId,
} from "@/types/pedagogy";

export const MODULE_CATALOG: ModuleCatalogItem[] =
  catalogData as ModuleCatalogItem[];

const CHALLENGES_BY_MODULE: Partial<Record<ModuleId, ChallengeItem[]>> = {
  "directed-numbers-bedmas-fractions": directedNumbersData as ChallengeItem[],
  "algebraic-expressions-linear-equations": algebraData as ChallengeItem[],
};

export function getModuleCatalogItem(
  moduleId: ModuleId
): ModuleCatalogItem | undefined {
  return MODULE_CATALOG.find((item) => item.id === moduleId);
}

export function getChallengesForModule(moduleId: ModuleId): ChallengeItem[] {
  return CHALLENGES_BY_MODULE[moduleId] ?? [];
}

export function getChallengeById(
  moduleId: ModuleId,
  challengeId: string
): ChallengeItem | undefined {
  return getChallengesForModule(moduleId).find((c) => c.id === challengeId);
}
