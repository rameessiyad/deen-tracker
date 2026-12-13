/**
 * Built-in adhkar & duas (starter collection – intentionally small).
 *
 * REVIEW STATUS: the texts below are well-known, but this file was prepared by a developer, not a scholar.
 * A qualified reviewer must verify every Arabic text, meaning and reference against the cited sources before
 * a public release. To add content: add an entry with a unique slug and a verifiable `source` (see ./README.md).
 * Entries removed from this file are deactivated (not deleted) so users' history is preserved.
 *
 * `translation` is an English rendering of the meaning. It is deliberately NOT auto-translated to other app languages.
 */
export const ADHKAR_CATEGORY_KEYS = ["morning", "evening", "dailyDuas", "beforeSleep", "afterWaking", "general"] as const;
export type AdhkarCategoryKey = (typeof ADHKAR_CATEGORY_KEYS)[number];

export interface AdhkarEntry {
  slug: string;
  category: AdhkarCategoryKey;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  source: string;
  repetitions: number;
}

type Base = Omit<AdhkarEntry, "slug" | "category" | "repetitions">;

const ikhlas: Base = {
  title: "Surah al-Ikhlas",
  arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
  transliteration: "Qul huwa Allahu ahad. Allahus-samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.",
  translation: "Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born, nor is there anyone equal to Him.",
  source: "Quran 112; Sunan Abi Dawud 5082; Jami` at-Tirmidhi 3575",
};
const falaq: Base = {
  title: "Surah al-Falaq",
  arabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ",
  transliteration:
    "Qul a'udhu bi rabbil-falaq. Min sharri ma khalaq. Wa min sharri ghasiqin idha waqab. Wa min sharrin-naffathati fil-'uqad. Wa min sharri hasidin idha hasad.",
  translation:
    "Say: I seek refuge in the Lord of daybreak, from the evil of what He has created, from the evil of darkness when it settles, from the evil of those who blow on knots, and from the evil of an envier when he envies.",
  source: "Quran 113; Sunan Abi Dawud 5082; Jami` at-Tirmidhi 3575",
};
const nas: Base = {
  title: "Surah an-Nas",
  arabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ",
  transliteration:
    "Qul a'udhu bi rabbin-nas. Malikin-nas. Ilahin-nas. Min sharril-waswasil-khannas. Alladhi yuwaswisu fi suduri-nas. Minal-jinnati wan-nas.",
  translation:
    "Say: I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind, from the evil of the retreating whisperer, who whispers in the hearts of mankind, from among jinn and mankind.",
  source: "Quran 114; Sunan Abi Dawud 5082; Jami` at-Tirmidhi 3575",
};
const sayyidIstighfar: Base = {
  title: "Sayyid al-Istighfar",
  arabic:
    "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
  transliteration:
    "Allahumma anta rabbi la ilaha illa ant, khalaqtani wa ana 'abduk, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bi ni'matika 'alayya, wa abu'u laka bi dhanbi faghfir li, fa innahu la yaghfirudh-dhunuba illa ant.",
  translation:
    "O Allah, You are my Lord; there is no deity except You. You created me and I am Your servant, and I keep Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins except You.",
  source: "Sahih al-Bukhari 6306",
};
const hundredTasbih: Base = {
  title: "SubhanAllahi wa bihamdihi (100)",
  arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
  transliteration: "SubhanAllahi wa bihamdihi",
  translation: "Glory and praise be to Allah.",
  source: "Sahih Muslim 2692",
};
const protection: Base = {
  title: "Protection in the name of Allah",
  arabic: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
  transliteration: "Bismillahilladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa huwas-sami'ul-'alim.",
  translation: "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
  source: "Sunan Abi Dawud 5088; Jami` at-Tirmidhi 3388",
};

