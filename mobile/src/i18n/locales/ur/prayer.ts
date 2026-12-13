import type { prayer as En } from "../en/prayer";

export const prayer: typeof En = {
  pcommon: { decrease: "کم کریں", increase: "زیادہ کریں", minutesShort: "{{n}} منٹ", done: "مکمل", enabled: "آن", disabled: "آف", change: "تبدیل کریں", search: "تلاش" },
  prayerTimes: {
    title: "نماز کے اوقات", next: "اگلی نماز", in: "باقی", now: "ابھی", sunrise: "طلوعِ آفتاب", sunriseNote: "فرض نماز نہیں", today: "آج",
    calcMethod: "حساب کا طریقہ", asrMethod: "عصر کا حساب", viewAll: "تمام اوقات", setupTitle: "اپنے مقام کے نماز کے اوقات دیکھیں",
    setupBody: "اپنا مقام ایک بار منتخب کریں، ہم درست اوقات نکالیں گے اور یاد دہانی بھی کر سکیں گے۔", detect: "میرا مقام استعمال کریں", chooseCity: "شہر منتخب کریں",
    loadError: "نماز کے اوقات لوڈ نہیں ہو سکے۔", offlineNote: "محفوظ شدہ اوقات دکھائے جا رہے ہیں۔ تازہ کرنے کے لیے انٹرنیٹ جوڑیں۔", ended: "اوقات تازہ ہو رہے ہیں…", prayerTimesFor: "{{date}} کے اوقات", reminders: "یاد دہانیاں",
  },
  prayerSettings: {
    title: "حساب", intro: "وہ طریقہ منتخب کریں جو آپ کی مقامی کمیونٹی یا علماء استعمال کرتے ہیں۔ یقین نہ ہو تو ڈیفالٹ ٹھیک ہے۔",
    methodTitle: "حساب کا طریقہ", madhabTitle: "عصر کا حساب", madhabHint: "صرف عصر کا وقت بدلتا ہے، باقی نمازیں متاثر نہیں ہوتیں۔",
    methods: {
      MUSLIM_WORLD_LEAGUE: "مسلم ورلڈ لیگ", EGYPTIAN: "مصری جنرل اتھارٹی آف سروے", KARACHI: "جامعہ علومِ اسلامیہ، کراچی", UMM_AL_QURA: "جامعہ ام القریٰ، مکہ مکرمہ",
      DUBAI: "دبئی", MOONSIGHTING_COMMITTEE: "مون سائٹنگ کمیٹی", NORTH_AMERICA: "ISNA (شمالی امریکہ)", KUWAIT: "کویت", QATAR: "قطر", SINGAPORE: "سنگاپور", TURKEY: "ترکی (دیانت)", TEHRAN: "تہران (انسٹی ٹیوٹ آف جیوفزکس)",
    },
    methodHints: {
      MUSLIM_WORLD_LEAGUE: "یورپ، مشرقِ بعید، امریکہ کے کچھ حصے", EGYPTIAN: "افریقہ، شام، لبنان، ملائیشیا", KARACHI: "پاکستان، بھارت، بنگلہ دیش، افغانستان", UMM_AL_QURA: "جزیرہ نما عرب",
      DUBAI: "متحدہ عرب امارات", MOONSIGHTING_COMMITTEE: "اونچے عرض بلد کے لیے موزوں", NORTH_AMERICA: "امریکہ اور کینیڈا", KUWAIT: "کویت", QATAR: "قطر", SINGAPORE: "سنگاپور، ملائیشیا، انڈونیشیا", TURKEY: "ترکی", TEHRAN: "ایران اور بعض شیعہ کمیونٹیز",
    },
    madhabs: { SHAFI: "معیاری (شافعی، مالکی، حنبلی)", HANAFI: "حنفی" },
    madhabHints: { SHAFI: "عصر تب شروع ہوتی ہے جب سایہ چیز کے برابر ہو جائے۔", HANAFI: "عصر تب شروع ہوتی ہے جب سایہ چیز سے دوگنا ہو جائے۔" },
    advanced: "اضافی ایڈجسٹمنٹ", advancedHint: "اکثر لوگوں کو ضرورت نہیں پڑتی۔ صرف تب استعمال کریں جب آپ کی مسجد کے اوقات مختلف ہوں۔",
    adjustments: "ہر نماز کے منٹ", adjustmentsHint: "مقامی ٹائم ٹیبل سے ملانے کے لیے منٹ کم یا زیادہ کریں۔",
    fajrAngle: "فجر کا زاویہ", ishaAngle: "عشاء کا زاویہ", ishaInterval: "مغرب کے بعد عشاء", default: "ڈیفالٹ: {{value}}", usingDefault: "طریقے کا ڈیفالٹ", reset: "طریقے کے ڈیفالٹ پر لوٹیں", degrees: "{{n}}°", saved: "محفوظ ہو گیا",
  },
  location: {
    title: "مقام", current: "منتخب مقام", none: "کوئی مقام منتخب نہیں", mode: "مقام کا طریقہ", auto: "خودکار", autoHint: "آپ کے کہنے پر ایک بار ڈیوائس کا مقام لیتا ہے۔ پس منظر میں کبھی ٹریک نہیں کرتا۔",
    manual: "دستی", manualHint: "اپنا شہر خود چنیں۔ مقام کی اجازت درکار نہیں۔", detect: "میرا مقام معلوم کریں", retry: "دوبارہ کوشش کریں", detecting: "آپ کا مقام تلاش ہو رہا ہے…", update: "مقام اپڈیٹ کریں", changeCity: "شہر تبدیل کریں",
    lastUpdated: "آخری اپڈیٹ", timezone: "ٹائم زون", coordinates: "کوآرڈینیٹس", deniedTitle: "مقام کی اجازت بند ہے", deniedBody: "اپنا مقام معلوم کرنے کے لیے رسائی دیں، یا شہر دستی طور پر چنیں۔",
    blockedBody: "مقام تک رسائی بلاک ہے۔ سسٹم سیٹنگز میں آن کریں، یا شہر دستی طور پر چنیں۔", servicesOff: "اپنے ڈیوائس کی لوکیشن سروس آن کریں اور دوبارہ کوشش کریں۔", failed: "ہم آپ کا مقام حاصل نہیں کر سکے۔ دوبارہ کوشش کریں یا شہر چنیں۔",
    openSettings: "سیٹنگز کھولیں", useManual: "اس کے بجائے شہر چنیں", saved: "مقام اپڈیٹ ہو گیا", unnamed: "آپ کا مقام", searchTitle: "اپنا شہر چنیں", country: "ملک", allCountries: "تمام ممالک",
    searchCountry: "ملک تلاش کریں", cityLabel: "شہر یا قصبہ", cityPlaceholder: "شہر کا نام لکھنا شروع کریں", typeMore: "تلاش کے لیے کم از کم 2 حروف لکھیں۔", noResults: "کوئی شہر نہیں ملا۔ ہجے دیکھیں یا دوسرا ملک آزمائیں۔",
    searchError: "تلاش ابھی دستیاب نہیں۔ دوبارہ کوشش کریں۔", pickCountry: "ملک چنیں",
  },
  notifications: {
    title: "اطلاعات", permissionOn: "اطلاعات آن ہیں", permissionOnBody: "نماز کے الرٹس اور یاد دہانیاں بروقت ملیں گی۔", permissionOff: "اطلاعات بند ہیں",
    permissionOffBody: "انہیں آن کریں تاکہ نماز کے الرٹس اور یاد دہانیاں آپ تک پہنچ سکیں۔ تب تک کچھ شیڈول نہیں ہوگا۔", permissionBlocked: "اس ایپ کے لیے اطلاعات بلاک ہیں۔ سسٹم سیٹنگز میں آن کریں۔",
    allow: "اطلاعات آن کریں", openSettings: "سیٹنگز کھولیں", exactTitle: "بروقت الرٹس", exactBody: "اگر الرٹس دیر سے آئیں تو سسٹم سیٹنگز میں اس ایپ کو «الارمز اور ریمائنڈرز» کی اجازت دیں۔",
    prayerSection: "نماز کے الرٹس", prayerSectionHint: "منتخب کریں کہ کن نمازوں پر اور کب اطلاع ملے۔", atTime: "نماز کے وقت", before: "نماز سے پہلے یاد دہانی", beforeOff: "بند",
    minutesBefore: "{{n}} منٹ پہلے", sound: "آواز", soundOn: "ڈیفالٹ آواز", soundOff: "خاموش", preview: "پیش منظر", previewNow: "{{prayer}} کا وقت", needLocation: "پہلے اپنا مقام طے کریں تاکہ الرٹس آپ کے اوقات سے ملیں۔",
    setLocation: "مقام طے کریں", remindersSection: "آپ کی یاد دہانیاں", openReminders: "یاد دہانیاں منظم کریں", next: "اگلی: {{title}} · {{when}}",
    scheduleNote: "الرٹس اس ڈیوائس پر اگلے دو ہفتوں کے لیے شیڈول ہوتے ہیں اور ایپ کھولنے پر خودکار تازہ ہو جاتے ہیں۔", sendTest: "ٹیسٹ اطلاع بھیجیں", testSent: "چند سیکنڈ میں ایک ٹیسٹ اطلاع آئے گی۔",
  },
  notif: {
    channels: { prayer: "نماز کے الرٹس", prayerSilent: "نماز کے الرٹس (خاموش)", reminders: "یاد دہانیاں" },
    prayerNow: "{{prayer}} کا وقت", prayerNowBody: "نماز کا وقت ہو گیا ہے۔", prayerNowCity: "{{city}} میں نماز کا وقت ہو گیا ہے۔", prayerSoon: "{{prayer}} میں {{minutes}} منٹ", prayerSoonBody: "{{prayer}} کے لیے تیار ہو جائیں۔",
    reminderBody: { DHIKR: "آپ کے ذکر کا وقت۔", ADHKAR: "آپ کے اذکار کا وقت۔", HABIT: "آپ کی روزانہ عادت کا وقت۔", CUSTOM: "ایک نرم یاد دہانی۔" }, test: "ٹیسٹ اطلاع", testBody: "اطلاعات کام کر رہی ہیں۔",
  },
  reminders: {
    title: "یاد دہانیاں", add: "یاد دہانی شامل کریں", edit: "یاد دہانی میں ترمیم", emptyTitle: "ابھی کوئی یاد دہانی نہیں", emptyBody: "ذکر، اذکار، روزانہ عادات یا کسی بھی چیز کے لیے یاد دہانیاں شامل کریں۔",
    nextUp: "اگلی یاد دہانی", nextNone: "کوئی آنے والی یاد دہانی نہیں", types: { DHIKR: "ذکر", ADHKAR: "اذکار", HABIT: "روزانہ عادت", CUSTOM: "حسبِ ضرورت" }, typeLabel: "قسم",
    titleLabel: "عنوان", titlePlaceholder: "مثلاً سورہ کہف پڑھنا", descriptionLabel: "نوٹ (اختیاری)", time: "وقت", hour: "گھنٹہ", minute: "منٹ", repeat: "دہرائیں",
    daily: "روزانہ", weekly: "ہفتہ وار", days: "مخصوص دن", pickDay: "دن چنیں", pickDays: "دن چنیں", everyDay: "روزانہ", weeklyOn: "ہر {{day}}", onDays: "{{days}}",
    chooseDhikr: "ذکر", chooseHabit: "عادت", chooseAdhkar: "اذکار کی قسم", targetLabel: "روزانہ ہدف (اختیاری)", targetHint: "صرف آپ کی معلومات کے لیے۔",
    noHabits: "ابھی کوئی عادت نہیں۔ پہلے روزانہ عادات میں ایک شامل کریں، یا حسبِ ضرورت یاد دہانی استعمال کریں۔", selectOne: "براہِ کرم ایک منتخب کریں۔", titleRequired: "عنوان لکھیں۔", daysRequired: "کم از کم ایک دن چنیں۔",
    save: "یاد دہانی محفوظ کریں", delete: "یاد دہانی حذف کریں", deleteTitle: "یہ یاد دہانی حذف کریں؟", deleteBody: "یہ آپ کو مزید اطلاع نہیں دے گی۔", savedPermissionOff: "محفوظ ہو گیا، لیکن اطلاعات بند ہیں اس لیے یہ یاد دہانی ابھی الرٹ نہیں کر سکتی۔",
    enable: "فعال کریں", zoneNote: "اوقات آپ کے منتخب مقام ({{zone}}) کے مطابق ہیں۔", linked: "منسلک: {{name}}",
    weekdaysShort: { 1: "پیر", 2: "منگل", 3: "بدھ", 4: "جمعرات", 5: "جمعہ", 6: "ہفتہ", 7: "اتوار" },
    weekdaysLong: { 1: "پیر", 2: "منگل", 3: "بدھ", 4: "جمعرات", 5: "جمعہ", 6: "ہفتہ", 7: "اتوار" },
  },
  perr: {
    LOCATION_REQUIRED: "نماز کے اوقات دیکھنے کے لیے اپنا مقام طے کریں۔", GEOCODER_UNAVAILABLE: "مقام کی تلاش ابھی دستیاب نہیں۔ کچھ دیر بعد کوشش کریں۔", REMINDER_LIMIT: "آپ یاد دہانیوں کی زیادہ سے زیادہ حد تک پہنچ گئے ہیں۔",
    REMINDER_DAYS_INVALID: "اس یاد دہانی کے دن چنیں۔", LOCATION_INVALID: "یہ مقام استعمال نہیں ہو سکا۔",
  },
  settingsHub: { prayerSection: "نماز اور یاد دہانیاں", prayerTimes: "نماز کے اوقات اور حساب", location: "مقام", notifications: "نماز کی اطلاعات", reminders: "یاد دہانیاں", viewTimes: "اوقات دیکھیں" },
};
