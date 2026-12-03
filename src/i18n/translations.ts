import type { LanguageCode } from "../types";

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", nativeName: "English", englishName: "English", speechLocale: "en-IN" },
  { code: "hi", nativeName: "हिन्दी", englishName: "Hindi", speechLocale: "hi-IN" },
  { code: "bn", nativeName: "বাংলা", englishName: "Bengali", speechLocale: "bn-IN" },
  { code: "ta", nativeName: "தமிழ்", englishName: "Tamil", speechLocale: "ta-IN" },
  { code: "te", nativeName: "తెలుగు", englishName: "Telugu", speechLocale: "te-IN" },
  { code: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada", speechLocale: "kn-IN" },
  { code: "ml", nativeName: "മലയാളം", englishName: "Malayalam", speechLocale: "ml-IN" },
  { code: "mr", nativeName: "मराठी", englishName: "Marathi", speechLocale: "mr-IN" },
  { code: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati", speechLocale: "gu-IN" },
  { code: "pa", nativeName: "ਪੰਜਾਬੀ", englishName: "Punjabi", speechLocale: "pa-IN" },
  { code: "or", nativeName: "ଓଡ଼ିଆ", englishName: "Odia", speechLocale: "or-IN" },
];

export interface TranslationStrings {
  brandName: string;
  prototypeTagline: string;
  prototypeDisclaimer: string;
  navHome: string;
  navCitizen: string;
  navServices: string;
  navTrackLocate: string;
  navAiAssistant: string;
  signInCta: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  sarathiTitle: string;
  vahanTitle: string;
  echallanTitle: string;
  walletTitle: string;
  trackerTitle: string;
  rtoFinderTitle: string;
  aiTitle: string;
  calculatorTitle: string;
  grievanceTitle: string;
  adminTitle: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    brandName: "Parivahan One",
    prototypeTagline: "Unified Citizen Transport Platform · Independent Prototype",
    prototypeDisclaimer:
      "Independent Transport Services Prototype — Not an official Government website. All DigiLocker, mParivahan, payment, and RTO records are simulated for demonstration.",
    navHome: "Home",
    navCitizen: "Citizen Hub",
    navServices: "Services",
    navTrackLocate: "Track & Locate",
    navAiAssistant: "AI Assistant",
    signInCta: "Sign In",
    heroTitle: "Modernized Citizen Transport Services in One Workspace",
    heroSubtitle:
      "Access Sarathi Driving Licences, Vahan Vehicle Registration, eChallan Fraud Checks, OCR Document Wallet, Smart RTO Appointments, Fee Calculator, and Voice-Guided AI across 11 Indian languages.",
    heroPrimaryCta: "Open Citizen Dashboard",
    heroSecondaryCta: "Explore Services",
    sarathiTitle: "Driving Licence Services (SARATHI)",
    vahanTitle: "Vehicle Registration Services (VAHAN)",
    echallanTitle: "eChallan & Fraud Verification",
    walletTitle: "Digital Document Wallet & OCR",
    trackerTitle: "Application Status & Timeline Tracker",
    rtoFinderTitle: "Smart RTO Locator & Slot Booking",
    aiTitle: "Multilingual Voice & AI Assistant",
    calculatorTitle: "State-Wise RTO Fee & Tax Calculator",
    grievanceTitle: "Citizen Grievance & Dispute Cell",
    adminTitle: "RTO Officer & Admin Console",
  },
  hi: {
    brandName: "परिवहन वन",
    prototypeTagline: "एकीकृत नागरिक परिवहन मंच · स्वतंत्र प्रोटोटाइप",
    prototypeDisclaimer:
      "स्वतंत्र परिवहन सेवा प्रोटोटाइप — यह कोई आधिकारिक सरकारी वेबसाइट नहीं है। सभी DigiLocker, mParivahan, भुगतान और RTO डेटा डेमो के लिए सिमुलेटेड हैं।",
    navHome: "होम",
    navCitizen: "नागरिक हब",
    navServices: "सेवाएं",
    navTrackLocate: "ट्रैक और लोकेट",
    navAiAssistant: "एआई सहायक",
    signInCta: "साइन इन",
    heroTitle: "एक ही स्थान पर आधुनिक नागरिक परिवहन सेवाएं",
    heroSubtitle:
      "11 भारतीय भाषाओं में सारथी डीएल, वाहन आरसी, ई-चालान धोखाधड़ी जांच, ओसीआर दस्तावेज़ वॉल्ट, स्मार्ट आरटीओ स्लॉट, शुल्क कैलकुलेटर और वॉइस एआई का उपयोग करें।",
    heroPrimaryCta: "नागरिक डैशबोर्ड खोलें",
    heroSecondaryCta: "सेवाएं देखें",
    sarathiTitle: "ड्राइविंग लाइसेंस सेवाएं (सारथी)",
    vahanTitle: "वाहन पंजीकरण सेवाएं (वाहन)",
    echallanTitle: "ई-चालान और धोखाधड़ी जांच",
    walletTitle: "डिजिटल दस्तावेज़ वॉल्ट और OCR",
    trackerTitle: "आवेदन स्थिति और टाइमलाइन ट्रैकर",
    rtoFinderTitle: "स्मार्ट आरटीओ लोकेटर और स्लॉट बुकिंग",
    aiTitle: "बहुभाषी वॉइस और एआई सहायक",
    calculatorTitle: "राज्य-वार आरटीओ शुल्क कैलकुलेटर",
    grievanceTitle: "नागरिक शिकायत निवारण केंद्र",
    adminTitle: "आरटीओ अधिकारी और एडमिन कंसोल",
  },
  bn: {
    brandName: "পরিবহন ওয়ান",
    prototypeTagline: "সমন্বিত নাগরিক পরিবহন প্ল্যাটফর্ম · স্বতন্ত্র প্রোটোটাইপ",
    prototypeDisclaimer:
      "স্বতন্ত্র পরিবহন প্রোটোটাইপ — এটি কোনো সরকারি ওয়েবসাইট নয়। সমস্ত ডেটা প্রদর্শনের জন্য সিমুলেটেড।",
    navHome: "হোম",
    navCitizen: "নাগরিক হাব",
    navServices: "পরিষেবা",
    navTrackLocate: "ট্র্যাক ও লোকেট",
    navAiAssistant: "এআই সহায়ক",
    signInCta: "সাইন ইন",
    heroTitle: "একটি প্ল্যাটফর্মে আধুনিক নাগরিক পরিবহন পরিষেবা",
    heroSubtitle:
      "১১টি ভারতীয় ভাষায় সারথী DL, বাহন RC, ই-চালান জালিয়াতি যাচাই, OCR ডকুমেন্ট ভল্ট, স্মার্ট RTO স্লট এবং ভয়েস AI ব্যবহার করুন।",
    heroPrimaryCta: "নাগরিক ড্যাশবোর্ড খুলুন",
    heroSecondaryCta: "পরিষেবা দেখুন",
    sarathiTitle: "ড্রাইভিং লাইসেন্স পরিষেবা (SARATHI)",
    vahanTitle: "যানবাহন নিবন্ধন পরিষেবা (VAHAN)",
    echallanTitle: "ই-চালান এবং জালিয়াতি যাচাই",
    walletTitle: "ডিজিটাল ডকুমেন্ট ভল্ট ও OCR",
    trackerTitle: "আবেদন স্থিতি এবং টাইমলাইন",
    rtoFinderTitle: "স্মার্ট RTO লোকেটার ও স্লট বুকিং",
    aiTitle: "বহুভাষিক ভয়েস ও এআই সহায়ক",
    calculatorTitle: "রাজ্যভিত্তিক RTO ফি ক্যালকুলেটর",
    grievanceTitle: "নাগরিক অভিযোগ ও বিরোধ নিষ্পত্তি",
    adminTitle: "RTO অফিসার এবং অ্যাডমিন কনসোল",
  },
  ta: {
    brandName: "பரிவஹன் ஒன்",
    prototypeTagline: "ஒருங்கிணைந்த குடிமக்கள் போக்குவரத்து தளம் · சுயாதீன மாதிரி",
    prototypeDisclaimer:
      "சுயாதீன போக்குவரத்து முன்மாதிரி — இது அதிகாரப்பூர்வ அரசு இணையதளம் அல்ல. அனைத்து பதிவுகளும் மாதிரி தரவுகளாகும்.",
    navHome: "முகப்பு",
    navCitizen: "குடிமக்கள் மையம்",
    navServices: "சேவைகள்",
    navTrackLocate: "கண்காணிப்பு",
    navAiAssistant: "AI உதவியாளர்",
    signInCta: "உள்நுழைக",
    heroTitle: "ஒரே இடத்தில் நவீன குடிமக்கள் போக்குவரத்து சேவைகள்",
    heroSubtitle:
      "11 இந்திய மொழிகளில் சாரதி DL, வாகன் RC, இ-சலான் மோசடி சோதனை, OCR ஆவணப் பெட்டகம், ஸ்மார்ட் RTO மற்றும் குரல் AI சேவைகள்.",
    heroPrimaryCta: "டாஷ்போர்டு திறக்கவும்",
    heroSecondaryCta: "சேவைகளைப் பார்",
    sarathiTitle: "ஓட்டுநர் உரிம சேவைகள் (SARATHI)",
    vahanTitle: "வாகன பதிவு சேவைகள் (VAHAN)",
    echallanTitle: "இ-சலான் & மோசடி சோதனை",
    walletTitle: "டிஜிட்டல் ஆவணப் பெட்டகம் & OCR",
    trackerTitle: "விண்ணப்ப நிலை கண்காணிப்பு",
    rtoFinderTitle: "ஸ்மார்ட் RTO & நேரம் முன்பதிவு",
    aiTitle: "பன்மொழி குரல் & AI உதவியாளர்",
    calculatorTitle: "மாநில RTO கட்டணக் கணிப்பான்",
    grievanceTitle: "குடிமக்கள் குறைதீர் மையம்",
    adminTitle: "RTO அதிகாரி நிர்வாக மையம்",
  },
  te: {
    brandName: "పరివాహన్ వన్",
    prototypeTagline: "ఏకీకృత పౌర రవాణా వేదిక · స్వతంత్ర నమూనా",
    prototypeDisclaimer:
      "స్వతంత్ర రవాణా ప్రోటోటైప్ — ఇది అధికారిక ప్రభుత్వ వెబ్‌సైట్ కాదు. అన్ని రికార్డులు డెమో కోసం అనుకరించబడ్డాయి.",
    navHome: "హోమ్",
    navCitizen: "పౌర హబ్",
    navServices: "సేవలు",
    navTrackLocate: "ట్రాక్ & లోకేట్",
    navAiAssistant: "AI సహాయకుడు",
    signInCta: "సైన్ ఇన్",
    heroTitle: "ఒకే వేదికపై ఆధునిక పౌర రవాణా సేవలు",
    heroSubtitle:
      "11 భారతీయ భాషల్లో సారథి DL, వాహన్ RC, ఇ-చలాన్ మోసం తనిఖీ, OCR డాక్యుమెంట్ వాలెట్, స్మార్ట్ RTO స్లాట్ మరియు వాయిస్ AI.",
    heroPrimaryCta: "పౌర డాష్‌బోర్డ్ తెరవండి",
    heroSecondaryCta: "సేవలను చూడండి",
    sarathiTitle: "డ్రైవింగ్ లైసెన్స్ సేవలు (SARATHI)",
    vahanTitle: "వాహన రిజిస్ట్రేషన్ సేవలు (VAHAN)",
    echallanTitle: "ఇ-చలాన్ & మోసం నిర్ధారణ",
    walletTitle: "డిజిటల్ డాక్యుమెంట్ వాలెట్ & OCR",
    trackerTitle: "దరఖాస్తు స్థితి & టైమ్‌లైన్",
    rtoFinderTitle: "స్మార్ట్ RTO లొకేటర్ & స్లాట్",
    aiTitle: "బహుభాషా వాయిస్ & AI సహాయకుడు",
    calculatorTitle: "రాష్ట్ర RTO ఫీజు కాలిక్యులేటర్",
    grievanceTitle: "పౌర ఫిర్యాదుల విభాగం",
    adminTitle: "RTO అధికారి & అడ్మిన్ కన్సోల్",
  },
  kn: {
    brandName: "ಪರಿವಾಹನ್ ಒನ್",
    prototypeTagline: "ಏಕೀಕೃತ ನಾಗರಿಕ ಸಾರಿಗೆ ವೇದಿಕೆ · ಸ್ವತಂತ್ರ ಮಾದರಿ",
    prototypeDisclaimer:
      "ಸ್ವತಂತ್ರ ಸಾರಿಗೆ ಪ್ರೊಟೊಟೈಪ್ — ಇದು ಅಧಿಕೃತ ಸರ್ಕಾರಿ ವೆಬ್‌ಸೈಟ್ ಅಲ್ಲ. ಎಲ್ಲಾ ದಾಖಲೆಗಳು ಪ್ರದರ್ಶನಕ್ಕಾಗಿವೆ.",
    navHome: "ಮುಖಪುಟ",
    navCitizen: "ನಾಗರಿಕ ಹಬ್",
    navServices: "ಸೇವೆಗಳು",
    navTrackLocate: "ಟ್ರ್ಯಾಕ್ & ಹುಡುಕಿ",
    navAiAssistant: "AI ಸಹಾಯಕ",
    signInCta: "ಸೈನ್ ಇನ್",
    heroTitle: "ಒಂದೇ ವೇದಿಕೆಯಲ್ಲಿ ಆಧುನಿಕ ನಾಗರಿಕ ಸಾರಿಗೆ ಸೇವೆಗಳು",
    heroSubtitle:
      "11 ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ ಸಾರಥಿ DL, ವಾಹನ್ RC, ಇ-ಚಲನ್ ವಂಚನೆ ಪರಿಶೀಲನೆ, OCR ದಾಖಲೆ ವಾಲೆಟ್, ಸ್ಮಾರ್ಟ್ RTO ಮತ್ತು ಧ್ವನಿ AI.",
    heroPrimaryCta: "ನಾಗರಿಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ",
    heroSecondaryCta: "ಸೇವೆಗಳನ್ನು ನೋಡಿ",
    sarathiTitle: "ಚಾಲನಾ ಪರವಾನಗಿ ಸೇವೆಗಳು (SARATHI)",
    vahanTitle: "ವಾಹನ ನೋಂದಣಿ ಸೇವೆಗಳು (VAHAN)",
    echallanTitle: "ಇ-ಚಲನ್ ಮತ್ತು ವಂಚನೆ ಪರಿಶೀಲನೆ",
    walletTitle: "ಡಿಜಿಟಲ್ ದಾಖಲೆ ವಾಲೆಟ್ ಮತ್ತು OCR",
    trackerTitle: "ಅರ್ಜಿ ಸ್ಥಿತಿ ಟ್ರ್ಯಾಕರ್",
    rtoFinderTitle: "ಸ್ಮಾರ್ಟ್ RTO ಮತ್ತು ಸ್ಲಾಟ್ ಬುಕಿಂಗ್",
    aiTitle: "ಬಹುಭಾಷಾ ಧ್ವನಿ ಮತ್ತು AI ಸಹಾಯಕ",
    calculatorTitle: "ರಾಜ್ಯ RTO ಶುಲ್ಕ ಕ್ಯಾಲ್ಕುಲೇಟರ್",
    grievanceTitle: "ನಾಗರಿಕ ದೂರು ನಿರ್ವಹಣೆ",
    adminTitle: "RTO ಅಧಿಕಾರಿ ಕನ್ಸೋಲ್",
  },
  ml: {
    brandName: "പരിവാഹൻ വൺ",
    prototypeTagline: "ഏകീകൃത പൗര ഗതാഗത പ്ലാറ്റ്‌ഫോം · സ്വതന്ത്ര മാതൃക",
    prototypeDisclaimer:
      "സ്വതന്ത്ര പ്രോട്ടോടൈപ്പ് — ഇതൊരു ഔദ്യോഗിക സർക്കാർ വെബ്സൈറ്റല്ല. എല്ലാ രേഖകളും ഡെമോയ്ക്കായി സിമുലേറ്റ് ചെയ്തതാണ്.",
    navHome: "ഹോം",
    navCitizen: "പൗര ഹബ്",
    navServices: "സേവനങ്ങൾ",
    navTrackLocate: "ട്രാക്ക് & കണ്ടെത്തുക",
    navAiAssistant: "AI സഹായി",
    signInCta: "സൈൻ ഇൻ",
    heroTitle: "ഒരു വേദിയിൽ ആധുനിക പൗര ഗതാഗത സേവനങ്ങൾ",
    heroSubtitle:
      "11 ഇന്ത്യൻ ഭാഷകളിൽ സാരഥി DL, വാഹൻ RC, ഇ-ചലാൻ തട്ടിപ്പ് പരിശോധന, OCR ഡോക്യുമെന്റ് വാലറ്റ്, സ്മാർട്ട് RTO, വോയ്സ് AI.",
    heroPrimaryCta: "സിറ്റിസൺ ഡാഷ്‌ബോർഡ്",
    heroSecondaryCta: "സേവനങ്ങൾ കാണുക",
    sarathiTitle: "ഡ്രൈവിംഗ് ലൈസൻസ് സേവനങ്ങൾ (SARATHI)",
    vahanTitle: "വാഹന രജിസ്ട്രേഷൻ സേവനങ്ങൾ (VAHAN)",
    echallanTitle: "ഇ-ചലാൻ & തട്ടിപ്പ് പരിശോധന",
    walletTitle: "ഡിജിറ്റൽ ഡോക്യുമെന്റ് വാലറ്റ് & OCR",
    trackerTitle: "അപേക്ഷാ നില ട്രാക്കർ",
    rtoFinderTitle: "സ്മാർട്ട് RTO & സ്ലോട്ട് ബുക്കിംഗ്",
    aiTitle: "ബഹുഭാഷാ വോയ്സ് & AI സഹായി",
    calculatorTitle: "സംസ്ഥാന RTO ഫീസ് കാൽക്കുലേറ്റർ",
    grievanceTitle: "പരാതി പരിഹാര കേന്ദ്രം",
    adminTitle: "RTO ഓഫീസർ കൺസോൾ",
  },
  mr: {
    brandName: "परिवहन वन",
    prototypeTagline: "एकात्मिक नागरिक वाहतूक मंच · स्वतंत्र प्रोटोटाइप",
    prototypeDisclaimer:
      "स्वतंत्र वाहतूक प्रोटोटाइप — ही अधिकृत सरकारी वेबसाइट नाही. सर्व नोंदी प्रात्यक्षिकासाठी सिम्युलेटेड आहेत.",
    navHome: "मुख्यपृष्ठ",
    navCitizen: "नागरिक हब",
    navServices: "सेवा",
    navTrackLocate: "ट्रॅक आणि शोधा",
    navAiAssistant: "AI सहाय्यक",
    signInCta: "साइन इन",
    heroTitle: "एकाच ठिकाणी आधुनिक नागरिक वाहतूक सेवा",
    heroSubtitle:
      "11 भारतीय भाषांमध्ये सारथी DL, वाहन RC, ई-चलन फसवणूक तपासणी, OCR दस्तऐवज वॉलेट, स्मार्ट RTO आणि व्हॉइस AI.",
    heroPrimaryCta: "नागरिक डॅशबोर्ड उघडा",
    heroSecondaryCta: "सेवा पहा",
    sarathiTitle: "ड्रायव्हिंग लायसन्स सेवा (SARATHI)",
    vahanTitle: "वाहन नोंदणी सेवा (VAHAN)",
    echallanTitle: "ई-चलन आणि फसवणूक तपासणी",
    walletTitle: "डिजिटल दस्तऐवज वॉलेट आणि OCR",
    trackerTitle: "अर्ज स्थिती ट्रॅकर",
    rtoFinderTitle: "स्मार्ट RTO लोकेटर आणि स्लॉट",
    aiTitle: "बहुभाषिक व्हॉइस आणि AI सहाय्यक",
    calculatorTitle: "राज्यनिहाय RTO शुल्क कॅल्क्युलेटर",
    grievanceTitle: "नागरिक तक्रार निवारण केंद्र",
    adminTitle: "RTO अधिकारी आणि ॲडमिन कंसोल",
  },
  gu: {
    brandName: "પરિવહન વન",
    prototypeTagline: "એકીકૃત નાગરિક પરિવહન મંચ · સ્વતંત્ર પ્રોટોટાઇપ",
    prototypeDisclaimer:
      "સ્વતંત્ર પ્રોટોટાઇપ — આ સત્તાવાર સરકારી વેબસાઇટ નથી. તમામ ડેટા ડેમો માટે સિમ્યુલેટેડ છે.",
    navHome: "હોમ",
    navCitizen: "નાગરિક હબ",
    navServices: "સેવાઓ",
    navTrackLocate: "ટ્રેક અને શોધો",
    navAiAssistant: "AI સહાયક",
    signInCta: "સાઇન ઇન",
    heroTitle: "એક જ મંચ પર આધુનિક નાગરિક પરિવહન સેવાઓ",
    heroSubtitle:
      "11 ભારતીય ભાષાઓમાં સારથી DL, વાહન RC, ઇ-ચલણ છેતરપિંડી તપાસ, OCR દસ્તાવેજ વોલેટ, સ્માર્ટ RTO અને વોઇસ AI.",
    heroPrimaryCta: "નાગરિક ડેશબોર્ડ ખોલો",
    heroSecondaryCta: "સેવાઓ જુઓ",
    sarathiTitle: "ડ્રાઇવિંગ લાઇસન્સ સેવાઓ (SARATHI)",
    vahanTitle: "વાહન નોંધણી સેવાઓ (VAHAN)",
    echallanTitle: "ઇ-ચલણ અને છેતરપિંડી તપાસ",
    walletTitle: "ડિજિટલ દસ્તાવેજ વોલેટ અને OCR",
    trackerTitle: "અરજી સ્થિતિ ટ્રેકર",
    rtoFinderTitle: "સ્માર્ટ RTO અને સ્લોટ બુકિંગ",
    aiTitle: "બહુભાષી વોઇસ અને AI સહાયક",
    calculatorTitle: "રાજ્યવાર RTO ફી કેલ્ક્યુલેટર",
    grievanceTitle: "નાગરિક ફરિયાદ નિવારણ",
    adminTitle: "RTO અધિકારી કન્સોલ",
  },
  pa: {
    brandName: "ਪਰਿਵਹਨ ਵਨ",
    prototypeTagline: "ਏਕੀਕ੍ਰਿਤ ਨਾਗਰਿਕ ਆਵਾਜਾਈ ਮੰਚ · ਸੁਤੰਤਰ ਪ੍ਰੋਟੋਟਾਈਪ",
    prototypeDisclaimer:
      "ਸੁਤੰਤਰ ਪ੍ਰੋਟੋਟਾਈਪ — ਇਹ ਸਰਕਾਰੀ ਵੈੱਬਸਾਈਟ ਨਹੀਂ ਹੈ। ਸਾਰੇ ਰਿਕਾਰਡ ਪ੍ਰਦਰਸ਼ਨ ਲਈ ਹਨ।",
    navHome: "ਹੋਮ",
    navCitizen: "ਨਾਗਰਿਕ ਹੱਬ",
    navServices: "ਸੇਵਾਵਾਂ",
    navTrackLocate: "ਟਰੈਕ ਅਤੇ ਖੋਜੋ",
    navAiAssistant: "AI ਸਹਾਇਕ",
    signInCta: "ਸਾਈਨ ਇਨ",
    heroTitle: "ਇੱਕੋ ਥਾਂ 'ਤੇ ਆਧੁਨਿਕ ਨਾਗਰਿਕ ਆਵਾਜਾਈ ਸੇਵਾਵਾਂ",
    heroSubtitle:
      "11 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਸਾਰਥੀ DL, ਵਾਹਨ RC, ਈ-ਚਲਾਨ ਧੋਖਾਧੜੀ ਜਾਂਚ, OCR ਦਸਤਾਵੇਜ਼ ਵਾਲਿਟ, ਸਮਾਰਟ RTO ਅਤੇ ਵੌਇਸ AI।",
    heroPrimaryCta: "ਨਾਗਰਿਕ ਡੈਸ਼ਬੋਰਡ ਖੋਲ੍ਹੋ",
    heroSecondaryCta: "ਸੇਵਾਵਾਂ ਵੇਖੋ",
    sarathiTitle: "ਡਰਾਈਵਿੰਗ ਲਾਇਸੈਂਸ ਸੇਵਾਵਾਂ (SARATHI)",
    vahanTitle: "ਵਾਹਨ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਸੇਵਾਵਾਂ (VAHAN)",
    echallanTitle: "ਈ-ਚਲਾਨ ਅਤੇ ਧੋਖਾਧੜੀ ਜਾਂਚ",
    walletTitle: "ਡਿਜੀਟਲ ਦਸਤਾਵੇਜ਼ ਵਾਲਿਟ ਅਤੇ OCR",
    trackerTitle: "ਅਰਜ਼ੀ ਸਥਿਤੀ ਟਰੈਕਰ",
    rtoFinderTitle: "ਸਮਾਰਟ RTO ਅਤੇ ਸਲਾਟ ਬੁਕਿੰਗ",
    aiTitle: "ਬਹੁ-ਭਾਸ਼ਾਈ ਵੌਇਸ ਅਤੇ AI ਸਹਾਇਕ",
    calculatorTitle: "ਰਾਜ RTO ਫੀਸ ਕੈਲਕੁਲੇਟਰ",
    grievanceTitle: "ਨਾਗਰਿਕ ਸ਼ਿਕਾਇਤ ਨਿਵਾਰਣ",
    adminTitle: "RTO ਅਧਿਕਾਰੀ ਕੰਸੋਲ",
  },
  or: {
    brandName: "ପରିବହନ ୱାନ୍",
    prototypeTagline: "ସମନ୍ୱିତ ନାଗରିକ ପରିବହନ ପ୍ଲାଟଫର୍ମ · ସ୍ୱତନ୍ତ୍ର ପ୍ରୋଟୋଟାଇପ୍",
    prototypeDisclaimer:
      "ସ୍ୱତନ୍ତ୍ର ପ୍ରୋଟୋଟାଇପ୍ — ଏହା କୌଣସି ସରକାରୀ ୱେବସାଇଟ୍ ନୁହେଁ। ସମସ୍ତ ତଥ୍ୟ ପ୍ରଦର୍ଶନ ପାଇଁ ସିମୁଲେଟ୍ କରାଯାଇଛି।",
    navHome: "ହୋମ୍",
    navCitizen: "ନାଗରିକ ହବ୍",
    navServices: "ସେବା",
    navTrackLocate: "ଟ୍ରାକ୍ ଓ ଖୋଜନ୍ତୁ",
    navAiAssistant: "AI ସହାୟକ",
    signInCta: "ସାଇନ୍ ଇନ୍",
    heroTitle: "ଗୋଟିଏ ସ୍ଥାନରେ ଆଧୁନିକ ନାଗରିକ ପରିବହନ ସେବା",
    heroSubtitle:
      "୧୧ଟି ଭାରତୀୟ ଭାଷାରେ ସାରଥୀ DL, ବାହନ RC, ଇ-ଚାଲାଣ ଠକେଇ ଯାଞ୍ଚ, OCR ଡକ୍ୟୁମେଣ୍ଟ ୱାଲେଟ୍, ସ୍ମାର୍ଟ RTO ଏବଂ ଭଏସ୍ AI।",
    heroPrimaryCta: "ନାଗରିକ ଡ୍ୟାସବୋର୍ଡ ଖୋଲନ୍ତୁ",
    heroSecondaryCta: "ସେବା ଦେଖନ୍ତୁ",
    sarathiTitle: "ଡ୍ରାଇଭିଂ ଲାଇସେନ୍ସ ସେବା (SARATHI)",
    vahanTitle: "ଯାନ ପଞ୍ଜୀକରଣ ସେବା (VAHAN)",
    echallanTitle: "ଇ-ଚାଲାଣ ଓ ଠକେଇ ଯାଞ୍ଚ",
    walletTitle: "ଡିଜିଟାଲ୍ ଡକ୍ୟୁମେଣ୍ଟ ୱାଲେଟ୍ ଓ OCR",
    trackerTitle: "ଆବେଦନ ସ୍ଥିତି ଟ୍ରାକର୍",
    rtoFinderTitle: "ସ୍ମାର୍ଟ RTO ଓ ସ୍ଲଟ୍ ବୁକିଂ",
    aiTitle: "ବହୁଭାଷୀ ଭଏସ୍ ଓ AI ସହାୟକ",
    calculatorTitle: "ରାଜ୍ୟ RTO ଶୁଳ୍କ କାଲକୁଲେଟର୍",
    grievanceTitle: "ନାଗରିକ ଅଭିଯୋଗ ସମାଧାନ",
    adminTitle: "RTO ଅଧିକାରୀ କନସୋଲ୍",
  },
};