export const ADHKAR: AdhkarEntry[] = [
  // ── Morning ──
  { slug: "morning-ikhlas", category: "morning", repetitions: 3, ...ikhlas },
  { slug: "morning-falaq", category: "morning", repetitions: 3, ...falaq },
  { slug: "morning-nas", category: "morning", repetitions: 3, ...nas },
  {
    slug: "morning-bika-asbahna",
    category: "morning",
    repetitions: 1,
    title: "By You we reach the morning",
    arabic: "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ",
    transliteration: "Allahumma bika asbahna, wa bika amsayna, wa bika nahya, wa bika namutu, wa ilaykan-nushur.",
    translation: "O Allah, by You we have reached the morning, by You we reach the evening, by You we live and by You we die, and to You is the resurrection.",
    source: "Sunan Abi Dawud 5068; Jami` at-Tirmidhi 3391",
  },
  { slug: "morning-sayyid-istighfar", category: "morning", repetitions: 1, ...sayyidIstighfar },
  { slug: "morning-tasbih-100", category: "morning", repetitions: 100, ...hundredTasbih },
  { slug: "morning-protection", category: "morning", repetitions: 3, ...protection },

  // ── Evening ──
  { slug: "evening-ikhlas", category: "evening", repetitions: 3, ...ikhlas },
  { slug: "evening-falaq", category: "evening", repetitions: 3, ...falaq },
  { slug: "evening-nas", category: "evening", repetitions: 3, ...nas },
  {
    slug: "evening-bika-amsayna",
    category: "evening",
    repetitions: 1,
    title: "By You we reach the evening",
    arabic: "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ",
    transliteration: "Allahumma bika amsayna, wa bika asbahna, wa bika nahya, wa bika namutu, wa ilaykal-masir.",
    translation: "O Allah, by You we have reached the evening, by You we reach the morning, by You we live and by You we die, and to You is the final return.",
    source: "Sunan Abi Dawud 5068; Jami` at-Tirmidhi 3391",
  },
  { slug: "evening-sayyid-istighfar", category: "evening", repetitions: 1, ...sayyidIstighfar },
  { slug: "evening-tasbih-100", category: "evening", repetitions: 100, ...hundredTasbih },
  { slug: "evening-protection", category: "evening", repetitions: 3, ...protection },

  // ── After waking up ──
  {
    slug: "waking-alhamdulillah",
    category: "afterWaking",
    repetitions: 1,
    title: "Upon waking up",
    arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    transliteration: "Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
    translation: "All praise is for Allah who gave us life after having taken it from us, and to Him is the resurrection.",
    source: "Sahih al-Bukhari 6312",
  },

  // ── Before sleeping ──
  {
    slug: "sleep-ayat-al-kursi",
    category: "beforeSleep",
    repetitions: 1,
    title: "Ayat al-Kursi",
    arabic:
      "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    transliteration:
      "Allahu la ilaha illa huwal-hayyul-qayyum. La ta'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa'u 'indahu illa bi idhnih. Ya'lamu ma bayna aydihim wa ma khalfahum. Wa la yuhituna bi shay'in min 'ilmihi illa bima sha'. Wasi'a kursiyyuhus-samawati wal-ard. Wa la ya'uduhu hifzuhuma. Wa huwal-'aliyyul-'azim.",
    translation:
      "Allah – there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is there that can intercede with Him except by His permission? He knows what is before them and what is behind them, and they encompass nothing of His knowledge except what He wills. His Kursi extends over the heavens and the earth, and their preservation does not tire Him. And He is the Most High, the Most Great.",
    source: "Quran 2:255; Sahih al-Bukhari 2311",
  },
  {
    slug: "sleep-bismika",
    category: "beforeSleep",
    repetitions: 1,
    title: "In Your name I die and live",
    arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    transliteration: "Bismika Allahumma amutu wa ahya.",
    translation: "In Your name, O Allah, I die and I live.",
    source: "Sahih al-Bukhari 6324",
  },
  {
    slug: "sleep-subhanallah",
    category: "beforeSleep",
    repetitions: 33,
    title: "SubhanAllah (33)",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    translation: "Glory be to Allah.",
    source: "Sahih al-Bukhari 3113; Sahih Muslim 2727",
  },
  {
    slug: "sleep-alhamdulillah",
    category: "beforeSleep",
    repetitions: 33,
    title: "Alhamdulillah (33)",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    translation: "All praise is due to Allah.",
    source: "Sahih al-Bukhari 3113; Sahih Muslim 2727",
  },
  {
    slug: "sleep-allahu-akbar",
    category: "beforeSleep",
    repetitions: 34,
    title: "Allahu Akbar (34)",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest.",
    source: "Sahih al-Bukhari 3113; Sahih Muslim 2727",
  },

  // ── Daily duas ──
  {
    slug: "dua-before-eating",
    category: "dailyDuas",
    repetitions: 1,
    title: "Before eating",
    arabic: "بِسْمِ اللَّهِ",
    transliteration: "Bismillah.",
    translation: "In the name of Allah.",
    source: "Sunan Abi Dawud 3767; Jami` at-Tirmidhi 1858",
  },
  {
    slug: "dua-after-eating",
    category: "dailyDuas",
    repetitions: 1,
    title: "After eating",
    arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَٰذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
    transliteration: "Alhamdu lillahil-ladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
    translation: "All praise is for Allah who fed me this and provided it for me without any power or ability on my part.",
    source: "Sunan Abi Dawud 4023; Jami` at-Tirmidhi 3458",
  },
  {
    slug: "dua-leaving-home",
    category: "dailyDuas",
    repetitions: 1,
    title: "When leaving home",
    arabic: "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    transliteration: "Bismillahi tawakkaltu 'alallah, wa la hawla wa la quwwata illa billah.",
    translation: "In the name of Allah, I place my trust in Allah; there is no might and no power except with Allah.",
    source: "Sunan Abi Dawud 5095; Jami` at-Tirmidhi 3426",
  },
  {
    slug: "dua-stopping-at-a-place",
    category: "dailyDuas",
    repetitions: 1,
    title: "When stopping at a place",
    arabic: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    transliteration: "A'udhu bi kalimatillahit-tammati min sharri ma khalaq.",
    translation: "I seek refuge in the perfect words of Allah from the evil of what He has created.",
    source: "Sahih Muslim 2709",
  },
  {
    slug: "dua-good-in-both-worlds",
    category: "dailyDuas",
    repetitions: 1,
    title: "Good in this world and the next",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
    translation: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
    source: "Quran 2:201",
  },
  {
    slug: "dua-increase-knowledge",
    category: "dailyDuas",
    repetitions: 1,
    title: "Increase me in knowledge",
    arabic: "رَبِّ زِدْنِي عِلْمًا",
    transliteration: "Rabbi zidni 'ilma.",
    translation: "My Lord, increase me in knowledge.",
    source: "Quran 20:114",
  },

  // ── General dhikr ──
  {
    slug: "general-hawqala",
    category: "general",
    repetitions: 1,
    title: "La hawla wa la quwwata illa billah",
    arabic: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    transliteration: "La hawla wa la quwwata illa billah.",
    translation: "There is no might and no power except with Allah.",
    source: "Sahih Muslim 2704",
  },
  {
    slug: "general-two-words",
    category: "general",
    repetitions: 1,
    title: "Two light words",
    arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    transliteration: "SubhanAllahi wa bihamdihi, SubhanAllahil-'Azim.",
    translation: "Glory and praise be to Allah; glory be to Allah, the Almighty.",
    source: "Sahih al-Bukhari 6406; Sahih Muslim 2694",
  },
  {
    slug: "general-seek-forgiveness",
    category: "general",
    repetitions: 1,
    title: "Seeking forgiveness and repenting",
    arabic: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
    transliteration: "Astaghfirullaha wa atubu ilayh.",
    translation: "I seek forgiveness from Allah and turn to Him in repentance.",
    source: "Sahih al-Bukhari 6307",
  },
];
