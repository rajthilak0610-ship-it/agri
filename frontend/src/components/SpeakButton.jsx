import React, { useState, useEffect } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useVoice } from "../lib/VoiceContext.jsx";
import { useTranslation } from "react-i18next";

/**
 * SpeakButton - Reusable voice reading component
 * 
 * Features:
 * - Reads translated text aloud using Web Speech API
 * - Shows loading state while speaking
 * - Controls voice with speed and volume from context
 * - Respects selected language from i18next
 * - Accessible for low-literacy farmers
 * 
 * @param {string} text - The text to read aloud (should be translated)
 * @param {string} className - Optional CSS classes
 * @param {boolean} showLabel - Show text label next to icon (default: false)
 * @param {string} variant - Button style: 'icon' (default), 'compact', 'full'
 * @param {function} onStart - Callback when speaking starts
 * @param {function} onEnd - Callback when speaking ends
 * 
 * @example
 * // Basic usage with icon only
 * <SpeakButton text={t("welcome_message")} />
 * 
 * // With label
 * <SpeakButton text={t("upload_soil_report")} showLabel={true} />
 * 
 * // With custom styling
 * <SpeakButton 
 *   text={t("crop_recommendation")} 
 *   variant="full"
 *   className="w-full py-3"
 * />
 */
export default function SpeakButton({ 
  text, 
  className = "", 
  showLabel = false, 
  variant = "icon",
  onStart,
  onEnd 
}) {
  const { speak, isSpeaking, stopSpeaking } = useVoice();
  const { t } = useTranslation();
  const [isLocal, setIsLocal] = useState(false);

  // Handle speak toggle
  const handleSpeak = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (isLocal) {
      stopSpeaking();
      setIsLocal(false);
      if (onEnd) onEnd();
    } else {
      speak(text);
      setIsLocal(true);
      if (onStart) onStart();
    }
  };

  // Sync with global speaking state
  useEffect(() => {
    if (!isSpeaking && isLocal) {
      setIsLocal(false);
      if (onEnd) onEnd();
    }
  }, [isSpeaking, isLocal, onEnd]);

  if (!text) return null;

  const baseStyles = "inline-flex items-center justify-center gap-2 rounded-lg transition font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1f7a63]";

  const variants = {
    icon: "p-2 hover:bg-[#f5f8f6] text-[#57706a]",
    compact: "px-3 py-2 bg-[#f5f8f6] text-[#31524a] hover:bg-[#ebf3ef] text-sm",
    full: "w-full px-4 py-3 bg-[#1f7a63] text-white hover:bg-[#176b54] text-base"
  };

  const activeVariants = {
    icon: "bg-[#e7f0ea] text-[#1f7a63]",
    compact: "bg-[#c8e9de] text-[#1f7a63]",
    full: "bg-[#14544d] text-white"
  };

  const isActive = isSpeaking || isLocal;
  const variantStyle = isActive ? activeVariants[variant] : variants[variant];

  return (
    <button
      onClick={handleSpeak}
      disabled={!text}
      title={isActive ? t("voice.stopReading") : t("voice.readAloud")}
      aria-label={isActive ? `${t("voice.stopReading")}: ${text.substring(0, 50)}` : `${t("voice.readAloud")}: ${text.substring(0, 50)}`}
      aria-pressed={isActive}
      className={`${baseStyles} ${variantStyle} ${className} ${!text ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {isActive ? (
        <VolumeX className="h-4 w-4 animate-pulse" />
      ) : (
        <Volume2 className="h-4 w-4" />
      )}
      {showLabel && (
        <span>{isActive ? t("voice.listening") : t("voice.speak")}</span>
      )}
    </button>
  );
}
