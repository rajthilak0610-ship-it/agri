import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useVoice } from "../lib/VoiceContext.jsx";

/**
 * VoiceControlButton - Global voice mute/unmute button for AI responses
 * 
 * Features:
 * - Toggle auto-reading of AI responses
 * - Shows current voice state
 * - Persistent preference in localStorage
 * - Accessible with aria labels
 * 
 * @example
 * <VoiceControlButton />
 */
export default function VoiceControlButton() {
  const { voiceEnabled, toggleVoice, queue } = useVoice();

  return (
    <button
      onClick={toggleVoice}
      title={voiceEnabled ? "Mute AI voice responses" : "Unmute AI voice responses"}
      aria-label={`${voiceEnabled ? "Mute" : "Unmute"} AI voice responses. ${queue.length} messages pending.`}
      aria-pressed={voiceEnabled}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-2 transition font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${
        voiceEnabled
          ? "bg-[#1f7a63] text-white hover:bg-[#176b54] focus:ring-[#1f7a63]"
          : "bg-[#f5f8f6] text-[#57706a] hover:bg-[#ebf3ef] focus:ring-[#1f7a63]"
      }`}
    >
      {voiceEnabled ? (
        <>
          <Volume2 className="h-4 w-4" />
          <span>Voice On</span>
          {queue.length > 0 && (
            <span className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
              {queue.length}
            </span>
          )}
        </>
      ) : (
        <>
          <VolumeX className="h-4 w-4" />
          <span>Voice Off</span>
        </>
      )}
    </button>
  );
}
