/**
 * Built-in dhikr.
 *
 * REVIEW STATUS: starter set. These are very widely known phrases, but the Arabic, transliteration, meanings and
 * references below must be checked by a qualified reviewer against the cited sources before a public release.
 * `defaultTarget` is only a convenient starting number the user can change; it is not a religious requirement
 * unless the source line says so.
 */
export interface BuiltInDhikr {
  slug: string;
  arabic: string;
  transliteration: string;
  translation: string;
  category: "tasbih" | "tahmid" | "takbir" | "istighfar" | "tahlil" | "salawat";
  defaultTarget: number;
  source: string;
}

export const BUILT_IN_DHIKR: BuiltInDhikr[] = [
  {
    slug: "subhanallah",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    translation: "Glory be to Allah.",
    category: "tasbih",
    defaultTarget: 33,
    source: "Sahih Muslim 597 (tasbih after prayer)",
  },
  {
    slug: "alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    translation: "All praise is due to Allah.",
    category: "tahmid",
    defaultTarget: 33,
    source: "Sahih Muslim 597 (tahmid after prayer); Sahih Muslim 223",
  },
  {
    slug: "allahu-akbar",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest.",
    category: "takbir",
    defaultTarget: 34,
    source: "Sahih Muslim 597 (takbir after prayer)",
  },
  {
    slug: "astaghfirullah",
    arabic: "أَسْتَغْفِرُ اللَّهَ",
    transliteration: "Astaghfirullah",
    translation: "I seek forgiveness from Allah.",
    category: "istighfar",
    defaultTarget: 100,
    source: "Sahih Muslim 591; Sahih Muslim 2702",
  },
  {
    slug: "subhanallahi-wa-bihamdihi",
    arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    transliteration: "SubhanAllahi wa bihamdihi",
    translation: "Glory and praise be to Allah.",
    category: "tasbih",
    defaultTarget: 100,
    source: "Sahih al-Bukhari 6405; Sahih Muslim 2691",
  },
  {
    slug: "la-ilaha-illallah",
    arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ",
    transliteration: "La ilaha illallah",
    translation: "There is no deity worthy of worship except Allah.",
    category: "tahlil",
    defaultTarget: 100,
    source: "Jami` at-Tirmidhi 3383",
  },
  {
    slug: "allahumma-salli-ala-muhammad",
    arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ",
    transliteration: "Allahumma salli ala Muhammad",
    translation: "O Allah, send prayers upon Muhammad.",
    category: "salawat",
    defaultTarget: 100,
    source: "Quran 33:56; Sahih Muslim 408",
  },
];
