import type { prayer as En } from "../en/prayer";

export const prayer: typeof En = {
  pcommon: { decrease: "إنقاص", increase: "زيادة", minutesShort: "{{n}} د", done: "تم", enabled: "مفعّل", disabled: "متوقف", change: "تغيير", search: "بحث" },
  prayerTimes: {
    title: "مواقيت الصلاة", next: "الصلاة القادمة", in: "بعد", now: "الآن", sunrise: "الشروق", sunriseNote: "ليست من الصلوات المفروضة", today: "اليوم",
    calcMethod: "طريقة الحساب", asrMethod: "حساب العصر", viewAll: "كل المواقيت", setupTitle: "اعرف مواقيت الصلاة في مكانك",
    setupBody: "اختر موقعك مرة واحدة لنحسب لك المواقيت بدقة ونذكّرك بها.", detect: "استخدم موقعي", chooseCity: "اختر مدينة",
    loadError: "تعذّر تحميل المواقيت.", offlineNote: "نعرض المواقيت المحفوظة. أعد الاتصال للتحديث.", ended: "جارٍ تحديث المواقيت…", prayerTimesFor: "مواقيت {{date}}", reminders: "التذكيرات",
  },
  prayerSettings: {
    title: "الحساب", intro: "اختر الطريقة التي يعتمدها مجتمعك أو علماؤك. إن لم تكن متأكدًا فالافتراضية بداية جيدة.",
    methodTitle: "طريقة الحساب", madhabTitle: "حساب العصر", madhabHint: "يغيّر وقت العصر فقط، ولا يؤثر في بقية الصلوات.",
    methods: {
      MUSLIM_WORLD_LEAGUE: "رابطة العالم الإسلامي", EGYPTIAN: "الهيئة المصرية العامة للمساحة", KARACHI: "جامعة العلوم الإسلامية، كراتشي", UMM_AL_QURA: "جامعة أم القرى، مكة المكرمة",
      DUBAI: "دبي", MOONSIGHTING_COMMITTEE: "لجنة رؤية الهلال", NORTH_AMERICA: "ISNA (أمريكا الشمالية)", KUWAIT: "الكويت", QATAR: "قطر", SINGAPORE: "سنغافورة", TURKEY: "تركيا (ديانت)", TEHRAN: "طهران (معهد الجيوفيزياء)",
    },
    methodHints: {
      MUSLIM_WORLD_LEAGUE: "أوروبا والشرق الأقصى وأجزاء من أمريكا", EGYPTIAN: "أفريقيا وسوريا ولبنان وماليزيا", KARACHI: "باكستان والهند وبنغلاديش وأفغانستان", UMM_AL_QURA: "شبه الجزيرة العربية",
      DUBAI: "الإمارات العربية المتحدة", MOONSIGHTING_COMMITTEE: "مناسبة لخطوط العرض العالية", NORTH_AMERICA: "الولايات المتحدة وكندا", KUWAIT: "الكويت", QATAR: "قطر", SINGAPORE: "سنغافورة وماليزيا وإندونيسيا", TURKEY: "تركيا", TEHRAN: "إيران وبعض المجتمعات الشيعية",
    },
    madhabs: { SHAFI: "القياسي (شافعي، مالكي، حنبلي)", HANAFI: "حنفي" },
    madhabHints: { SHAFI: "يبدأ العصر حين يصبح ظل الشيء مثله.", HANAFI: "يبدأ العصر حين يصبح ظل الشيء مثليه." },
    advanced: "تعديلات متقدمة", advancedHint: "لا يحتاجها أغلب الناس. استخدمها فقط إذا اختلفت مواقيت مسجدك.",
    adjustments: "دقائق لكل صلاة", adjustmentsHint: "أضف دقائق أو اطرحها لتطابق جدول منطقتك.",
    fajrAngle: "زاوية الفجر", ishaAngle: "زاوية العشاء", ishaInterval: "العشاء بعد المغرب", default: "الافتراضي: {{value}}", usingDefault: "الافتراضي للطريقة", reset: "العودة لإعدادات الطريقة", degrees: "{{n}}°", saved: "تم الحفظ",
  },
  location: {
    title: "الموقع", current: "الموقع المحدد", none: "لم يتم اختيار موقع", mode: "نمط الموقع", auto: "تلقائي", autoHint: "يستخدم موقع جهازك مرة واحدة عند طلبك، ولا يتتبعك في الخلفية.",
    manual: "يدوي", manualHint: "اختر مدينتك بنفسك دون الحاجة إلى إذن الموقع.", detect: "حدّد موقعي", retry: "حاول مرة أخرى", detecting: "جارٍ تحديد موقعك…", update: "تحديث الموقع", changeCity: "تغيير المدينة",
    lastUpdated: "آخر تحديث", timezone: "المنطقة الزمنية", coordinates: "الإحداثيات", deniedTitle: "إذن الموقع متوقف", deniedBody: "اسمح بالوصول إلى الموقع لتحديد مكانك، أو اختر مدينتك يدويًا.",
    blockedBody: "الوصول إلى الموقع محظور. فعّله من إعدادات النظام أو اختر مدينتك يدويًا.", servicesOff: "فعّل خدمة الموقع في جهازك ثم حاول مرة أخرى.", failed: "تعذّر تحديد موقعك. حاول مرة أخرى أو اختر مدينة.",
    openSettings: "فتح الإعدادات", useManual: "اختر مدينة بدلًا من ذلك", saved: "تم تحديث الموقع", unnamed: "موقعك", searchTitle: "اختر مدينتك", country: "الدولة", allCountries: "كل الدول",
    searchCountry: "ابحث عن دولة", cityLabel: "المدينة أو البلدة", cityPlaceholder: "ابدأ بكتابة اسم المدينة", typeMore: "اكتب حرفين على الأقل للبحث.", noResults: "لا توجد مدن مطابقة. تحقق من الإملاء أو جرّب دولة أخرى.",
    searchError: "البحث غير متاح حاليًا. حاول مرة أخرى.", pickCountry: "اختر دولة",
  },
  notifications: {
    title: "الإشعارات", permissionOn: "الإشعارات مفعّلة", permissionOnBody: "ستصلك تنبيهات الصلاة والتذكيرات في وقتها.", permissionOff: "الإشعارات متوقفة",
    permissionOffBody: "فعّلها لتصلك تنبيهات الصلاة والتذكيرات. لن يُجدوَل أي شيء قبل ذلك.", permissionBlocked: "الإشعارات محظورة لهذا التطبيق. فعّلها من إعدادات النظام.",
    allow: "تفعيل الإشعارات", openSettings: "فتح الإعدادات", exactTitle: "تنبيهات في الوقت المحدد", exactBody: "إذا تأخرت التنبيهات فاسمح بـ «المنبهات والتذكيرات» لهذا التطبيق في إعدادات النظام.",
    prayerSection: "تنبيهات الصلاة", prayerSectionHint: "اختر الصلوات التي تريد تنبيهها ووقت التنبيه.", atTime: "عند وقت الصلاة", before: "تذكير قبل الصلاة", beforeOff: "إيقاف",
    minutesBefore: "قبل {{n}} دقيقة", sound: "الصوت", soundOn: "الصوت الافتراضي", soundOff: "صامت", preview: "معاينة", previewNow: "وقت {{prayer}}", needLocation: "حدّد موقعك أولًا لتطابق التنبيهات مواقيتك.",
    setLocation: "تحديد الموقع", remindersSection: "تذكيراتك", openReminders: "إدارة التذكيرات", next: "التالي: {{title}} · {{when}}",
    scheduleNote: "تُجدوَل التنبيهات على هذا الجهاز للأسبوعين القادمين، وتتجدد تلقائيًا عند فتح التطبيق.", sendTest: "إرسال إشعار تجريبي", testSent: "سيصلك إشعار تجريبي خلال ثوانٍ.",
  },
  notif: {
    channels: { prayer: "تنبيهات الصلاة", prayerSilent: "تنبيهات الصلاة (صامتة)", reminders: "التذكيرات" },
    prayerNow: "حان وقت {{prayer}}", prayerNowBody: "حان وقت الصلاة.", prayerNowCity: "حان وقت الصلاة في {{city}}.", prayerSoon: "{{prayer}} بعد {{minutes}} د", prayerSoonBody: "استعد لصلاة {{prayer}}.",
    reminderBody: { DHIKR: "حان وقت ذكرك.", ADHKAR: "حان وقت أذكارك.", HABIT: "حان وقت عادتك اليومية.", CUSTOM: "تذكير لطيف." }, test: "إشعار تجريبي", testBody: "الإشعارات تعمل.",
  },
  reminders: {
    title: "التذكيرات", add: "إضافة تذكير", edit: "تعديل التذكير", emptyTitle: "لا توجد تذكيرات بعد", emptyBody: "أضف تذكيرات للذكر والأذكار وعاداتك اليومية أو أي شيء تريد تذكّره.",
    nextUp: "التذكير القادم", nextNone: "لا توجد تذكيرات قادمة", types: { DHIKR: "ذكر", ADHKAR: "أذكار", HABIT: "عادة يومية", CUSTOM: "مخصص" }, typeLabel: "النوع",
    titleLabel: "العنوان", titlePlaceholder: "مثال: قراءة سورة الكهف", descriptionLabel: "ملاحظة (اختياري)", time: "الوقت", hour: "الساعة", minute: "الدقيقة", repeat: "التكرار",
    daily: "كل يوم", weekly: "أسبوعيًا", days: "أيام محددة", pickDay: "اختر يومًا", pickDays: "اختر الأيام", everyDay: "كل يوم", weeklyOn: "كل {{day}}", onDays: "{{days}}",
    chooseDhikr: "الذكر", chooseHabit: "العادة", chooseAdhkar: "فئة الأذكار", targetLabel: "الهدف اليومي (اختياري)", targetHint: "للاطلاع الشخصي فقط.",
    noHabits: "ليست لديك عادات بعد. أضف واحدة في العادات اليومية أولًا، أو استخدم تذكيرًا مخصصًا.", selectOne: "يرجى اختيار واحد.", titleRequired: "أدخل عنوانًا.", daysRequired: "اختر يومًا واحدًا على الأقل.",
    save: "حفظ التذكير", delete: "حذف التذكير", deleteTitle: "حذف هذا التذكير؟", deleteBody: "لن ينبهك بعد الآن.", savedPermissionOff: "تم الحفظ، لكن الإشعارات متوقفة فلن يتمكن التذكير من تنبيهك بعد.",
    enable: "تفعيل", zoneNote: "الأوقات تتبع موقعك المحدد ({{zone}}).", linked: "مرتبط: {{name}}",
    weekdaysShort: { 1: "إثن", 2: "ثلا", 3: "أرب", 4: "خمي", 5: "جمع", 6: "سبت", 7: "أحد" },
    weekdaysLong: { 1: "الإثنين", 2: "الثلاثاء", 3: "الأربعاء", 4: "الخميس", 5: "الجمعة", 6: "السبت", 7: "الأحد" },
  },
  perr: {
    LOCATION_REQUIRED: "حدّد موقعك لعرض مواقيت الصلاة.", GEOCODER_UNAVAILABLE: "البحث عن المواقع غير متاح حاليًا. حاول بعد قليل.", REMINDER_LIMIT: "وصلت إلى الحد الأقصى من التذكيرات.",
    REMINDER_DAYS_INVALID: "اختر أيام هذا التذكير.", LOCATION_INVALID: "تعذّر استخدام هذا الموقع.",
  },
  settingsHub: { prayerSection: "الصلاة والتذكيرات", prayerTimes: "مواقيت الصلاة والحساب", location: "الموقع", notifications: "إشعارات الصلاة", reminders: "التذكيرات", viewTimes: "عرض المواقيت" },
};
