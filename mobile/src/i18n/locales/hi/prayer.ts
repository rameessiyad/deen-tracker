import type { prayer as En } from "../en/prayer";

export const prayer: typeof En = {
  pcommon: { decrease: "घटाएँ", increase: "बढ़ाएँ", minutesShort: "{{n}} मिनट", done: "हो गया", enabled: "चालू", disabled: "बंद", change: "बदलें", search: "खोजें" },
  prayerTimes: {
    title: "नमाज़ के समय", next: "अगली नमाज़", in: "शेष", now: "अभी", sunrise: "सूर्योदय", sunriseNote: "फ़र्ज़ नमाज़ नहीं", today: "आज",
    calcMethod: "गणना विधि", asrMethod: "असर की गणना", viewAll: "सभी समय", setupTitle: "अपनी जगह के नमाज़ के समय देखें",
    setupBody: "अपनी लोकेशन एक बार चुनें। हम सही समय निकालेंगे और याद भी दिला सकेंगे।", detect: "मेरी लोकेशन इस्तेमाल करें", chooseCity: "शहर चुनें",
    loadError: "नमाज़ के समय लोड नहीं हो सके।", offlineNote: "सहेजे हुए समय दिख रहे हैं। ताज़ा करने के लिए इंटरनेट जोड़ें।", ended: "समय अपडेट हो रहे हैं…", prayerTimesFor: "{{date}} के समय", reminders: "रिमाइंडर",
  },
  prayerSettings: {
    title: "गणना", intro: "वह विधि चुनें जो आपके स्थानीय समुदाय या उलमा अपनाते हैं। पक्का न हो तो डिफ़ॉल्ट ठीक है।",
    methodTitle: "गणना विधि", madhabTitle: "असर की गणना", madhabHint: "केवल असर का समय बदलता है। बाकी नमाज़ें प्रभावित नहीं होतीं।",
    methods: {
      MUSLIM_WORLD_LEAGUE: "मुस्लिम वर्ल्ड लीग", EGYPTIAN: "इजिप्शियन जनरल अथॉरिटी ऑफ़ सर्वे", KARACHI: "यूनिवर्सिटी ऑफ़ इस्लामिक साइंसेज़, कराची", UMM_AL_QURA: "उम्म अल-क़ुरा यूनिवर्सिटी, मक्का",
      DUBAI: "दुबई", MOONSIGHTING_COMMITTEE: "मूनसाइटिंग कमेटी", NORTH_AMERICA: "ISNA (उत्तरी अमेरिका)", KUWAIT: "कुवैत", QATAR: "क़तर", SINGAPORE: "सिंगापुर", TURKEY: "तुर्की (दियानत)", TEHRAN: "तेहरान (जियोफ़िज़िक्स इंस्टीट्यूट)",
    },
    methodHints: {
      MUSLIM_WORLD_LEAGUE: "यूरोप, सुदूर पूर्व, अमेरिका के कुछ हिस्से", EGYPTIAN: "अफ़्रीका, सीरिया, लेबनान, मलेशिया", KARACHI: "पाकिस्तान, भारत, बांग्लादेश, अफ़ग़ानिस्तान", UMM_AL_QURA: "अरब प्रायद्वीप",
      DUBAI: "संयुक्त अरब अमीरात", MOONSIGHTING_COMMITTEE: "ऊँचे अक्षांशों के लिए उपयुक्त", NORTH_AMERICA: "अमेरिका और कनाडा", KUWAIT: "कुवैत", QATAR: "क़तर", SINGAPORE: "सिंगापुर, मलेशिया, इंडोनेशिया", TURKEY: "तुर्की", TEHRAN: "ईरान और कुछ शिया समुदाय",
    },
    madhabs: { SHAFI: "मानक (शाफ़िई, मालिकी, हम्बली)", HANAFI: "हनफ़ी" },
    madhabHints: { SHAFI: "असर तब शुरू होती है जब छाया वस्तु की ऊँचाई के बराबर हो।", HANAFI: "असर तब शुरू होती है जब छाया वस्तु की ऊँचाई से दोगुनी हो।" },
    advanced: "उन्नत समायोजन", advancedHint: "अधिकतर लोगों को इनकी ज़रूरत नहीं पड़ती। केवल तब इस्तेमाल करें जब आपकी मस्जिद के समय अलग हों।",
    adjustments: "हर नमाज़ के मिनट", adjustmentsHint: "स्थानीय समय-सारणी से मिलाने के लिए मिनट जोड़ें या घटाएँ।",
    fajrAngle: "फ़ज्र का कोण", ishaAngle: "इशा का कोण", ishaInterval: "मग़रिब के बाद इशा", default: "डिफ़ॉल्ट: {{value}}", usingDefault: "विधि का डिफ़ॉल्ट", reset: "विधि के डिफ़ॉल्ट पर लौटें", degrees: "{{n}}°", saved: "सहेजा गया",
  },
  location: {
    title: "लोकेशन", current: "चुनी हुई लोकेशन", none: "कोई लोकेशन नहीं चुनी गई", mode: "लोकेशन का तरीका", auto: "स्वचालित", autoHint: "आपके कहने पर एक बार डिवाइस की लोकेशन लेता है। बैकग्राउंड में कभी ट्रैक नहीं करता।",
    manual: "मैन्युअल", manualHint: "शहर खुद चुनें। लोकेशन अनुमति की ज़रूरत नहीं।", detect: "मेरी लोकेशन पता करें", retry: "फिर कोशिश करें", detecting: "आपकी लोकेशन खोजी जा रही है…", update: "लोकेशन अपडेट करें", changeCity: "शहर बदलें",
    lastUpdated: "आख़िरी अपडेट", timezone: "टाइम ज़ोन", coordinates: "निर्देशांक", deniedTitle: "लोकेशन अनुमति बंद है", deniedBody: "अपनी जगह पता करने के लिए लोकेशन की अनुमति दें, या शहर खुद चुनें।",
    blockedBody: "लोकेशन एक्सेस अवरुद्ध है। सिस्टम सेटिंग्स में चालू करें, या शहर खुद चुनें।", servicesOff: "अपने डिवाइस की लोकेशन सेवा चालू करें और फिर कोशिश करें।", failed: "हम आपकी लोकेशन नहीं पा सके। फिर कोशिश करें या शहर चुनें।",
    openSettings: "सेटिंग्स खोलें", useManual: "इसके बजाय शहर चुनें", saved: "लोकेशन अपडेट हो गई", unnamed: "आपकी लोकेशन", searchTitle: "अपना शहर चुनें", country: "देश", allCountries: "सभी देश",
    searchCountry: "देश खोजें", cityLabel: "शहर या कस्बा", cityPlaceholder: "शहर का नाम लिखना शुरू करें", typeMore: "खोजने के लिए कम से कम 2 अक्षर लिखें।", noResults: "कोई शहर नहीं मिला। वर्तनी जाँचें या कोई और देश आज़माएँ।",
    searchError: "खोज अभी उपलब्ध नहीं है। फिर कोशिश करें।", pickCountry: "देश चुनें",
  },
  notifications: {
    title: "सूचनाएँ", permissionOn: "सूचनाएँ चालू हैं", permissionOnBody: "नमाज़ अलर्ट और रिमाइंडर समय पर मिलेंगे।", permissionOff: "सूचनाएँ बंद हैं",
    permissionOffBody: "इन्हें चालू करें ताकि नमाज़ अलर्ट और रिमाइंडर आप तक पहुँचें। तब तक कुछ शेड्यूल नहीं होगा।", permissionBlocked: "इस ऐप की सूचनाएँ अवरुद्ध हैं। सिस्टम सेटिंग्स में चालू करें।",
    allow: "सूचनाएँ चालू करें", openSettings: "सेटिंग्स खोलें", exactTitle: "सही समय पर अलर्ट", exactBody: "अगर अलर्ट देर से आएँ तो सिस्टम सेटिंग्स में इस ऐप को “अलार्म और रिमाइंडर” की अनुमति दें।",
    prayerSection: "नमाज़ अलर्ट", prayerSectionHint: "चुनें कि किन नमाज़ों पर और कब सूचना मिले।", atTime: "नमाज़ के समय", before: "पहले रिमाइंडर", beforeOff: "बंद",
    minutesBefore: "{{n}} मिनट पहले", sound: "आवाज़", soundOn: "डिफ़ॉल्ट आवाज़", soundOff: "मौन", preview: "पूर्वावलोकन", previewNow: "{{prayer}} का समय", needLocation: "पहले अपनी लोकेशन तय करें ताकि अलर्ट आपके समय से मेल खाएँ।",
    setLocation: "लोकेशन तय करें", remindersSection: "आपके रिमाइंडर", openReminders: "रिमाइंडर प्रबंधित करें", next: "अगला: {{title}} · {{when}}",
    scheduleNote: "अलर्ट इस डिवाइस पर अगले दो हफ़्तों के लिए शेड्यूल होते हैं और ऐप खोलने पर अपने-आप ताज़ा हो जाते हैं।", sendTest: "टेस्ट सूचना भेजें", testSent: "कुछ सेकंड में एक टेस्ट सूचना आएगी।",
  },
  notif: {
    channels: { prayer: "नमाज़ अलर्ट", prayerSilent: "नमाज़ अलर्ट (मौन)", reminders: "रिमाइंडर" },
    prayerNow: "{{prayer}} का समय", prayerNowBody: "नमाज़ का समय हो गया है।", prayerNowCity: "{{city}} में नमाज़ का समय हो गया है।", prayerSoon: "{{prayer}} में {{minutes}} मिनट", prayerSoonBody: "{{prayer}} के लिए तैयार हो जाएँ।",
    reminderBody: { DHIKR: "आपके ज़िक्र का समय।", ADHKAR: "आपके अज़कार का समय।", HABIT: "आपकी रोज़ की आदत का समय।", CUSTOM: "एक हल्की-सी याद दिहानी।" }, test: "टेस्ट सूचना", testBody: "सूचनाएँ काम कर रही हैं।",
  },
  reminders: {
    title: "रिमाइंडर", add: "रिमाइंडर जोड़ें", edit: "रिमाइंडर बदलें", emptyTitle: "अभी कोई रिमाइंडर नहीं", emptyBody: "ज़िक्र, अज़कार, रोज़ की आदतों या किसी भी बात के लिए रिमाइंडर जोड़ें।",
    nextUp: "अगला रिमाइंडर", nextNone: "कोई आने वाला रिमाइंडर नहीं", types: { DHIKR: "ज़िक्र", ADHKAR: "अज़कार", HABIT: "रोज़ की आदत", CUSTOM: "अन्य" }, typeLabel: "प्रकार",
    titleLabel: "शीर्षक", titlePlaceholder: "जैसे सूरह अल-कहफ़ पढ़ना", descriptionLabel: "नोट (वैकल्पिक)", time: "समय", hour: "घंटा", minute: "मिनट", repeat: "दोहराव",
    daily: "रोज़", weekly: "साप्ताहिक", days: "चुने हुए दिन", pickDay: "एक दिन चुनें", pickDays: "दिन चुनें", everyDay: "हर दिन", weeklyOn: "हर {{day}}", onDays: "{{days}}",
    chooseDhikr: "ज़िक्र", chooseHabit: "आदत", chooseAdhkar: "अज़कार श्रेणी", targetLabel: "दैनिक लक्ष्य (वैकल्पिक)", targetHint: "केवल आपकी जानकारी के लिए।",
    noHabits: "अभी कोई आदत नहीं है। पहले रोज़ की आदतों में एक जोड़ें, या अन्य रिमाइंडर इस्तेमाल करें।", selectOne: "कृपया एक चुनें।", titleRequired: "शीर्षक लिखें।", daysRequired: "कम से कम एक दिन चुनें।",
    save: "रिमाइंडर सहेजें", delete: "रिमाइंडर हटाएँ", deleteTitle: "यह रिमाइंडर हटाएँ?", deleteBody: "यह आपको अब सूचित नहीं करेगा।", savedPermissionOff: "सहेज लिया, लेकिन सूचनाएँ बंद हैं इसलिए यह रिमाइंडर अभी अलर्ट नहीं कर सकता।",
    enable: "चालू करें", zoneNote: "समय आपकी चुनी हुई लोकेशन ({{zone}}) के अनुसार हैं।", linked: "जुड़ा हुआ: {{name}}",
    weekdaysShort: { 1: "सोम", 2: "मंगल", 3: "बुध", 4: "गुरु", 5: "शुक्र", 6: "शनि", 7: "रवि" },
    weekdaysLong: { 1: "सोमवार", 2: "मंगलवार", 3: "बुधवार", 4: "गुरुवार", 5: "शुक्रवार", 6: "शनिवार", 7: "रविवार" },
  },
  perr: {
    LOCATION_REQUIRED: "नमाज़ के समय देखने के लिए अपनी लोकेशन तय करें।", GEOCODER_UNAVAILABLE: "लोकेशन खोज अभी उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।", REMINDER_LIMIT: "आप रिमाइंडर की अधिकतम सीमा तक पहुँच गए हैं।",
    REMINDER_DAYS_INVALID: "इस रिमाइंडर के दिन चुनें।", LOCATION_INVALID: "यह लोकेशन इस्तेमाल नहीं हो सकी।",
  },
  settingsHub: { prayerSection: "नमाज़ और रिमाइंडर", prayerTimes: "नमाज़ के समय और गणना", location: "लोकेशन", notifications: "नमाज़ सूचनाएँ", reminders: "रिमाइंडर", viewTimes: "समय देखें" },
};
