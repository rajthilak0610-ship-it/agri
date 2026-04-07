const LANG_CODES = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
  te: "te-IN",
  kn: "kn-IN",
  bn: "bn-IN",
  mr: "mr-IN",
  ml: "ml-IN",
};

export const voiceService = {
  speak(text, lang = "en") {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_CODES[lang] || "en-IN";
    utterance.rate = 0.85;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  },

  stop() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  },

  listen(lang = "en") {
    return new Promise((resolve, reject) => {
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition) return reject(new Error("Speech not supported"));
      const recognition = new Recognition();
      recognition.lang = LANG_CODES[lang] || "en-IN";
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => resolve(event.results[0][0].transcript);
      recognition.onerror = (event) => reject(new Error(event.error || "Speech recognition error"));
      recognition.start();
    });
  },

  attachToElement(text, lang) {
    return () => this.speak(text, lang);
  },
};
