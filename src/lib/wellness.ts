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
] as const;
export type QuestName = (typeof WELLNESS_QUESTS)[number]["name"];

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
  questName: z.string().refine((name): name is QuestName => WELLNESS_QUESTS.some((quest) => quest.name === name), "Unknown wellness quest"),
});
