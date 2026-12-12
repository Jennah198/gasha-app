// Awareness lessons: how online abuse and digital attacks work, and what to do.
// General digital-safety guidance written for the prototype. Amharic and Afaan Oromo are drafts
// that need native-speaker and GBV-specialist review before any pilot.
// Videos: checked on YouTube (title and channel via oEmbed, Dec 2026). All are in English.
import type { Lang } from "@/lib/i18n";

type T = { en: string; am: string; om: string } & Partial<Record<Lang, string>>;
export interface Lesson { id: string; title: T; points: T[]; video?: { id: string; title: string; channel: string } }

export const LESSONS: Lesson[] = [
  {
    id: "forms",
    title: { en: "Forms of online abuse", am: "የኦንላይን ጥቃት ዓይነቶች", om: "Gosoota miidhaa toora interneetii" },
    points: [
      { en: "Harassment: insults, threats or sexual messages, often from many accounts or new numbers.", am: "ትንኮሳ፦ ስድብ፣ ዛቻ ወይም ወሲባዊ መልዕክቶች፣ ብዙ ጊዜ ከብዙ አካውንቶች ወይም አዳዲስ ቁጥሮች።", om: "Dararaa: arrabsoo, doorsisa ykn ergaa saalaa, yeroo baay'ee akkaawuntii hedduu ykn lakkoofsa haaraa irraa." },
      { en: "Image abuse: sharing private photos without consent, or threatening to.", am: "የምስል ጥቃት፦ የግል ፎቶዎችን ያለፈቃድ ማሰራጨት ወይም ለማሰራጨት ማስፈራራት።", om: "Miidhaa suuraa: suuraa dhuunfaa hayyama malee qooduu, ykn qooduuf doorsisuu." },
      { en: "Stalking and control: tracking your location, reading your messages, demanding your passwords.", am: "ክትትልና ቁጥጥር፦ ያሉበትን መከታተል፣ መልዕክቶችዎን ማንበብ፣ የይለፍ ቃሎችዎን መጠየቅ።", om: "Hordoffii fi to'annoo: bakka jirtu hordofuu, ergaa kee dubbisuu, jecha icciitii kee gaafachuu." },
      { en: "Exposure: posting your name, number or address so others target you.", am: "ማጋለጥ፦ ሌሎች እንዲያጠቁዎ ስምዎን፣ ቁጥርዎን ወይም አድራሻዎን መለጠፍ።", om: "Saaxiluu: akka namoonni biroo si miidhaniif maqaa, lakkoofsa ykn teessoo kee maxxansuu." },
      { en: "None of this is your fault, and it is abuse even when it only happens online.", am: "ይህ ሁሉ የእርስዎ ጥፋት አይደለም፤ በኦንላይን ብቻ ቢፈጸምም ጥቃት ነው።", om: "Kun hundi dogoggora kee miti; interneetii irratti qofa yoo raawwatame illee miidhaa dha." },
    ],
    video: { id: "Wztoy-fGI-c", title: "Online Gender-Based Violence", channel: "UN Women Asia and the Pacific" },
  },
  {
    id: "phishing",
    title: { en: "Spot phishing and risky links", am: "ማጭበርበሪያ መልዕክቶችንና አደገኛ ሊንኮችን መለየት", om: "Ergaa gowwoomsaa fi liinkii balaa qabu adda baasuu" },
    points: [
      { en: "Pressure is the sign: “your account will close”, “you won a prize”, “act now”.", am: "ጫና ዋናው ምልክት ነው፦ “አካውንትዎ ይዘጋል”፣ “ሽልማት አሸንፈዋል”፣ “አሁኑኑ ያድርጉ”።", om: "Dhiibbaan mallattoo dha: “akkaawuntiin kee ni cufama”, “badhaasa moʼatte”, “amma raawwadhu”." },
      { en: "Look closely at the address: misspellings, extra words or numbers, or a shortened link.", am: "አድራሻውን በጥንቃቄ ይመልከቱ፦ የፊደል ስህተት፣ ተጨማሪ ቃላት ወይም ቁጥሮች፣ ወይም ያጠረ ሊንክ።", om: "Teessoo sana sirriitti ilaali: dogoggora qubee, jechoota ykn lakkoofsota dabalataa, ykn liinkii gabaabsame." },
      { en: "Don't log in from a link. Open the official app or type the address yourself.", am: "በሊንክ በኩል አይግቡ። ኦፊሴላዊውን መተግበሪያ ይክፈቱ ወይም አድራሻውን ራስዎ ይጻፉ።", om: "Liinkii irraa hin seenin. Appii sirrii bani ykn teessoo sana ofii kee barreessi." },
      { en: "Not sure? Paste it into Link check before you tap.", am: "እርግጠኛ አይደሉም? ከመንካትዎ በፊት በሊንክ ፈትሽ ውስጥ ይለጥፉት።", om: "Hin mirkaneeffanne? Osoo hin tuqin dura Liinkii qori keessa maxxansi." },
    ],
    video: { id: "HRpn7-70zKY", title: "What is Phishing?", channel: "Laupus Library" },
  },
  {
    id: "passwords",
    title: { en: "How they get your passwords and codes", am: "የይለፍ ቃልና ኮድዎን እንዴት እንደሚወስዱ", om: "Jecha icciitii fi koodii kee akkamitti akka fudhatan" },
    points: [
      { en: "Fake login pages look real and send what you type to the attacker.", am: "የሐሰት የመግቢያ ገጾች እውነተኛ ይመስላሉ፤ የሚጽፉትንም ለአጥቂው ይልካሉ።", om: "Fuulli seensa sobaa dhugaa fakkaata, waan barreessitu immoo haleelaatti erga." },
      { en: "“I sent you a code by mistake, please send it back” is a trick to take over your account.", am: "“በስህተት ኮድ ልኬልሻለሁ፣ መልሺልኝ” አካውንትዎን ለመውሰድ የሚደረግ ዘዴ ነው።", om: "“Dogoggoraan koodii siif erge, naaf deebisi” akkaawuntii kee fudhachuuf tooftaa dha." },
      { en: "Telegram, WhatsApp, banks and telebirr never ask for your code or PIN. Never share them.", am: "ቴሌግራም፣ ዋትስአፕ፣ ባንኮችና ቴሌብር ኮድዎን ወይም ፒንዎን አይጠይቁም። ለማንም አያጋሩ።", om: "Telegram, WhatsApp, baankonni fi telebirr koodii ykn PIN kee gonkumaa hin gaafatan. Eenyuttuu hin qoodin." },
      { en: "A partner asking for your passwords “to prove trust” is a form of control.", am: "አጋር “እምነት ለማሳየት” የይለፍ ቃሎችዎን መጠየቁ የቁጥጥር ዓይነት ነው።", om: "Michuun “amanamummaa mirkaneessuuf” jecha icciitii kee gaafachuun gosa to'annoo ti." },
    ],
  },
  {
    id: "impersonation",
    title: { en: "When someone pretends to be someone else", am: "አንድ ሰው ሌላ ሰው መስሎ ሲቀርብ", om: "Yeroo namni tokko nama biraa fakkaatee dhiyaatu" },
    points: [
      { en: "Attackers pose as friends, family, a bank, police, an employer or a support agent.", am: "አጥቂዎች ጓደኛ፣ ቤተሰብ፣ ባንክ፣ ፖሊስ፣ አሠሪ ወይም የድጋፍ ሠራተኛ መስለው ይቀርባሉ።", om: "Haleelonni akka hiriyaa, maatii, baankii, poolisii, hojjechiisaa ykn hojjetaa deeggarsaa fakkaatanii dhiyaatu." },
      { en: "Warning signs: a new number, an urgent request, money or codes, “don't tell anyone”.", am: "የማስጠንቀቂያ ምልክቶች፦ አዲስ ቁጥር፣ አስቸኳይ ጥያቄ፣ ገንዘብ ወይም ኮድ፣ “ለማንም አትናገሪ”።", om: "Mallattoolee akeekkachiisaa: lakkoofsa haaraa, gaaffii ariifachiisaa, maallaqa ykn koodii, “eenyuttuu hin himin”." },
      { en: "Check by calling the number you already know, or ask something only the real person knows.", am: "አስቀድመው በሚያውቁት ቁጥር በመደወል ያረጋግጡ፣ ወይም እውነተኛው ሰው ብቻ የሚያውቀውን ይጠይቁ።", om: "Lakkoofsa duraan beektuun bilbiluun mirkaneessi, ykn waan namni dhugaa qofti beeku gaafadhu." },
      { en: "Fake profiles using your name or photos can be reported to the platform.", am: "ስምዎን ወይም ፎቶዎን የሚጠቀሙ የሐሰት ፕሮፋይሎችን ለመድረኩ ሪፖርት ማድረግ ይቻላል።", om: "Piroofaayiliiwwan sobaa maqaa ykn suuraa kee fayyadaman waltajjichaaf gabaasuun ni danda'ama." },
    ],
    video: { id: "AzYBMeLC2kc", title: "Impersonation Scams, Explained", channel: "Group-IB" },
  },
  {
    id: "protect",
    title: { en: "Protect your accounts and phone", am: "አካውንቶችዎንና ስልክዎን ይጠብቁ", om: "Akkaawuntii fi bilbila kee eegi" },
    points: [
      { en: "Use a different, long password for each important account.", am: "ለእያንዳንዱ አስፈላጊ አካውንት የተለየና ረጅም የይለፍ ቃል ይጠቀሙ።", om: "Akkaawuntii barbaachisaa hundaaf jecha icciitii adda ta'ee fi dheeraa fayyadami." },
      { en: "Turn on two-step verification: Telegram cloud password, WhatsApp two-step PIN.", am: "ባለሁለት ደረጃ ማረጋገጫን ያብሩ፦ የቴሌግራም ክላውድ ፓስወርድ፣ የዋትስአፕ ባለሁለት ደረጃ ፒን።", om: "Mirkaneessa sadarkaa lamaa banuu: jecha icciitii duumessaa Telegram, PIN sadarkaa lamaa WhatsApp." },
      { en: "Check active sessions and linked devices, and log out any you don't recognise.", am: "ንቁ ክፍለ ጊዜዎችንና የተገናኙ መሣሪያዎችን ይፈትሹ፤ የማያውቁትን ያስወጡ።", om: "Yeroo hojii jiran fi meeshaalee walqabatan ilaali, kan hin beekne hunda baasi." },
      { en: "Lock your phone, and turn off location sharing you didn't choose.", am: "ስልክዎን ይቆልፉ፤ ያልመረጡትን የአካባቢ ማጋራት ያጥፉ።", om: "Bilbila kee cufi, qooddii bakka jirtuu ati hin filanne dhaamsi." },
    ],
  },
  {
    id: "respond",
    title: { en: "If it is happening to you", am: "ይህ እየደረሰብዎ ከሆነ", om: "Yoo kun sirra ga'aa jiraate" },
    points: [
      { en: "Save evidence first: screenshots showing the date, the account name and links. Keep them in your vault.", am: "መጀመሪያ ማስረጃ ያስቀምጡ፦ ቀኑን፣ የአካውንቱን ስምና ሊንኮችን የሚያሳዩ ስክሪንሾቶች። በማስቀመጫዎ ያቆዩዋቸው።", om: "Dura ragaa olkaa'i: suuraa iskiriinii guyyaa, maqaa akkaawuntii fi liinkii agarsiisu. Kuusaa kee keessatti olkaa'i." },
      { en: "Block and report only when it feels safe. Blocking can sometimes make someone angrier.", am: "ደህንነት ሲሰማዎ ብቻ ያግዱና ሪፖርት ያድርጉ። ማገድ አንዳንዴ ሰውን የበለጠ ሊያስቆጣ ይችላል።", om: "Yoo nageenya sitti dhaga'ame qofa dhorki, gabaasi. Dhorkuun yeroo tokko tokko namicha caalaatti aarsuu danda'a." },
      { en: "Tell someone you trust. You don't have to deal with this alone.", am: "ለሚያምኑት ሰው ይንገሩ። ይህን ብቻዎን መጋፈጥ የለብዎትም።", om: "Nama amantuuf himi. Kana kophaa kee mo'achuu hin qabdu." },
      { en: "Find help lists legal aid and support centres. In danger now: call 991.", am: "እርዳታ ፈልግ የሕግ እርዳታና የድጋፍ ማዕከላትን ይዘረዝራል። አሁን አደጋ ላይ ከሆኑ፦ 991 ይደውሉ።", om: "Gargaarsa barbaadi gargaarsa seeraa fi wiirtuuwwan deeggarsaa tarreessa. Amma balaa keessa yoo jirte: 991 bilbili." },
    ],
  },
];
