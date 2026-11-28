import type { Lang } from './i18n';
import type { Rec } from './recommendations';
import type { Activity, FoodItem, State } from './store';

type SavedMeal = { date: string; items: Pick<FoodItem, 'calories' | 'protein' | 'carbs' | 'fat' | 'fiber'>[] };
type SavedActivity = Pick<Activity, 'date' | 'durationMin' | 'calories'>;

export function nutritionSummaries(meals: SavedMeal[], activities: SavedActivity[]) {
  const days = new Map<string, { date: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; unknownItems: number; exerciseMinutes: number; burnedCalories: number }>();
  const day = (date: string) => {
    let value = days.get(date);
    if (!value) { value = { date, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, unknownItems: 0, exerciseMinutes: 0, burnedCalories: 0 }; days.set(date, value); }
    return value;
  };
  for (const meal of meals) {
    const total = day(meal.date);
    for (const item of meal.items) {
      if (item.calories === null) { total.unknownItems++; continue; }
      for (const key of ['calories', 'protein', 'carbs', 'fat', 'fiber'] as const) total[key] += item[key] ?? 0;
    }
  }
  for (const activity of activities) { const total = day(activity.date); total.exerciseMinutes += activity.durationMin; total.burnedCalories += activity.calories ?? 0; }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function buildRecommendationInput(state: State, language: Lang, today: string) {
  const start = new Date(`${today}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 29);
  const from = start.toISOString().slice(0, 10);
  const inRange = (date: string) => date >= from && date <= today;
  const meals = state.meals.filter(meal => !meal.sample && inRange(meal.date)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 500).map(meal => ({
    date: meal.date,
    type: meal.type,
    items: meal.items.map(item => ({ name: item.name, qty: item.qty, unit: item.unit, calories: item.calories, protein: item.protein, carbs: item.carbs, fat: item.fat, fiber: item.fiber })),
  }));
  const activities = state.activities.filter(activity => !activity.sample && inRange(activity.date)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 500).map(activity => ({
    date: activity.date,
    type: activity.type,
    durationMin: activity.durationMin,
    distanceKm: activity.distanceKm,
    intensity: activity.intensity,
    calories: activity.calories,
  }));
  return { language, today, profile: { weightKg: state.profile.weightKg, goals: state.profile.goals }, meals, activities };
}

export function recommendationInstructions(language: Lang, today: string) {
  const name = { en: 'English', ta: 'Tamil (தமிழ், Tamil script)', hi: 'Hindi (हिन्दी, Devanagari script)' }[language];
  return `Generate 3-6 personalized general wellness recommendations in ${name}. Every title, text, reason and action must be in ${name}, not English or transliteration. Keep JSON category values and keys in English; preserve food names and dates accurately. Use exclusively the supplied saved records, body weight, personal goals and deterministic daily summaries. Every reason must cite a concrete date, measured value, or saved goal. Use reference nutrition and MET exercise calories; never invent or recalculate values. Unknown nutrition is unknown, and missing days are unrecorded, not fasting or inactivity. Do not diagnose, prescribe or make unsupported medical claims or recommend extreme restriction. Only include advice supported by the records. Today is ${today}.`;
}

export function validateRecommendationLanguage(recs: Rec[], language: Lang) {
  if (language === 'en') return recs.every(rec => [rec.title, rec.text, rec.reason, rec.action].every(value => /[A-Za-z]/u.test(value) && !/[\u0B80-\u0BFF\u0900-\u097F]/u.test(value)));
  const script = language === 'ta' ? /[\u0B80-\u0BFF]/u : /[\u0900-\u097F]/u;
  return recs.every(rec => [rec.title, rec.text, rec.reason, rec.action].every(value => script.test(value)));
}
