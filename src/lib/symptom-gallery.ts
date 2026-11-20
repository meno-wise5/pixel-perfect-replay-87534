import type { Symptom } from "./symptoms";
import hotFlashes from "@/assets/symptoms/hot-flashes.jpg";
import nightSweats from "@/assets/symptoms/night-sweats.jpg";
import menstrual from "@/assets/symptoms/menstrual-changes.jpg";
import mood from "@/assets/symptoms/mood-changes.jpg";
import joint from "@/assets/symptoms/joint-pain.jpg";
import fatigue from "@/assets/symptoms/fatigue.jpg";
import sleep from "@/assets/symptoms/sleep-disturbances.jpg";
import brainFog from "@/assets/symptoms/brain-fog.jpg";
import weight from "@/assets/symptoms/weight-appetite.jpg";
import gu from "@/assets/symptoms/genitourinary.jpg";

export const SYMPTOM_GALLERY: Record<Symptom, { image: string; tip: string; alt: string }> = {
  "Hot flashes": { image: hotFlashes, alt: "A woman gently fanning herself", tip: "A sudden feeling of warmth, often involving the face, neck and chest." },
  "Night sweats": { image: nightSweats, alt: "A woman waking at night adjusting her bedsheets", tip: "Episodes of sweating during sleep that may interrupt rest." },
  "Menstrual changes": { image: menstrual, alt: "A woman reviewing a menstrual calendar", tip: "Changes in menstrual cycle timing, duration or flow." },
  "Mood changes": { image: mood, alt: "A woman reflecting by a window", tip: "Changes in mood or emotional wellbeing that may occur during the menopause transition." },
  "Joint and muscular pain": { image: joint, alt: "A woman gently holding her knee while stretching", tip: "Aches, stiffness or discomfort affecting joints and muscles." },
  "Fatigue": { image: fatigue, alt: "A woman resting on a sofa with tea", tip: "Feeling tired or low in energy, even after rest." },
  "Sleep disturbances": { image: sleep, alt: "A woman awake in bed looking at the clock", tip: "Difficulty falling asleep, staying asleep or feeling rested." },
  "Brain fog and concentration": { image: brainFog, alt: "A woman at a desk pausing to recall something", tip: "Trouble focusing, remembering things or thinking clearly." },
  "Weight and appetite": { image: weight, alt: "A woman looking thoughtfully at a meal", tip: "Changes in body weight, appetite or where weight is carried." },
  "Genitourinary issues": { image: gu, alt: "A woman sitting on a bed holding a glass of water", tip: "Changes such as dryness, discomfort or needing to pass urine more often." },
};
