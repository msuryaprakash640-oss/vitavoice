import { z } from 'zod';

const language = z.enum(['en', 'ta', 'hi']);
const date = z.iso.date();
const nutrient = z.number().nonnegative().max(100000).nullable();

export const extractionSchema = z.object({
  clarification: z.string().nullable(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).nullable(),
  foods: z.array(z.object({ name: z.string().min(1), quantity: z.number().positive().max(10000).nullable(), unit: z.string().min(1) })).max(50),
  activities: z.array(z.object({ type: z.enum(['walking', 'running', 'gym', 'cycling', 'swimming', 'yoga', 'other']), durationMin: z.number().positive().max(1440).nullable(), distanceKm: z.number().nonnegative().max(1000).nullable(), intensity: z.enum(['light', 'moderate', 'vigorous']) })).max(30),
});

export const recommendationSchema = z.object({ recommendations: z.array(z.object({ id: z.string(), category: z.enum(['nutrition', 'exercise', 'daily', 'weekly']), title: z.string().min(1), text: z.string().min(1), reason: z.string().min(1), action: z.string().min(1) })).max(8) });

export const extractionInput = z.object({
  text: z.string().trim().min(1).max(5000),
  language,
  kind: z.enum(['food', 'exercise']),
  weightKg: z.number().positive().max(1000).nullable(),
});

export const recommendationInput = z.object({
  language,
  today: date,
  profile: z.object({
    weightKg: z.number().positive().max(1000).nullable(),
    goals: z.object({
      calories: z.number().nonnegative().max(100000),
      protein: z.number().nonnegative().max(10000),
      carbs: z.number().nonnegative().max(10000),
      fat: z.number().nonnegative().max(10000),
      fiber: z.number().nonnegative().max(10000),
      exerciseMin: z.number().nonnegative().max(1440),
    }),
  }),
  meals: z.array(z.object({
    date,
    type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
    items: z.array(z.object({
      name: z.string().trim().min(1).max(200),
      qty: z.number().positive().max(10000),
      unit: z.string().trim().min(1).max(50),
      calories: nutrient,
      protein: nutrient,
      carbs: nutrient,
      fat: nutrient,
      fiber: nutrient,
    })).max(50),
  })).max(500),
  activities: z.array(z.object({
    date,
    type: z.enum(['walking', 'running', 'gym', 'cycling', 'swimming', 'yoga', 'other']),
    durationMin: z.number().positive().max(1440),
    distanceKm: z.number().nonnegative().max(1000).nullable(),
    intensity: z.enum(['light', 'moderate', 'vigorous']),
    calories: nutrient,
  })).max(500),
});

export function clarificationFor(result: z.infer<typeof extractionSchema>, selectedLanguage: 'en' | 'ta' | 'hi') {
  if (result.clarification) return result.clarification;
  if (result.foods.some(food => food.quantity === null) || result.activities.some(activity => activity.durationMin === null)) return { en: 'How much did you eat, or how many minutes did you exercise? Please include the quantities in your description.', ta: 'எவ்வளவு சாப்பிட்டீர்கள் அல்லது எத்தனை நிமிடங்கள் உடற்பயிற்சி செய்தீர்கள்? அளவுகளுடன் மீண்டும் கூறுங்கள்.', hi: 'आपने कितना खाया या कितने मिनट व्यायाम किया? कृपया मात्रा के साथ फिर से बताएं।' }[selectedLanguage];
  return null;
}
