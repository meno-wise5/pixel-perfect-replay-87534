import { describe, expect, it } from "vitest";
import { checkinInputSchema, profileInputSchema, questInputSchema, MOODS, MOOD_EMOJIS, WELLNESS_QUESTS, SYMPTOM_QUESTS } from "./wellness";

const checkin = { date: "2026-11-11", mood: "Calm", sleepQuality: 3, energyLevel: 3 };

describe("wellness data rules", () => {
  it("accepts sleep quality 1 and 5", () => {
    expect(checkinInputSchema.parse({ ...checkin, sleepQuality: 1 }).sleepQuality).toBe(1);
    expect(checkinInputSchema.parse({ ...checkin, sleepQuality: 5 }).sleepQuality).toBe(5);
  });
  it("rejects sleep quality 0 and 6", () => {
    expect(checkinInputSchema.safeParse({ ...checkin, sleepQuality: 0 }).success).toBe(false);
    expect(checkinInputSchema.safeParse({ ...checkin, sleepQuality: 6 }).success).toBe(false);
  });
  it("accepts energy level 1 and 5", () => {
    expect(checkinInputSchema.parse({ ...checkin, energyLevel: 1 }).energyLevel).toBe(1);
    expect(checkinInputSchema.parse({ ...checkin, energyLevel: 5 }).energyLevel).toBe(5);
  });
  it("rejects energy level 0 and 6", () => {
    expect(checkinInputSchema.safeParse({ ...checkin, energyLevel: 0 }).success).toBe(false);
    expect(checkinInputSchema.safeParse({ ...checkin, energyLevel: 6 }).success).toBe(false);
  });
  it("provides exactly eight general wellness activities", () => {
    expect(WELLNESS_QUESTS).toHaveLength(8);
  });
  it("provides exactly ten separate symptom activities", () => {
    expect(SYMPTOM_QUESTS).toHaveLength(10);
    expect(SYMPTOM_QUESTS.filter(q => WELLNESS_QUESTS.some(w => String(w.name) === q.name))).toEqual([]);
  });
  it("accepts all eighteen quests through the existing completion validator", () => {
    for (const quest of [...WELLNESS_QUESTS, ...SYMPTOM_QUESTS]) expect(questInputSchema.parse({ questName: quest.name }).questName).toBe(quest.name);
    expect(questInputSchema.safeParse({ questName: "Invented quest" }).success).toBe(false);
  });
  it("has an emoji for every mood", () => {
    for (const mood of MOODS) expect(MOOD_EMOJIS[mood]).toBeTruthy();
  });
  it("requires a display name and a known life stage", () => {
    expect(profileInputSchema.safeParse({ displayName: "", lifeStage: "Not sure" }).success).toBe(false);
    expect(profileInputSchema.parse({ displayName: "Divya", lifeStage: "Not sure" }).displayName).toBe("Divya");
  });
});
