import { createServerFn } from '@tanstack/react-start';
import { extractionInput, extractionSchema, recommendationInput, recommendationSchema, clarificationFor } from './ai.schemas';
import { nutritionSummaries, recommendationInstructions, validateRecommendationLanguage } from './recommendation-context';
import { uiText } from './ui-copy';

export const extractDescription = createServerFn({ method: 'POST' }).inputValidator(input => extractionInput.parse(input)).handler(async ({ data }) => {
  const [{ modelJSON }, { FOOD_REFS, computeItem }, { newActivity }] = await Promise.all([import('./ai.server'), import('./nutrition'), import('./exercise')]);
  const result = await modelJSON(extractionSchema,
    `Extract ${data.kind} descriptions in English, Tamil, Hindi or mixed languages, including transliterated words. Respond with clarification in ${data.language}. Convert hours to minutes. Normalize foods to the reference names when possible, and serving units to the reference unit only when equivalent. Never infer a missing quantity or duration: return null and ask a specific clarification question. Do not guess nutrition. Default intensity to moderate only if unspecified. Foods not in the reference list retain their name and units. Set mealType to null if not mentioned. Only populate the requested kind; leave the other array empty. Reference foods: ${JSON.stringify(FOOD_REFS.map(food => ({ name: food.name, unit: food.unit, aliases: food.aliases })))}`,
    data.text);
  const clarification = clarificationFor(result, data.language);
  return { clarification, mealType: result.mealType,
    items: clarification ? [] : result.foods.flatMap(food => food.quantity === null ? [] : [computeItem(food.name, food.quantity, food.unit)]),
    activities: clarification ? [] : result.activities.flatMap(activity => activity.durationMin === null ? [] : [{ ...newActivity(activity.type, activity.durationMin, data.weightKg, activity.distanceKm, activity.intensity), sourceTranscript: data.text }]),
  };
});

export const getRecommendations = createServerFn({ method: 'POST' }).inputValidator(input => recommendationInput.parse(input)).handler(async ({ data }) => {
  const start = new Date(`${data.today}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 29);
  const from = start.toISOString().slice(0, 10);
  const inRange = (date: string) => date >= from && date <= data.today;
  const meals = data.meals.filter(meal => inRange(meal.date)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 500);
  const activities = data.activities.filter(activity => inRange(activity.date)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 500);
  if (!meals.length && !activities.length) return [];
  const { modelJSON } = await import('./ai.server');
  const result = await modelJSON(recommendationSchema,
    recommendationInstructions(data.language, data.today),
    JSON.stringify({ language: data.language, profile: data.profile, dailySummaries: nutritionSummaries(meals, activities), meals, activities }));
  if (!validateRecommendationLanguage(result.recommendations, data.language)) throw new Error(uiText(data.language, 'The recommendation language could not be verified. Please try again.'));
  return result.recommendations;
});
