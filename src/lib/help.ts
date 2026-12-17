/** "How this page works" content shown by the ⓘ button on each module. */
export type HelpTopic =
  | "dashboard"
  | "animals"
  | "animalForm"
  | "animalDetail"
  | "quickAdd"
  | "milk"
  | "finance"
  | "reminders"
  | "health"
  | "breeding"
  | "alerts"
  | "settings";

type HelpEntry = { intro: string; points: string[] };

export const HELP: Record<"en" | "ur", Record<HelpTopic, HelpEntry>> = {
  en: {
    dashboard: {
      intro: "Your farm at a glance for today.",
      points: [
        "Today, Tomorrow and Next 7 days list the reminders still to ring. Past ones have expired and are in Reminders → History.",
        "The three cards show open tasks, active animals by species and today's milk compared with yesterday.",
        "The milk chart shows total litres per day for the last week. Use the ⟳ button in the top bar to refresh.",
      ],
    },
    animals: {
      intro: "Every animal on the farm.",
      points: [
        "Each card shows the tag, name, species, breed, gender, status and age.",
        "Search by tag, name or breed, and filter by species and status. Active animals are shown by default.",
        "Tap an animal to open its profile with milk, health, breeding and reminders.",
        "Tags are unique. Animals added offline show “Waiting to sync” until they upload.",
      ],
    },
    animalForm: {
      intro: "Add a new animal or change an existing one.",
      points: [
        "Tag, species and gender are required; everything else is optional.",
        "The tag must be unique. It is checked while you type and the form cannot be saved with a tag already in use.",
        "Choose the mother from your own animals, or type her tag if she is not on the farm.",
        "Species decides the cycle durations used for this animal's follow-up dates.",
      ],
    },
    animalDetail: {
      intro: "Everything about one animal.",
      points: [
        "Profile: birth date, mother, offspring and notes.",
        "Milk chart: morning and evening litres over recent weeks, with the average.",
        "Open reminders for this animal, plus completed ones underneath.",
        "Health and breeding history in date order. Use Log activity to add a new record for this animal.",
      ],
    },
    quickAdd: {
      intro: "One form to record any activity.",
      points: [
        "Choose the activity, the animal and the date, then save.",
        "Suggested follow-up dates are calculated from the species' cycle durations. You can change them before saving.",
        "Before saving you confirm which follow-up reminders to set, e.g. insemination → pregnancy check + expected birth.",
        "Set a reminder: an alert for a future date. It is not added to the animal's history.",
      ],
    },
    milk: {
      intro: "Daily milk records for every milking animal.",
      points: [
        "Pick a date, enter morning and evening litres, and save the day.",
        "Daily totals, the trend and per-animal totals are calculated automatically.",
        "When a day's total falls well below the animal's recent average, a drop alert is raised. Set the threshold in Alerts.",
        "Only species with Milk turned on in Cycle durations appear here.",
      ],
    },
    finance: {
      intro: "What the farm earns from milk and what it spends.",
      points: [
        "Set the milk price per litre once. Income is worked out on its own from the litres saved in Milk, so you never type income in.",
        "A new price applies from today. Earlier days keep the price they had, so past months don't change.",
        "Add each expense with its type (fodder, feed, medicine…) or write your own type, an amount and a date. Expenses can be added offline.",
        "The chart shows two bars for each day (or month), like a cricket score chart: teal for income, orange for expenses. Where the teal bar is taller the farm made a profit. Tap a bar to read that day or month.",
      ],
    },
    reminders: {
      intro: "Every task on the farm, created automatically or by you.",
      points: [
        "Breeding and health records create reminders automatically (next heat, pregnancy check, birth, next vaccination…).",
        "Active shows reminders ringing today or later; History keeps expired and cancelled ones, with animal and date filters.",
        "Alerts go out a few days before the due date (set in Alerts) through the channels chosen in Settings.",
        "A reminder rings on its date and then expires by itself. Nothing to tick off. For the next time, create a new reminder.",
      ],
    },
    health: {
      intro: "Vaccinations, treatments, checkups and deworming.",
      points: [
        "The top row shows open follow-ups, records this month and money spent this month.",
        "Each record shows the animal, date, medicine, dose, vet and cost.",
        "A record with a next due date or repeat interval creates its reminder automatically.",
        "Use Log care to add a record, or the type chips to filter the list.",
      ],
    },
    breeding: {
      intro: "Heat, insemination, pregnancy checks and births.",
      points: [
        "Heat → next heat is scheduled. Insemination → pregnancy check and expected birth are scheduled.",
        "Not pregnant → the expected birth is cancelled and the next heat is scheduled.",
        "Birth → the birth reminder is closed and you can add the newborn straight away.",
        "Dates come from the species' cycle durations. The top row counts what is coming up.",
      ],
    },
    alerts: {
      intro: "When the app warns you.",
      points: [
        "Reminder days: how many days before a due date alerts are sent, e.g. 3 days and 1 day.",
        "Each open task is alerted once at each of those points. Once its date passes, the reminder expires and moves to History.",
        "Milk drop: an alert when a day's milk is this % below the animal's average for the last few days.",
        "Where alerts are delivered (in-app, push, email) is chosen in Settings.",
      ],
    },
    settings: {
      intro: "Farm details, notifications, exports and your account.",
      points: [
        "Time zone decides what “today” is for reminders and the dashboard.",
        "Notifications: the bell in the app, push to this phone or computer, and a summary email.",
        "Export downloads your records as CSV files that open in Excel, with an optional date range.",
        "Changing the password signs out every other device.",
      ],
    },
  },
  ur: {
    dashboard: {
      intro: "آج کے دن آپ کے فارم کا خلاصہ۔",
      points: [
        "آج، کل اور اگلے 7 دن میں بجنے والی یاد دہانیاں۔ گزری ہوئی ختم ہو کر یاد دہانیاں ← تاریخچہ میں ہیں۔",
        "تین کارڈ زیر التوا کام، فعال جانور اور آج کا دودھ (کل کے مقابلے میں) دکھاتے ہیں۔",
        "دودھ کا چارٹ پچھلے ہفتے کا روزانہ کل دودھ دکھاتا ہے۔ تازہ کرنے کے لیے اوپر ⟳ دبائیں۔",
      ],
    },
    animals: {
      intro: "فارم کے تمام جانور۔",
      points: [
        "ہر کارڈ پر ٹیگ، نام، نسل، جنس، حالت اور عمر دکھائی جاتی ہے۔",
        "ٹیگ، نام یا نسل سے تلاش کریں اور نوع و حالت سے فلٹر کریں۔ پہلے سے فعال جانور دکھائے جاتے ہیں۔",
        "جانور پر ٹیپ کریں تو اس کا دودھ، صحت، افزائش اور یاد دہانیاں کھلیں گی۔",
        "ٹیگ منفرد ہوتا ہے۔ آف لائن شامل جانور اپ لوڈ ہونے تک “مطابقت باقی” دکھاتے ہیں۔",
      ],
    },
    animalForm: {
      intro: "نیا جانور شامل کریں یا موجودہ میں تبدیلی کریں۔",
      points: [
        "ٹیگ، نوع اور جنس لازمی ہیں؛ باقی اختیاری ہے۔",
        "ٹیگ منفرد ہونا چاہیے۔ لکھتے وقت جانچا جاتا ہے اور پہلے سے موجود ٹیگ کے ساتھ محفوظ نہیں ہوتا۔",
        "ماں اپنے جانوروں میں سے چنیں، یا فارم پر نہ ہو تو اس کا ٹیگ لکھیں۔",
        "نوع سے طے ہوتا ہے کہ اس جانور کی اگلی تاریخیں کتنے دن بعد ہوں گی۔",
      ],
    },
    animalDetail: {
      intro: "ایک جانور کی مکمل معلومات۔",
      points: [
        "پروفائل: تاریخ پیدائش، ماں، بچے اور نوٹس۔",
        "دودھ کا چارٹ: حالیہ ہفتوں کا صبح اور شام کا دودھ، اوسط کے ساتھ۔",
        "اس جانور کی آنے والی یاد دہانیاں، اور نیچے ختم شدہ۔",
        "صحت اور افزائش کی تاریخ۔ نیا ریکارڈ شامل کرنے کے لیے سرگرمی درج کریں دبائیں۔",
      ],
    },
    quickAdd: {
      intro: "کوئی بھی سرگرمی درج کرنے کا ایک فارم۔",
      points: [
        "سرگرمی، جانور اور تاریخ چنیں، پھر محفوظ کریں۔",
        "اگلی تجویز کردہ تاریخیں نوع کے دورانیوں سے بنتی ہیں۔ محفوظ کرنے سے پہلے بدل سکتے ہیں۔",
        "محفوظ کرنے پر ریکارڈ اور یاد دہانیاں خود بن جاتی ہیں، مثلاً تخم ریزی → حمل کی جانچ + متوقع پیدائش۔",
        "اپنی یاد دہانی: فارم کا کوئی بھی کام مقررہ تاریخ کے ساتھ، چاہیں تو دہرانے والا۔",
      ],
    },
    milk: {
      intro: "ہر دودھ دینے والے جانور کا روزانہ ریکارڈ۔",
      points: [
        "تاریخ چنیں، صبح اور شام کے لیٹر لکھیں اور دن محفوظ کریں۔",
        "روزانہ کل، رجحان اور ہر جانور کا کل خود حساب ہوتا ہے۔",
        "جب دن کا دودھ جانور کی حالیہ اوسط سے کافی کم ہو تو الرٹ آتا ہے۔ حد الرٹس میں طے کریں۔",
        "صرف وہ انواع یہاں آتی ہیں جن کے لیے دورانیوں میں دودھ آن ہے۔",
      ],
    },
    finance: {
      intro: "فارم کی دودھ سے کمائی اور اس کے اخراجات۔",
      points: [
        "دودھ کی فی لیٹر قیمت ایک بار درج کریں۔ آمدن دودھ میں محفوظ لیٹروں سے خود حساب ہوتی ہے، آمدن لکھنی نہیں پڑتی۔",
        "نئی قیمت آج سے لاگو ہوتی ہے۔ پچھلے دنوں کی قیمت وہی رہتی ہے، اس لیے پچھلے مہینے نہیں بدلتے۔",
        "ہر خرچہ اس کی قسم (چارہ، ونڈا، دوائی…) یا اپنی لکھی قسم، رقم اور تاریخ کے ساتھ درج کریں۔ خرچہ آف لائن بھی درج ہو سکتا ہے۔",
        "گراف میں ہر دن (یا مہینے) کے دو کالم ہیں، کرکٹ اسکور چارٹ کی طرح: سبز آمدن، نارنجی اخراجات۔ جہاں سبز کالم اونچا ہو وہاں منافع ہے۔ کسی دن یا مہینے کو دیکھنے کے لیے کالم پر ٹیپ کریں۔",
      ],
    },
    reminders: {
      intro: "فارم کے تمام کام، خودکار یا آپ کے بنائے ہوئے۔",
      points: [
        "افزائش اور صحت کے ریکارڈ سے یاد دہانیاں خود بنتی ہیں (اگلی ہیٹ، حمل کی جانچ، پیدائش، اگلی ویکسین…)۔",
        "فعال میں آج یا بعد میں بجنے والی؛ تاریخچہ میں ختم شدہ اور منسوخ، جانور اور تاریخ کے فلٹر کے ساتھ۔",
        "الرٹ مقررہ تاریخ سے چند دن پہلے (الرٹس میں طے) ترتیبات میں چنے گئے ذرائع سے جاتے ہیں۔",
        "یاد دہانی اپنی تاریخ پر بجتی ہے اور پھر خود ختم ہو جاتی ہے۔ اگلی بار کے لیے نئی یاد دہانی بنائیں۔",
      ],
    },
    health: {
      intro: "ویکسین، علاج، معائنہ اور کیڑے مار دوا۔",
      points: [
        "اوپر زیر التوا فالو اپ، اس ماہ کے ریکارڈ اور اس ماہ کا خرچ دکھایا جاتا ہے۔",
        "ہر ریکارڈ میں جانور، تاریخ، دوا، مقدار، ڈاکٹر اور خرچ ہوتا ہے۔",
        "اگلی تاریخ یا دہرانے کے وقفے والا ریکارڈ اپنی یاد دہانی خود بناتا ہے۔",
        "نیا ریکارڈ شامل کرنے کے لیے بٹن دبائیں، یا قسم کے بٹنوں سے فلٹر کریں۔",
      ],
    },
    breeding: {
      intro: "ہیٹ، تخم ریزی، حمل کی جانچ اور پیدائش۔",
      points: [
        "ہیٹ → اگلی ہیٹ طے ہوتی ہے۔ تخم ریزی → حمل کی جانچ اور متوقع پیدائش طے ہوتی ہیں۔",
        "حاملہ نہیں → متوقع پیدائش منسوخ اور اگلی ہیٹ طے ہوتی ہے۔",
        "پیدائش → پیدائش کی یاد دہانی بند ہوتی ہے اور آپ فوراً نومولود شامل کر سکتے ہیں۔",
        "تاریخیں نوع کے دورانیوں سے بنتی ہیں۔ اوپر آنے والی چیزوں کی گنتی ہے۔",
      ],
    },
    alerts: {
      intro: "ایپ آپ کو کب خبردار کرتی ہے۔",
      points: [
        "یاد دہانی کے دن: مقررہ تاریخ سے کتنے دن پہلے الرٹ بھیجا جائے، مثلاً 3 دن اور 1 دن۔",
        "ہر زیر التوا کام کا ہر مرحلے پر ایک بار الرٹ آتا ہے۔ تاریخ گزرنے پر یاد دہانی ختم ہو کر تاریخچہ میں چلی جاتی ہے۔",
        "دودھ میں کمی: جب دن کا دودھ پچھلے چند دنوں کی اوسط سے اتنے % کم ہو تو الرٹ۔",
        "الرٹ کہاں جائیں (ایپ، پُش، ای میل) یہ ترتیبات میں چنیں۔",
      ],
    },
    settings: {
      intro: "فارم کی تفصیل، اطلاعات، ایکسپورٹ اور آپ کا اکاؤنٹ۔",
      points: [
        "ٹائم زون سے طے ہوتا ہے کہ یاد دہانیوں اور ڈیش بورڈ کے لیے “آج” کون سا دن ہے۔",
        "اطلاعات: ایپ کی گھنٹی، اس فون یا کمپیوٹر پر پُش، اور خلاصہ ای میل۔",
        "ایکسپورٹ آپ کے ریکارڈ CSV فائل میں دیتا ہے جو Excel میں کھلتی ہے۔",
        "پاس ورڈ بدلنے سے باقی تمام ڈیوائسز سائن آؤٹ ہو جاتی ہیں۔",
      ],
    },
  },
};
