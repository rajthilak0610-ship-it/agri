import React, { createContext, useContext, useState, useEffect } from "react";

const translations = {
  en: {
    appTitle: "AgriAI",
    whatDoYouWant: "What do you want to do?",
    growNewCrop: "Grow New Crop",
    growNewCropDesc: "Start from scratch, analyze soil, and get top crop recommendations.",
    alreadyGrowing: "Already Growing Crop",
    alreadyGrowingDesc: "Upload field images to infer growth stage and complete the cycle.",
    back: "Back",
    dashboardOverview: "Farm Dashboard",
    weatherIntel: "Weather Intelligence",
    notifications: "Notifications",
    todayTask: "Today's AI Task",
    aiAssistant: "AI Assistant",
    cropPlanner: "Crop Planner",
    predictBestCrops: "Predict Best Crops",
    generateTimeline: "Generate Timeline",
    analyzing: "Analyzing...",
    generating: "Generating...",
    fertPlanner: "Fertilizer Planner",
    generateFert: "Generate Fertilizer Schedule",
    building: "Building...",
    upcomingTimeline: "Upcoming Timeline",
    submitProofBtn: "Submit proof",
    analyzeCrop: "Analyze Crop Image",
    scanning: "Scanning...",
    proofUpload: "Submit proof for selected task",
    validateDecide: "Validate and decide",
    validating: "Validating...",
    assessing: "Assessing...",
    storage: "Storage Management",
    refresh: "Refresh Farm State",
    runBrain: "Run Farm Brain",
    running: "Running...",
    explainDecisions: "Explain Decisions",
    thinking: "Thinking...",
    testing: "Testing voice settings",
    close: "Close",
    sidebarDashboard: "Dashboard",
    sidebarTimeline: "Crop Timeline",
    sidebarDisease: "Disease Predictor",
    findLocation: "Finding Location...",
    locationFound: "Location Found!",
    soilScan: "Scanning Soil Properties...",
    fieldSize: "Field Size",
    estProfit: "Estimated Profit",
    duration: "Duration",
    reasoning: "AI Reasoning",
    harvestSuccess: "Harvest Completed! Ready for new field?",
    addNewField: "Add New Field"
  },
  ta: {
    appTitle: "AgriAI (வேளாண்மை)",
    whatDoYouWant: "நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?",
    growNewCrop: "புதிய பயிரை வளர்க்க",
    growNewCropDesc: "மண்ணை ஆராய்ந்து சிறந்த பயிருக்கான பரிந்துரைகளை பெறுங்கள்.",
    alreadyGrowing: "ஏற்கனவே வளரும் பயிர்",
    alreadyGrowingDesc: "பயிர் வளர்ச்சியை அறிய படங்களை பதிவேற்றவும்.",
    back: "திரும்பு",
    dashboardOverview: "பண்ணை டாஷ்போர்டு",
    weatherIntel: "வானிலை தகவல்",
    notifications: "அறிவிப்புகள்",
    todayTask: "இன்றைய வேலை",
    aiAssistant: "AI உதவியாளர்",
    cropPlanner: "பயிர் ஆலோசனைகள்",
    predictBestCrops: "சிறந்த பயிரை கணிக்க",
    generateTimeline: "அட்டவணையை உருவாக்கு",
    analyzing: "ஆராய்கிறது...",
    generating: "உருவாக்குகிறது...",
    fertPlanner: "உர திட்டம்",
    generateFert: "உர அட்டவணையை உருவாக்கு",
    building: "கட்டமைக்கிறது...",
    upcomingTimeline: "வரவிருக்கும் அட்டவணை",
    submitProofBtn: "சான்று சமர்ப்பி",
    analyzeCrop: "படத்தை பகுப்பாய்வு செய்",
    scanning: "ஸ்கேன் செய்கிறது...",
    proofUpload: "தேர்ந்தெடுத்த வேலைக்கான சான்றை சமர்ப்பிக்கவும்",
    validateDecide: "சரிபார்த்து முடிவெடு",
    validating: "சரிபார்க்கிறது...",
    assessing: "மதிப்பிடுகிறது...",
    storage: "சேமிப்பு மேலாண்மை",
    refresh: "புதுப்பி",
    runBrain: "விவசாய AI இயக்கு",
    running: "இயங்குகிறது...",
    explainDecisions: "முடிவுகளை விவரி",
    thinking: "சிந்திக்கிறது...",
    testing: "குரல் அமைப்புகளை சோதிக்கிறது",
    close: "மூடுக",
    sidebarDashboard: "டாஷ்போர்டு",
    sidebarTimeline: "பயிர் அட்டவணை",
    sidebarDisease: "நோய் கண்டறிதல்",
    findLocation: "இருப்பிடத்தை தேடுகிறது...",
    locationFound: "இருப்பிடம் கண்டறியப்பட்டது!",
    soilScan: "மண் தன்மையை ஆராய்கிறது...",
    fieldSize: "நிலத்தின் அளவு",
    estProfit: "மதிப்பிடப்பட்ட லாபம்",
    duration: "காலம்",
    reasoning: "AI விளக்கம்",
    harvestSuccess: "அறுவடை முடிந்தது! புதிய நிலத்தை சேர்க்கலாமா?",
    addNewField: "புதிய நிலத்தை சேர்"
  },
  hi: {
    appTitle: "AgriAI (कृषि)",
    whatDoYouWant: "आप क्या करना चाहते हैं?",
    growNewCrop: "नई फसल उगाएं",
    growNewCropDesc: "मिट्टी का विश्लेषण करें और बेहतरीन फसल सुझाव प्राप्त करें।",
    alreadyGrowing: "पहले से ही उग रही फसल",
    alreadyGrowingDesc: "विकास के चरण को जानने के लिए चित्र अपलोड करें।",
    back: "वापस",
    dashboardOverview: "फार्म डैशबोर्ड",
    weatherIntel: "मौसम की जानकारी",
    notifications: "सूचनाएं",
    todayTask: "आज का कार्य",
    aiAssistant: "एआई सहायक",
    cropPlanner: "फसल योजनाकार",
    predictBestCrops: "सर्वश्रेष्ठ फसल की भविष्यवाणी करें",
    generateTimeline: "समयरेखा बनाएं",
    analyzing: "विश्लेषण कर रहा है...",
    generating: "उत्पन्न कर रहा है...",
    fertPlanner: "उर्वरक योजनाकार",
    generateFert: "उर्वरक अनुसूची बनाएं",
    building: "बना रहा है...",
    upcomingTimeline: "आगामी समयरेखा",
    submitProofBtn: "प्रमाण जमा करें",
    analyzeCrop: "फसल छवि का विश्लेषण करें",
    scanning: "स्कैन कर रहा है...",
    proofUpload: "चयनित कार्य के लिए प्रमाण जमा करें",
    validateDecide: "सत्यापित करें और निर्णय लें",
    validating: "सत्यापित कर रहा है...",
    assessing: "आकलन कर रहा है...",
    storage: "भंडारण प्रबंधन",
    refresh: "फार्म स्थिति अद्यतन करें",
    runBrain: "कृषि एआई चलाएं",
    running: "चल रहा है...",
    explainDecisions: "निर्णय समझाएं",
    thinking: "सोच रहा है...",
    testing: "आवाज की सेटिंग्स का परीक्षण",
    close: "बंद करे",
    sidebarDashboard: "डैशबोर्ड",
    sidebarTimeline: "फसल समयरेखा",
    sidebarDisease: "रोग भविष्यवक्ता",
    findLocation: "स्थान ढूँढना...",
    locationFound: "स्थान मिल गया!",
    soilScan: "मिट्टी के गुणों को स्कैन करना...",
    fieldSize: "खेत का आकार",
    estProfit: "अनुमानित लाभ",
    duration: "अवधि",
    reasoning: "एआई तर्क",
    harvestSuccess: "कटाई पूरी हुई! नए खेत के लिए तैयार?",
    addNewField: "नया खेत जोड़ें"
  },
  ml: {
    appTitle: "AgriAI (കൃഷി)",
    whatDoYouWant: "നിങ്ങൾക്ക് എന്താണ് ചെയ്യേണ്ടത്?",
    growNewCrop: "പുതിയ വിള വളർത്തുക",
    growNewCropDesc: "മണ്ണ് പരിശോധിച്ച് മികച്ച വിള നിർദ്ദേശങ്ങൾ നേടുക.",
    alreadyGrowing: "നിലവിൽ വളരുന്ന വിള",
    alreadyGrowingDesc: "വളർച്ചാ ഘട്ടം അറിയാൻ ചിത്രങ്ങൾ അപ്ലോഡ് ചെയ്യുക.",
    back: "തിരികെ",
    dashboardOverview: "ഫാം ഡാഷ്ബോർഡ്",
    weatherIntel: "കാലാവസ്ഥാ അറിയിപ്പ്",
    notifications: "അറിയിപ്പുകൾ",
    todayTask: "ഇന്നത്തെ ജോലി",
    aiAssistant: "AI സഹായി",
    cropPlanner: "വിള ആസൂത്രകൻ",
    predictBestCrops: "മികച്ച വിളകൾ പ്രവചിക്കുക",
    generateTimeline: "ടൈംലൈൻ സൃഷ്ടിക്കുക",
    analyzing: "പരിശോധിക്കുന്നു...",
    generating: "സൃഷ്ടിക്കുന്നു...",
    fertPlanner: "വളപ്രയോഗം",
    generateFert: "വളം ഷെഡ്യൂൾ സൃഷ്ടിക്കുക",
    building: "നിർമ്മിക്കുന്നു...",
    upcomingTimeline: "വരാനിരിക്കുന്ന ടൈംലൈൻ",
    submitProofBtn: "തെളിവ് നൽകുക",
    analyzeCrop: "വിളയുടെ ചിത്രം വിശകലനം ചെയ്യുക",
    scanning: "സ്കാൻ ചെയ്യുന്നു...",
    proofUpload: "തിരഞ്ഞെടുത്ത ടാസ്ക്കിനായി തെളിവ് നൽകുക",
    validateDecide: "സ്ഥിരീകരിച്ച് തീരുമാനിക്കുക",
    validating: "സ്ഥിരീകരിക്കുന്നു...",
    assessing: "വിലയിരുത്തുന്നു...",
    storage: "സംഭരണ മാനേജ്മെന്റ്",
    refresh: "ഫാം പുതുക്കുക",
    runBrain: "ഫാം AI പ്രവർത്തിപ്പിക്കുക",
    running: "പ്രവർത്തിക്കുന്നു...",
    explainDecisions: "തീരുമാനങ്ങൾ വിശദീകരിക്കുക",
    thinking: "ചിന്തിക്കുന്നു...",
    testing: "ശബ്ദ ക്രമീകരണങ്ങൾ പരീക്ഷിക്കുന്നു",
    close: "അടക്കുക",
    sidebarDashboard: "ഡാഷ്ബോർഡ്",
    sidebarTimeline: "വിള ടൈംലൈൻ",
    sidebarDisease: "രോഗ പ്രവചനം",
    findLocation: "സ്ഥാനം കണ്ടെത്തുന്നു...",
    locationFound: "സ്ഥാനം കണ്ടെത്തി!",
    soilScan: "മണ്ണിന്റെ ഗുണങ്ങൾ പരിശോധിക്കുന്നു...",
    fieldSize: "സ്ഥലത്തിന്റെ വലിപ്പം",
    estProfit: "പ്രതീക്ഷിക്കുന്ന ലാഭം",
    duration: "കാലയളവ്",
    reasoning: "AI വിശകലനം",
    harvestSuccess: "വിളവെടുപ്പ് പൂർത്തിയായി! പുതിയ സ്ഥലം ചേർക്കണോ?",
    addNewField: "പുതിയ സ്ഥലം ചേർക്കുക"
  },
  te: {
    appTitle: "AgriAI (వ్యవసాయం)",
    whatDoYouWant: "మీరు ఏమి చేయాలనుకుంటున్నారు?",
    growNewCrop: "కొత్త పంట పండించండి",
    growNewCropDesc: "మట్టిని విశ్లేషించి ఉత్తమ ప్రతిపాదనలను పొందండి.",
    alreadyGrowing: "ఇప్పటికే పెరుగుతున్న పంట",
    alreadyGrowingDesc: "పెరుగుదలను అంచనా వేయడానికి చిత్రాలను అప్‌లోడ్ చేయండి.",
    back: "వెనుకకు",
    dashboardOverview: "ఫార్మ్ డాష్‌బోర్డ్",
    weatherIntel: "వాతావరణ సమాచారం",
    notifications: "నోటిఫికేషన్లు",
    todayTask: "నేటి పని",
    aiAssistant: "AI సహాయకుడు",
    cropPlanner: "పంట ప్లానర్",
    predictBestCrops: "ఉత్తమ పంటలను ఊహించండి",
    generateTimeline: "టైమ్‌లైన్‌ను సృష్టించండి",
    analyzing: "విశ్లేషిస్తోంది...",
    generating: "సృష్టిస్తోంది...",
    fertPlanner: "ఎరువుల ప్లానర్",
    generateFert: "ఎరువుల షెడ్యూల్‌ను సృష్టించండి",
    building: "నిర్మిస్తోంది...",
    upcomingTimeline: "రాబోయే టైమ్‌లైన్",
    submitProofBtn: "రుజువు సమర్పించండి",
    analyzeCrop: "చిత్రాన్ని విశ్లేషించండి",
    scanning: "స్కాన్ చేస్తోంది...",
    proofUpload: "ఎంచుకున్న పనికి రుజువు సమర్పించండి",
    validateDecide: "వాలిడేట్ చేసి నిర్ణయించండి",
    validating: "వాలిడేట్ చేస్తోంది...",
    assessing: "అంచనా వేస్తోంది...",
    storage: "నిల్వ నిర్వహణ",
    refresh: "ఫార్మ్ స్థితిని నవీకరించండి",
    runBrain: "AI నడపండి",
    running: "నడుస్తోంది...",
    explainDecisions: "నిర్ణయాలను వివరించండి",
    thinking: "ఆలోచిస్తోంది...",
    testing: "వాయిస్ సెట్టింగ్‌ల పరీక్ష",
    close: "మూసివేయండి",
    sidebarDashboard: "డాష్‌బోర్డ్",
    sidebarTimeline: "పంట టైమ్‌లైన్",
    sidebarDisease: "వ్యాధి నివారణ",
    findLocation: "స్థానాన్ని కనుగొంటోంది...",
    locationFound: "స్థానం కనుగొనబడింది!",
    soilScan: "నేల లక్షణాలను స్కాన్ చేస్తోంది...",
    fieldSize: "పొలం పరిమాణం",
    estProfit: "అంచనా లాభం",
    duration: "వ్యవధి",
    reasoning: "AI నివేదిక",
    harvestSuccess: "కోత పూర్తయింది! కొత్త పొలాన్ని జోడించాలా?",
    addNewField: "కొత్త పొలాన్ని జోడించు"
  },
};

