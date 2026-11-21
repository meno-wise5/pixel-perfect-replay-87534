import { z } from "zod";
import { CONTEXT_TAGS, type ContextTag } from "./symptoms";

export const MOODS = ["Calm", "Okay", "Low", "Irritable", "Anxious"] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_EMOJIS: Record<Mood, string> = {
  Calm: "😌",
  Okay: "🙂",
  Low: "😔",
  Irritable: "😤",
  Anxious: "😰",
};

export const WELLNESS_QUESTS = [
  { name: "Take a five-minute breathing pause", description: "Make a little room for a quiet pause, at your own pace." },
  { name: "Go for a gentle walk", description: "A short, comfortable walk counts — only if it feels right for you." },
  { name: "Note one thing you appreciated today", description: "Write down a small moment you would like to remember." },
  { name: "Wind Down Before Sleep", description: "Give yourself time to relax and disconnect before bedtime." },
  { name: "Build a Healthy Sleep Routine", description: "Create a consistent bedtime routine to support better sleep." },
  { name: "Try a Light Strength Workout", description: "Try gentle resistance exercises to support muscle strength and mobility." },
  { name: "Nourish Your Body", description: "Include a variety of nutritious foods in your meals today." },
  { name: "Make Time for Yourself", description: "Take some time for an activity that brings you joy and relaxation." },
] as const;

export const SYMPTOM_QUESTS = [
  { name: "Menstrual Changes", description: "Track your menstrual cycle and bleeding patterns to identify unusual changes." },
  { name: "Fatigue", description: "Take regular breaks, maintain nourishing meals and pace your daily activities." },
  { name: "Hot Flashes", description: "Wear breathable layers, keep cool and identify personal triggers." },
  { name: "Night Sweats", description: "Keep your bedroom cool and choose lightweight, breathable nightwear." },
  { name: "Mood Changes & Anxiety", description: "Practise relaxation techniques and maintain supportive daily routines." },
  { name: "Brain Fog", description: "Use reminders, written notes and simple task lists to support memory and concentration." },
  { name: "Weight & Appetite Changes", description: "Choose balanced meals with adequate protein and fibre, alongside regular physical activity." },
  { name: "Vaginal Dryness", description: "Consider suitable vaginal moisturisers and lubricants to support intimate comfort." },
  { name: "Joint & Muscle Discomfort", description: "Try gentle stretching, mobility exercises and warm compresses." },
  { name: "Sleep Disturbances", description: "Maintain consistent sleep and wake times and reduce screen exposure before bedtime." },
] as const;
export type QuestName = (typeof WELLNESS_QUESTS)[number]["name"] | (typeof SYMPTOM_QUESTS)[number]["name"];
export type Quest = { readonly name: QuestName; readonly description: string };

export interface Profile {
  displayName: string;
  lifeStage: ContextTag | null;
}

export interface DailyCheckin {
  id: string;
  date: string;
  mood: Mood;
  sleepQuality: number;
  energyLevel: number;
  notes?: string | undefined;
  createdAt: string;
}

export interface QuestCompletion {
  id: string;
  questName: QuestName;
  completedAt: string;
}

export const profileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  lifeStage: z.enum(CONTEXT_TAGS),
});

export const checkinInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mood: z.enum(MOODS),
  sleepQuality: z.number().int().min(1).max(5),
  energyLevel: z.number().int().min(1).max(5),
  notes: z.string().max(2000).optional(),
});

export const questInputSchema = z.object({
  questName: z.string().refine((name): name is QuestName => [...WELLNESS_QUESTS, ...SYMPTOM_QUESTS].some((quest) => quest.name === name), "Unknown wellness quest"),
});
