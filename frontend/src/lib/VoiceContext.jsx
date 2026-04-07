import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { speak as speakTTS, stopSpeak as stopTTS } from "../services/ttsService.js";

/**
 * VoiceContext - Global voice system for auto-speaking AI responses + voice input
 * 
 * Integration with i18next:
 * - Gets current language from i18next (i18n.language)
 * - Uses Web Speech API with language-specific voices
 * - Respects i18next language changes
 * 
 * Features:
 * - Manages global voice preferences (enabled/disabled)
 * - Auto-read AI chatbot messages
 * - Respects selected language from i18next
 * - Queues voice messages for sequential playback
 * - Speech recognition for voice input
 * - Mute button interface
 */

const VoiceContext = createContext();

// Voice code mapping for i18next languages to Web Speech API language codes
const voiceLanguageMap = {
  en: "en-IN",
  ta: "ta-IN", 
  hi: "hi-IN",
  ml: "ml-IN",
  te: "te-IN"
};

export const VoiceProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    const saved = localStorage.getItem("agri-voice-enabled");
    return saved !== null ? JSON.parse(saved) : true;
  });
  
  const [voiceSpeed, setVoiceSpeed] = useState(() => {
    const saved = localStorage.getItem("agri-voice-speed");
    return saved ? parseFloat(saved) : 1.5;
  });

  const [voiceVolume, setVoiceVolume] = useState(() => {
    const saved = localStorage.getItem("agri-voice-volume");
    return saved ? parseFloat(saved) : 1.0;
  });
  
  const [queue, setQueue] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Persist settings to localStorage
  useEffect(() => {
    localStorage.setItem("agri-voice-enabled", JSON.stringify(voiceEnabled));
  }, [voiceEnabled]);

  useEffect(() => {
    localStorage.setItem("agri-voice-speed", voiceSpeed);
  }, [voiceSpeed]);

  useEffect(() => {
    localStorage.setItem("agri-voice-volume", voiceVolume);
  }, [voiceVolume]);

  const speak = useCallback(async (text) => {
    const message = String(text || "").trim();
    if (!message) return;
    setIsSpeaking(true);
    try {
      await speakTTS(message, i18n.language);
    } finally {
      setIsSpeaking(false);
    }
  }, [i18n.language, voiceSpeed, voiceVolume]);

  /**
   * Stop current speech
   */
  const stopSpeaking = useCallback(() => {
    stopTTS();
    setIsSpeaking(false);
  }, []);

  /**
   * Start speech recognition/listening with i18next language
   */
  const startListening = useCallback((onResult, onEnd) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.error("Speech recognition not supported in this browser.");
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceLanguageMap[i18n.language] || "en-IN";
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
      console.error("Error starting speech recognition:", err);
      return null;
    }
  }, [i18n.language]);

  // Process queue - speak one message at a time
  useEffect(() => {
    if (!voiceEnabled || queue.length === 0 || isSpeaking) return;

    const currentMessage = queue[0];
    if (currentMessage) {
      setIsPlaying(true);
      speak(currentMessage);
    }
  }, [queue, voiceEnabled, isSpeaking, speak]);

  // Remove message from queue when speaking ends
  useEffect(() => {
    if (!isSpeaking && isPlaying && queue.length > 0) {
      setQueue((prev) => prev.slice(1));
      setIsPlaying(false);
    }
  }, [isSpeaking, isPlaying, queue]);

  /**
   * Toggle global voice for AI responses
   */
  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const newState = !prev;
      if (!newState) {
        stopSpeaking();
        setQueue([]);
        setIsPlaying(false);
      }
      return newState;
    });
  }, [stopSpeaking]);

  /**
   * Add message to voice queue to be spoken
   */
  const speakMessage = useCallback((message) => {
    if (!message || !voiceEnabled) return;
    setQueue((prev) => [...prev, message]);
  }, [voiceEnabled]);

  /**
   * Skip current message and play next
   */
  const skipMessage = useCallback(() => {
    stopSpeaking();
    setIsPlaying(false);
    setQueue((prev) => prev.slice(1));
  }, [stopSpeaking]);

  /**
   * Clear all pending messages
   */
  const clearQueue = useCallback(() => {
    stopSpeaking();
    setQueue([]);
    setIsPlaying(false);
  }, [stopSpeaking]);

  return (
    <VoiceContext.Provider
      value={{
        // Voice output state
        voiceEnabled,
        queue,
        isPlaying,
        isSpeaking,
        
        // Voice input state
        isListening,
        
        // Settings
        voiceSpeed,
        voiceVolume,
        
        // Voice output methods
        toggleVoice,
        speakMessage,
        skipMessage,
        clearQueue,
        speak,
        stopSpeaking,
        setVoiceSpeed,
        setVoiceVolume,
        
        // Voice input methods
        startListening,
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
};

export const useVoice = () => {
  const context = useContext(VoiceContext);
  if (!context) {
    throw new Error("useVoice must be used within VoiceProvider");
  }
  return context;
};

