import React, { useState, useRef, useEffect } from "react";
import { Mic, MicOff, Send, MessageSquare, Loader2, Sparkles, ChevronUp, Volume2, Camera } from "lucide-react";
import { useTranslation } from "react-i18next";
import "./AIChat.css";
import { useVoice } from "../../lib/VoiceContext.jsx";
import { useFarmer } from "../../context/FarmerContext.jsx";
import { aiOrchestrator } from "../../services/aiOrchestrator.js";
import { APP_EVENTS, emitAppEvent } from "../../utils/appEvents.js";
import { useGlobalFarm } from "../../context/GlobalFarmContext.jsx";


function uid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const voiceLangMap = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
  ml: "ml-IN",
};

export default function AIChat() {
  const { t } = useTranslation();
  const { speak, stopSpeaking, isSpeaking, startListening, isListening, voiceEnabled } = useVoice();
  const { farmerCtx } = useFarmer();
  const { addConversation } = useGlobalFarm();
  
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "greet-1",
      role: "assistant",
      text: t("aiChat.greeting", "Hi! I can help with crop guidance, soil advice, diseases, and farming tips."),
    },
  ]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const photoInputRef = useRef(null);

  const inputDisabled = loading || isListening;
  const selectedLanguage = farmerCtx?.language || localStorage.getItem("app_lang") || "en";
  const currentLanguage = voiceLangMap[selectedLanguage] || "en-IN";

  const speakNative = (text) => {
    const message = String(text || "").trim();
    if (!message || typeof window === "undefined" || !window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(message);
    utter.lang = currentLanguage;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, isListening, isSpeaking]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      recognitionRef.current?.stop?.();
    };
  }, [stopSpeaking]);

  const sendMessage = async (text, inputMode) => {
    const trimmed = (text || "").trim();
    if (!trimmed) return;

    setErrorBanner("");

    setMessages((prev) => [...prev, { id: uid(), role: "user", text: trimmed }]);
    addConversation("user", trimmed);
    setDraft("");
    setLoading(true);

    try {
      const assistantId = uid();
      const history = messages.map((item) => ({
        role: item.role,
        text: item.text,
      }));

      setMessages((prev) => [...prev, { id: assistantId, role: "assistant", text: "" }]);

      const replyText = await aiOrchestrator.chat(trimmed, history, farmerCtx, (partial) => {
        setMessages((prev) =>
          prev.map((message) => (message.id === assistantId ? { ...message, text: partial } : message)),
        );
      });

      if (!replyText) {
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantId ? { ...message, text: t("aiChat.error") } : message,
          ),
        );
      }
      if (replyText) {
        emitAppEvent(APP_EVENTS.AI_RESPONSE, { message: replyText, variant: "info" });
        addConversation("assistant", replyText);
      }

      setLoading(false);

      // Auto-read AI response if voice is enabled or if input was via voice
      if (voiceEnabled || inputMode === "voice") {
        const spokenText = replyText || t("aiChat.error");
        speak(spokenText);
        speakNative(spokenText);
      }
    } catch (err) {
      const errorMessage = t("aiChat.connectionError");
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", text: errorMessage }]);
      setLoading(false);
      setErrorBanner(t("aiChat.backendError"));
      emitAppEvent(APP_EVENTS.APP_WARNING, { message: errorMessage, variant: "error" });
      
      // Read error message aloud
      if (voiceEnabled) {
        speak(errorMessage);
      }
    }
  };

  const startOrStopListening = () => {
    if (isListening) {
      recognitionRef.current?.stop?.();
      return;
    }
    
    stopSpeaking();
    const NativeRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
    if (NativeRecognition) {
      const recognition = new NativeRecognition();
      recognition.lang = currentLanguage;
      recognition.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          sendMessage(transcript, "voice");
        }
      };
      recognition.onerror = () => setErrorBanner(t("aiChat.connectionError"));
      recognitionRef.current = recognition;
      recognition.start();
      return;
    }

    recognitionRef.current = startListening(async (final) => {
      const transcript = (final || "").trim();
      if (!transcript) return;

      setErrorBanner("");
      setDraft(transcript);
      setMessages((prev) => [...prev, { id: uid(), role: "user", text: transcript }]);
      addConversation("user", transcript);
      setLoading(true);

      try {
        const voiceRes = await aiOrchestrator.voiceChat(transcript, farmerCtx);
        const reply = String(voiceRes?.reply || t("aiChat.connectionError")).trim();
        setMessages((prev) => [...prev, { id: uid(), role: "assistant", text: reply }]);
        emitAppEvent(APP_EVENTS.AI_RESPONSE, { message: reply, variant: "info" });
        addConversation("assistant", reply);
        if (voiceRes?.speakAloud !== false) {
          speak(reply);
          speakNative(reply);
        }
      } catch (_err) {
        const fallback = t("aiChat.connectionError");
        setMessages((prev) => [...prev, { id: uid(), role: "assistant", text: fallback }]);
        setErrorBanner(t("aiChat.backendError"));
        emitAppEvent(APP_EVENTS.APP_WARNING, { message: fallback, variant: "error" });
        if (voiceEnabled) speak(fallback);
      } finally {
        setLoading(false);
      }
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputDisabled) return;
    sendMessage(draft, "text");
  };

  const readFileAsBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
      reader.onerror = () => reject(new Error("file_read_failed"));
      reader.readAsDataURL(file);
    });

  const formatPhotoReply = (data) => {
    if (!data) return t("aiChat.connectionError");
    const chunks = [
      data.observations ? `Observations: ${data.observations}` : "",
      data.warnings ? `Warnings: ${data.warnings}` : "",
      data.recommendations ? `Recommendations: ${data.recommendations}` : "",
    ].filter(Boolean);

    if (chunks.length > 0) return chunks.join("\n");
    if (data.analysis) return data.analysis;
    return t("aiChat.connectionError");
  };

  const handlePhotoPick = async (event) => {
    const file = event.target.files?.[0];
    if (!file || loading) return;

    setErrorBanner("");
    setMessages((prev) => [...prev, { id: uid(), role: "user", text: `Photo uploaded: ${file.name}` }]);
    addConversation("user", `Photo uploaded: ${file.name}`);
    setLoading(true);

    try {
      const b64 = await readFileAsBase64(file);
      const photoRes = await aiOrchestrator.imageAnalysis({
        image: b64,
        question: "Analyze this crop image and explain health status, likely issue, treatment, and fertilizer advice.",
        farmerCtx,
        lang: farmerCtx?.language || "en",
      });
      const reply = formatPhotoReply(photoRes);
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", text: reply }]);
      emitAppEvent(APP_EVENTS.DISEASE_FOUND, { message: reply, variant: "warning" });
      addConversation("assistant", reply);
      if (voiceEnabled) speak(reply);
    } catch (_err) {
      const fallback = t("aiChat.connectionError");
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", text: fallback }]);
      setErrorBanner(t("aiChat.backendError"));
      emitAppEvent(APP_EVENTS.APP_WARNING, { message: fallback, variant: "error" });
      if (voiceEnabled) speak(fallback);
    } finally {
      setLoading(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  };

  if (!open) {
    return (
      <button type="button" className="aiChatLauncher dark" onClick={() => setOpen(true)} aria-label="Open AI Agriculture Assistant">
        <MessageSquare className="aiChatLauncherIcon" />
        <span className="sr-only">Open AI Assistant</span>
      </button>
    );
  }

  return (
    <div className="aiChatWidget" role="region" aria-label="AI Agriculture Assistant">
      <div className="aiChatHeader">
        <div className="aiChatHeaderLeft">
          <span className="aiChatBrandIcon" aria-hidden="true">
            <Sparkles className="aiChatBrandSvg" />
          </span>
          <div className="aiChatTitleWrap">
            <div className="aiChatTitle">{t("aiChat.title")}</div>
            <div className="aiChatSubtitle">
              {isListening ? t("aiChat.listening") : isSpeaking ? t("aiChat.speaking") : loading ? t("aiChat.thinking") : t("aiChat.askSubtitle")}
            </div>
          </div>
        </div>

        <div className="aiChatHeaderRight">
          <button type="button" className="aiChatCollapseBtn light" onClick={() => setOpen(false)} aria-label="Minimize chat">
            <ChevronUp className="aiChatCollapseIcon" />
            <span className="sr-only">Minimize Chat</span>
          </button>
        </div>
      </div>

      <div className="aiChatMessages" role="log" aria-label="Chat messages">
        {messages.map((m) => (
          <div key={m.id} className={`aiChatBubble ${m.role === "user" ? "aiChatBubbleUser" : "aiChatBubbleAssistant"}`}>
            <div className="flex justify-between items-start gap-2">
              <span className="flex-1">{m.text}</span>
              {m.role === "assistant" && (
                <button 
                   onClick={() => speak(m.text)}
                   className="light text-slate-400 hover:text-green-600 transition-colors"
                   aria-label="Speak message"
                >
                  <Volume2 className="w-4 h-4" />
                  <span className="sr-only">Speak Message</span>
                </button>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="aiChatBubble aiChatBubbleAssistant aiChatTyping">
            <Loader2 className="aiChatSpinner" aria-hidden="true" />
            <span>{t("aiChat.thinking")}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {errorBanner ? <div className="aiChatErrorBanner">{errorBanner}</div> : null}

      <form className="aiChatComposer" onSubmit={handleSubmit}>
        <button
          type="button"
          className="aiChatMicBtn light"
          onClick={() => photoInputRef.current?.click()}
          aria-label="Upload crop photo"
          disabled={loading || isListening}
        >
          <Camera className="aiChatMicIcon" />
          <span className="sr-only">Upload Crop Image</span>
        </button>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoPick}
          disabled={loading || isListening}
        />

        <button
          type="button"
          className={`aiChatMicBtn light ${isListening ? "aiChatMicBtnListening" : ""}`}
          onClick={startOrStopListening}
          aria-label={isListening ? "Stop microphone" : "Start microphone"}
          disabled={loading}
        >
          {isListening ? <MicOff className="aiChatMicIcon" /> : <Mic className="aiChatMicIcon" />}
          <span className="sr-only">{isListening ? "Stop Voice Assistant" : "Start Voice Assistant"}</span>
        </button>

        <input
          className="aiChatInput"
          placeholder={isListening ? t("aiChat.listening") : t("aiChat.placeholder")}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={inputDisabled}
        />

        <button type="submit" className="aiChatSendBtn dark" disabled={inputDisabled || !draft.trim()} aria-label="Send message">
          <Send className="aiChatSendIcon" />
          <span className="sr-only">Send Message</span>
        </button>
      </form>
    </div>
  );
}

