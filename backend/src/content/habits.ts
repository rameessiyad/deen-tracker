/** Optional starter habits copied to each user once. Names are localized on the client through `templateKey`. */
export interface HabitTemplate {
  templateKey: string;
  name: string; // English fallback
  category: "DHIKR" | "DUA" | "KNOWLEDGE" | "CHARITY" | "SUNNAH" | "OTHER";
  trackingType: "SIMPLE" | "COUNT";
  targetCount?: number;
}

export const HABIT_TEMPLATES: HabitTemplate[] = [
  { templateKey: "salawat", name: "Salawat", category: "DHIKR", trackingType: "COUNT", targetCount: 100 },
  { templateKey: "istighfar", name: "Istighfar", category: "DHIKR", trackingType: "COUNT", targetCount: 100 },
  { templateKey: "reading", name: "Reading Islamic books", category: "KNOWLEDGE", trackingType: "SIMPLE" },
  { templateKey: "dua", name: "Making dua", category: "DUA", trackingType: "SIMPLE" },
  { templateKey: "helping", name: "Helping others", category: "CHARITY", trackingType: "SIMPLE" },
  { templateKey: "sunnah", name: "Other beneficial Sunnah activities", category: "SUNNAH", trackingType: "SIMPLE" },
];
