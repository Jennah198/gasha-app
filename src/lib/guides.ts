// "What this page is for / How to use it" box shown at the top of every page.
// Amharic and Afaan Oromo were drafted for the prototype and need native-speaker review.
import type { View } from "@/components/nav";
import type { Lang } from "./i18n";

type T = Record<Lang, string>;
export interface Guide { purpose: T; steps: T[] }

export const GUIDES: Record<View, Guide> = {
  home: {
    purpose: {
      en: "Start here. Pick what you want to do.",
      am: "ከዚህ ይጀምሩ። ማድረግ የሚፈልጉትን ይምረጡ።",
      om: "Asii jalqabi. Waan gochuu barbaaddu filadhu.",
    },
    steps: [
      { en: "Tap “Analyse a conversation” to check a chat for signs of abuse.", am: "ቻትን የጥቃት ምልክት ካለው ለማየት “ውይይት ይተንትኑ” የሚለውን ይንኩ።", om: "Chaatii keessatti mallattoo miidhaa ilaaluuf “Haasawa xiinxalaa” tuqi." },
      { en: "Tap “I need help now” to find support services.", am: "የድጋፍ አገልግሎቶችን ለማግኘት “አሁን እርዳታ እፈልጋለሁ” የሚለውን ይንኩ።", om: "Tajaajila deeggarsaa argachuuf “Amma gargaarsa nan barbaada” tuqi." },
      { en: "Use the menu to open the other tools.", am: "ሌሎቹን መሣሪያዎች ለመክፈት ሜኑውን ይጠቀሙ።", om: "Meeshaalee biroo banuuf meenuu fayyadami." },
      { en: "Tap “Quick exit” (or press Esc twice) to go straight back to the calculator.", am: "ወዲያውኑ ወደ ካልኩሌተሩ ለመመለስ “ፈጥኖ ውጣ” ይንኩ (ወይም Esc ሁለት ጊዜ ይጫኑ)።", om: "Battaluma kaalkuleetaratti deebi'uuf “Ariitiin ba'i” tuqi (ykn Esc al lama tuqi)." },
    ],
  },
  analyze: {
    purpose: {
      en: "Check a chat for signs of abuse. Each finding points to the exact messages.",
      am: "ቻትን የጥቃት ምልክት እንዳለው ይፈትሹ። እያንዳንዱ ግኝት ትክክለኛዎቹን መልዕክቶች ያሳያል።",
      om: "Chaatii keessatti mallattoo miidhaa qori. Argannoon tokkoon tokkoon ergaa sirrii agarsiisa.",
    },
    steps: [
      { en: "Choose Telegram, WhatsApp or Screenshots.", am: "ቴሌግራም፣ ዋትስአፕ ወይም ስክሪንሾት ይምረጡ።", om: "Telegram, WhatsApp ykn Suuraa iskiriinii filadhu." },
      { en: "Export your chat or upload screenshots, following the steps shown.", am: "የሚታዩትን ደረጃዎች በመከተል ቻትዎን ኤክስፖርት ያድርጉ ወይም ስክሪንሾት ይጫኑ።", om: "Tartiiba agarsiifame hordofuun chaatii kee baasi ykn suuraa iskiriinii olkaa'i." },
      { en: "Choose which person is you, then tap Analyse.", am: "ከተሳታፊዎቹ እርስዎ የትኛው እንደሆኑ ይምረጡ፣ ከዚያ “ተንትን” ይንኩ።", om: "Hirmaattota keessaa ati kam akka taate filadhu, achi “Xiinxali” tuqi." },
      { en: "Read each finding and save the ones that matter to your vault.", am: "እያንዳንዱን ግኝት ያንብቡ፣ አስፈላጊዎቹን ወደ ማስቀመጫዎ ያስቀምጡ።", om: "Argannoo hunda dubbisi, kanneen barbaachisan kuusaa keetti olkaa'i." },
    ],
  },
  vault: {
    purpose: {
      en: "A private place to keep your evidence: screenshots, voice, videos, documents, notes and findings.",
      am: "ማስረጃዎን የሚያስቀምጡበት የግል ቦታ፦ ስክሪንሾት፣ ድምፅ፣ ቪዲዮ፣ ሰነድ፣ ማስታወሻና ግኝቶች።",
      om: "Bakka dhuunfaa ragaa kee itti kuufattu: suuraa iskiriinii, sagalee, viidiyoo, sanadoota, yaadannoo fi argannoo.",
    },
    steps: [
      { en: "Tap “Add screenshots, voice, video or files”, or write a note about what happened.", am: "“ስክሪንሾት፣ ድምፅ፣ ቪዲዮ ወይም ፋይል ጨምር” ይንኩ፣ ወይም የሆነውን በማስታወሻ ይጻፉ።", om: "“Suuraa iskiriinii, sagalee, viidiyoo ykn faayilii dabali” tuqi, ykn waan raawwatame yaadannoon barreessi." },
      { en: "Add the date it happened and a label, so your items stay in order.", am: "ዕቃዎችዎ በቅደም ተከተል እንዲቆዩ የሆነበትን ቀንና መለያ ይጨምሩ።", om: "Wantoonni kee tartiibaan akka turaniif guyyaa itti raawwatame fi mallattoo dabali." },
      { en: "When you need to share, tick items and export a PDF or Word report.", am: "ማጋራት ሲፈልጉ ዕቃዎቹን ምልክት አድርገው የPDF ወይም የWord ሪፖርት ኤክስፖርት ያድርጉ።", om: "Yeroo qooduu barbaaddu wantoota mallatteessiitii gabaasa PDF ykn Word baasi." },
    ],
  },
  companion: {
    purpose: {
      en: "Ask questions about digital safety, keeping evidence, your rights or where to find help.",
      am: "ስለ ዲጂታል ደህንነት፣ ማስረጃ ስለማስቀመጥ፣ ስለመብትዎ ወይም እርዳታ የት እንደሚገኝ ይጠይቁ።",
      om: "Waa'ee nageenya dijitaalaa, ragaa kuusuu, mirga kee ykn gargaarsa eessaa akka argattu gaafadhu.",
    },
    steps: [
      { en: "Type your question in the box and send it.", am: "ጥያቄዎን በሳጥኑ ውስጥ ጽፈው ይላኩ።", om: "Gaaffii kee saanduqa keessatti barreessiitii ergi." },
      { en: "Read the answer and open its sources to check them.", am: "መልሱን ያንብቡ፣ ለማረጋገጥ ምንጮቹን ይክፈቱ።", om: "Deebii dubbisi, mirkaneessuuf madda isaa bani." },
      { en: "Nothing is saved. Leaving this page clears the chat.", am: "ምንም አይቀመጥም። ይህን ገጽ ሲለቁ ውይይቱ ይጠፋል።", om: "Homtuu hin kuufamu. Fuula kana yommuu dhiiftu haasawichi ni haqama." },
    ],
  },
  support: {
    purpose: {
      en: "Find one-stop centres, legal aid and emergency lines.",
      am: "የአንድ ማዕከል አገልግሎቶችን፣ የሕግ እርዳታንና የአደጋ ጊዜ መስመሮችን ያግኙ።",
      om: "Wiirtuuwwan tajaajila tokkoo, gargaarsa seeraa fi sarara balaa tasaa argadhu.",
    },
    steps: [
      { en: "Browse the list, or tap “Use my location” to sort by distance.", am: "ዝርዝሩን ይመልከቱ፣ ወይም በርቀት ለመደርደር “አካባቢዬን ተጠቀም” ይንኩ።", om: "Tarree ilaali, ykn fageenyaan tartiibessuuf “Bakka koo fayyadami” tuqi." },
      { en: "Check each listing's source and whether it has been verified.", am: "የእያንዳንዱን ምንጭና የተረጋገጠ መሆኑን ይመልከቱ።", om: "Madda tokkoon tokkoo isaa fi mirkanaa'uu isaa ilaali." },
      { en: "Tap “Directions”, and call ahead before you go if you can.", am: "“አቅጣጫ” ይንኩ፣ ከቻሉም ከመሄድዎ በፊት ይደውሉ።", om: "“Kallattii” tuqi, yoo dandeessee osoo hin deemin dura bilbili." },
    ],
  },
  learn: {
    purpose: {
      en: "Learn about your rights, digital safety and abuse, from verified sources.",
      am: "ስለ መብትዎ፣ ስለ ዲጂታል ደህንነትና ስለ ጥቃት ከተረጋገጡ ምንጮች ይማሩ።",
      om: "Waa'ee mirga kee, nageenya dijitaalaa fi miidhaa madda mirkanaa'e irraa baradhu.",
    },
    steps: [
      { en: "Pick a topic: digital safety, your rights, understanding abuse or services.", am: "ርዕስ ይምረጡ፦ ዲጂታል ደህንነት፣ መብትዎ፣ ጥቃትን መረዳት ወይም አገልግሎቶች።", om: "Mata duree filadhu: nageenya dijitaalaa, mirga kee, miidhaa hubachuu ykn tajaajila." },
      { en: "Open an item to read it. Legal text is shown word for word, with its source.", am: "ለማንበብ አንዱን ይክፈቱ። የሕግ ጽሑፍ ቃል በቃል ከምንጩ ጋር ይታያል።", om: "Dubbisuuf tokko bani. Barreeffamni seeraa jecha jechaan madda isaa waliin agarsiifama." },
      { en: "Tap “Listen” to hear it read aloud.", am: "ጮክ ብሎ እንዲነበብልዎ “ያዳምጡ” ይንኩ።", om: "Sagaleen akka siif dubbifamuuf “Dhaggeeffadhu” tuqi." },
    ],
  },
  community: {
    purpose: {
      en: "Share and get support from others, without your real name, in a moderated space.",
      am: "እውነተኛ ስምዎን ሳይጠቀሙ፣ ቁጥጥር ባለበት ቦታ ያጋሩ፣ ከሌሎች ድጋፍ ያግኙ።",
      om: "Maqaa kee dhugaa osoo hin fayyadamin, bakka to'atamaa keessatti qoodi, namoota biroo irraa deeggarsa argadhu.",
    },
    steps: [
      { en: "Pick a topic and read what others have shared.", am: "ርዕስ ይምረጡ፣ ሌሎች ያጋሩትን ያንብቡ።", om: "Mata duree filadhuutii waan namoonni biroo qooddatan dubbisi." },
      { en: "Write a post or reply. Leave out names, phone numbers and places.", am: "ልጥፍ ወይም መልስ ይጻፉ። ስም፣ ስልክ ቁጥርና ቦታ አይጥቀሱ።", om: "Barreeffama ykn deebii barreessi. Maqaa, lakkoofsa bilbilaa fi bakka hin galchin." },
      { en: "Report any post that breaks the rules.", am: "ደንቦቹን የሚጥስ ልጥፍ ካለ ሪፖርት ያድርጉ።", om: "Barreeffama seera cabsu kamiyyuu gabaasi." },
    ],
  },
  link: {
    purpose: {
      en: "Check if a link looks like a scam before you tap it.",
      am: "ሊንክን ከመንካትዎ በፊት የማጭበርበሪያ መሆኑን ይፈትሹ።",
      om: "Liinkii osoo hin tuqin dura gowwoomsaa fakkaachuu isaa qori.",
    },
    steps: [
      { en: "Paste the link into the box.", am: "ሊንኩን በሳጥኑ ውስጥ ይለጥፉ።", om: "Liinkii saanduqa keessatti maxxansi." },
      { en: "Read any warning signs that are found.", am: "የተገኙትን የማስጠንቀቂያ ምልክቶች ያንብቡ።", om: "Mallattoolee akeekkachiisaa argaman dubbisi." },
      { en: "If in doubt, don't tap it. Open the official app instead.", am: "ከተጠራጠሩ አይንኩት። በምትኩ ኦፊሴላዊውን መተግበሪያ ይክፈቱ።", om: "Yoo shakkite hin tuqin. Kanaa mannaa appii seera qabeessa bani." },
    ],
  },
  privacy: {
    purpose: {
      en: "See what happens to your data in each part of the app, including the limits.",
      am: "በእያንዳንዱ የመተግበሪያው ክፍል በመረጃዎ ላይ ምን እንደሚሆን፣ ገደቦቹን ጨምሮ ይመልከቱ።",
      om: "Kutaa appii tokkoon tokkoo keessatti odeeffannoo kee irratti maaltu akka ta'u, daangaa isaa dabalatee ilaali.",
    },
    steps: [
      { en: "Read the table: what data, where it goes and how long it is kept.", am: "ሰንጠረዡን ያንብቡ፦ የትኛው መረጃ፣ ወዴት እንደሚሄድና ለምን ያህል ጊዜ እንደሚቀመጥ።", om: "Gabatee dubbisi: odeeffannoo kam, eessa akka deemu fi hammam akka turu." },
      { en: "Read what quick exit can and can't erase.", am: "ፈጥኖ ውጣ ምን እንደሚያጠፋና እንደማያጠፋ ያንብቡ።", om: "Ariitiin ba'uun maal akka haqu fi maal akka hin haqne dubbisi." },
      { en: "Change your calculator passcode at the bottom of the page.", am: "የካልኩሌተር የይለፍ ኮድዎን በገጹ ግርጌ ይቀይሩ።", om: "Koodii iccitii kaalkuleetaraa kee fuula kana jalatti jijjiiri." },
    ],
  },
};
