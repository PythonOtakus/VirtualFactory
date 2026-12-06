import type { VfProjectKind } from "./types";

const PREF_KEY = "vf.preferences.v1";

export type VfPreferences = {
  /** 新建方案时默认使用的空间类型 */
  defaultProjectKind: VfProjectKind;
  /** 新建方案时默认使用的名称 */
  defaultProjectName: string;
};

export const DEFAULT_PREFERENCES: VfPreferences = {
  defaultProjectKind: "commercial",
  defaultProjectName: "未命名",
};

const KINDS: VfProjectKind[] = [
  "home",
  "commercial",
  "scene3d",
  "garden",
  "wedding",
  "exhibition",
  "villa",
];

function sanitize(value: unknown): VfPreferences {
  const input =
    value && typeof value === "object" ? (value as Partial<VfPreferences>) : {};
  const name =
    typeof input.defaultProjectName === "string"
      ? input.defaultProjectName.trim()
      : "";
  return {
    defaultProjectKind: KINDS.includes(input.defaultProjectKind as VfProjectKind)
      ? (input.defaultProjectKind as VfProjectKind)
      : DEFAULT_PREFERENCES.defaultProjectKind,
    defaultProjectName: name || DEFAULT_PREFERENCES.defaultProjectName,
  };
}

export function getPreferences(): VfPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    return sanitize(JSON.parse(window.localStorage.getItem(PREF_KEY) ?? "{}"));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(preferences: VfPreferences): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREF_KEY, JSON.stringify(sanitize(preferences)));
}

export function getDefaultProjectKind(): VfProjectKind {
  return getPreferences().defaultProjectKind;
}

export function getDefaultProjectName(): string {
  return getPreferences().defaultProjectName;
}

export function resetPreferences(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PREF_KEY);
}