const voiceMap = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
  ml: "ml-IN",
  te: "te-IN"
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem("agri-lang") || "en");
  const [voiceSpeed, setVoiceSpeed] = useState(() => {
    const saved = localStorage.getItem("agri-voice-speed");
    return saved ? parseFloat(saved) : 1.5; // Default to fast speech (1.5)
  });
  const [voiceVolume, setVoiceVolume] = useState(() => {
    const saved = localStorage.getItem("agri-voice-volume");
    return saved ? parseFloat(saved) : 1.0;
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    localStorage.setItem("agri-lang", lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("agri-voice-speed", voiceSpeed);
  }, [voiceSpeed]);

  useEffect(() => {
    localStorage.setItem("agri-voice-volume", voiceVolume);
  }, [voiceVolume]);

  const t = (key) => {
    return translations[lang][key] || translations["en"][key] || key;
  };

  const speak = (text, customLang = null) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = customLang || voiceMap[lang] || "en-US";
    utter.rate = voiceSpeed;        // Use dynamic voice speed
    utter.pitch = 1.0;
    utter.volume = voiceVolume;     // Use dynamic volume
    
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(utter);
  };

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const startListening = (onResult, onEnd) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceMap[lang] || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) onResult(finalTranscript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => {
      setIsListening(false);
      if (onEnd) onEnd();
    };

    try {
      recognition.start();
      return recognition;
    } catch (err) {
      setIsListening(false);
      return null;
    }
  };

  return (
    <LanguageContext.Provider value={{ 
      lang, setLang, t, 
      speak, stopSpeaking, isSpeaking,
      startListening, isListening,
      voiceSpeed, setVoiceSpeed,
      voiceVolume, setVoiceVolume
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
