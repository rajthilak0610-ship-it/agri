import React, { useState, useEffect } from "react";
import { X, CheckCircle, Zap } from "lucide-react";
import { ActionButton } from "./system/FarmDesignSystem.jsx";

/**
 * AnalysisFeedbackModal - Shows AI analysis feedback and credit earned after photo upload
 */
export default function AnalysisFeedbackModal({ isOpen, onClose, feedback, creditsEarned = 1, dayNumber, taskName }) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const feedbackMessages = [
    "Excellent work! Your field looks healthy. Keep it up! 🌾",
    "Great effort! The crop is developing well. Stay consistent! 💪",
    "You're doing great! This is exactly how it should look. 👏",
    "Perfect! Your farming practices are showing results. 🎯",
    "Outstanding! The field metrics are right on track. 🚀",
    "Expert work! Your attention to detail is paying off. ⭐",
  ];

  const randomFeedback = feedbackMessages[Math.floor(Math.random() * feedbackMessages.length)];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      {/* Modal Container */}
      <div className="relative w-full max-w-md rounded-[32px] border border-[#1f7a63]/20 bg-white p-8 shadow-2xl overflow-hidden">
        {/* Confetti-like background animation */}
        {showConfetti && (
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="absolute animate-pulse"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animation: `ping ${0.5 + Math.random() * 0.5}s cubic-bezier(0, 0, 0.2, 1) 1`,
                }}
              >
                ✨
              </div>
            ))}
          </div>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[10px] p-2 hover:bg-[#f0f0f0] transition"
          aria-label="Close"
        >
          <X className="h-5 w-5 text-[#58706a]" />
        </button>

        {/* Success Icon */}
        <div className="flex justify-center mb-4">
          <div className="relative">
            <div className="absolute inset-0 bg-[#1f7a63]/20 rounded-full blur-lg animate-pulse" />
            <div className="relative flex items-center justify-center h-16 w-16 rounded-full bg-[#e8f5ed] text-[#1f7a63]">
              <CheckCircle className="h-10 w-10" />
            </div>
          </div>
        </div>

        {/* Task Info */}
        <div className="text-center mb-6">
          <p className="text-sm text-[#58706a] mb-2">Day {dayNumber}</p>
          <h2 className="text-2xl font-bold text-[#14312b] mb-2">{taskName}</h2>
          <p className="text-sm text-[#6f857f]">✅ Task Completed</p>
        </div>

        {/* AI Feedback */}
        <div className="bg-[#f0fded] border border-[#1f7a63]/20 rounded-[16px] p-5 mb-6">
          <p className="text-sm text-[#14312b] leading-relaxed">
            {feedback || randomFeedback}
          </p>
        </div>

        {/* Credits Earned */}
        <div className="bg-gradient-to-r from-[#fff5e1] to-[#ffead5] rounded-[16px] p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#f59e0b]" />
              <span className="font-semibold text-[#14312b]">Carbon Credits Earned</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-3xl font-bold text-[#f59e0b]">+{creditsEarned}</span>
              <span className="text-lg">⚡</span>
            </div>
          </div>
        </div>

        {/* Status Message */}
        <div className="text-center mb-6 p-3 bg-[#e8f5ed] rounded-[12px]">
          <p className="text-sm font-medium text-[#1f7a63]">
            Status: <span className="font-bold">COMPLETED</span> ✓
          </p>
        </div>

        {/* Action Button */}
        <ActionButton size="lg" onClick={onClose} className="w-full">
          Continue Farming 🌾
        </ActionButton>
      </div>
    </div>
  );
}
