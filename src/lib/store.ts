import { useSyncExternalStore } from "react";
import type { Lang } from "./i18n";
import { buildSampleData } from "./sample-data";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export interface FoodItem {
  id: string; name: string; qty: number; unit: string;
  calories: number | null; protein: number | null; carbs: number | null; fat: number | null; fiber: number | null;
}
export interface Meal { id: string; date: string; time: string; type: MealType; items: FoodItem[]; sample?: boolean; sourceTranscript?: string }
export type ActivityType = "walking" | "running" | "gym" | "cycling" | "swimming" | "yoga" | "other";
export interface Activity {
  id: string; date: string; time: string; type: ActivityType; label?: string;
  durationMin: number; distanceKm: number | null; intensity: "light" | "moderate" | "vigorous";
  calories: number | null; sample?: boolean; sourceTranscript?: string;
}
export interface Goals { calories: number; protein: number; carbs: number; fat: number; fiber: number; exerciseMin: number }
export interface Profile {
  name: string; age: number | null; heightCm: number | null; weightKg: number | null;
  language: Lang; recLanguage: Lang; goals: Goals; autoSpeak: boolean; onboarded: boolean;
}
export interface State { profile: Profile; meals: Meal[]; activities: Activity[] }

export const STORAGE_KEY = "vitavoice:v1";
export const defaultProfile: Profile = {
  name: "Priya", age: null, heightCm: null, weightKg: 62, language: "en", recLanguage: "en",
  goals: { calories: 2000, protein: 60, carbs: 250, fat: 65, fiber: 28, exerciseMin: 45 },
  autoSpeak: false, onboarded: false,
};
const serverState: State = { profile: defaultProfile, meals: [], activities: [] };

let state: State = serverState;
let loaded = false;
const listeners = new Set<() => void>();

function persist() {
  if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { state = JSON.parse(raw) as State; return; }
  } catch { /* ignore corrupt storage and start with the existing sample records */ }
  const sample = buildSampleData(defaultProfile.weightKg);
  state = { profile: defaultProfile, ...sample };
  persist();
}

function set(fn: (s: State) => State) {
  state = fn(state);
  persist();
  listeners.forEach((listener) => listener());
}

function change(fn: (s: State) => State): Promise<boolean> {
  set(fn);
  return Promise.resolve(true);
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  listener();
  return () => listeners.delete(listener);
}

export function useAppState(): State {
  return useSyncExternalStore(subscribe, () => { load(); return state; }, () => serverState);
}

export function useHydratedState() {
  const current = useAppState();
  return { ...current, ready: current !== serverState };
}

export const actions = {
  updateProfile: (profile: Partial<Profile>) => change((current) => ({ ...current, profile: { ...current.profile, ...profile } })),
  saveMeal: (meal: Meal) => change((current) => ({ ...current, meals: [...current.meals.filter((item) => item.id !== meal.id), meal] })),
  deleteMeal: (id: string) => change((current) => ({ ...current, meals: current.meals.filter((meal) => meal.id !== id) })),
  saveActivities: (activities: Activity[]) => change((current) => {
    const ids = new Set(activities.map((activity) => activity.id));
    return { ...current, activities: [...current.activities.filter((activity) => !ids.has(activity.id)), ...activities] };
  }),
  deleteActivity: (id: string) => change((current) => ({ ...current, activities: current.activities.filter((activity) => activity.id !== id) })),
  clearSample: () => set((current) => ({ ...current, meals: current.meals.filter((meal) => !meal.sample), activities: current.activities.filter((activity) => !activity.sample) })),
  loadSample: () => set((current) => ({ ...current, ...mergeSample(current) })),
};

function mergeSample(current: State) {
  const sample = buildSampleData(current.profile.weightKg);
  return {
    meals: [...current.meals.filter((meal) => !meal.sample), ...sample.meals],
    activities: [...current.activities.filter((activity) => !activity.sample), ...sample.activities],
  };
}

export function useProfile() {
  const { profile } = useAppState();
  return { profile, update: actions.updateProfile };
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const toISO = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const todayISO = () => toISO(new Date());
export const nowTime = () => new Date().toTimeString().slice(0, 5);

export function sumItems(items: FoodItem[]) {
  const total = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, unknown: 0 };
  for (const item of items) {
    if (item.calories == null) { total.unknown++; continue; }
    total.calories += item.calories;
    total.protein += item.protein ?? 0;
    total.carbs += item.carbs ?? 0;
    total.fat += item.fat ?? 0;
    total.fiber += item.fiber ?? 0;
  }
  return total;
}

export function dayTotals(current: State, date: string) {
  const meals = current.meals.filter((meal) => meal.date === date);
  const acts = current.activities.filter((activity) => activity.date === date);
  const nutrition = sumItems(meals.flatMap((meal) => meal.items));
  return {
    meals, acts, ...nutrition,
    burned: acts.reduce((total, activity) => total + (activity.calories ?? 0), 0),
    minutes: acts.reduce((total, activity) => total + activity.durationMin, 0),
    hasData: meals.length + acts.length > 0,
  };
}
