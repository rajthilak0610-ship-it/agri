import React, { useState, useLayoutEffect } from "react";
import { X, MapPin, ChevronRight } from "lucide-react";
import { useUser } from "../context/UserContext.jsx";
import { ActionButton } from "./system/FarmDesignSystem.jsx";

/**
 * LoginModal - Instant name-based login (no OTP)
 * 
 * Simple single-step flow:
 * 1. Name entry + farming experience selection
 * 2. Auto-login and redirect on submit
 * 
 * Takes less than 5 seconds ⚡
 */
export default function LoginModal({ isOpen, onClose }) {
  const { loginWithName, detectedLocation, locationLoading } = useUser();

  const [name, setName] = useState("");
  const [farmingExperience, setFarmingExperience] = useState("experienced");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  /**
   * Reset modal when closed
   */
  useLayoutEffect(() => {
    if (!isOpen) {
      setName("");
      setFarmingExperience("experienced");
      setError("");
      setLoading(false);
    }
  }, [isOpen]);

  /**
   * Handle "Start Farming" click - instant login
   */
  const handleStartFarming = async (e) => {
    if (e) e.preventDefault();

    // Validate name
    if (!name || name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters)");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const result = await loginWithName({
        name: name.trim(),
        farmingExperience,
        latitude: detectedLocation.latitude,
        longitude: detectedLocation.longitude,
        locationName: detectedLocation.location_name,
      });

      if (result.success) {
        // Auto-close modal on success
        onClose();
      } else {
        setError(result.error || "Login failed. Please try again.");
      }
    } catch (err) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      {/* Modal Container */}
      <div className="relative w-full max-w-md rounded-[32px] border border-white/20 bg-white/95 p-8 shadow-2xl backdrop-blur-xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-6 top-6 rounded-[12px] p-2 hover:bg-black/5 transition"
          aria-label="Close"
        >
          <X className="h-5 w-5 text-black/60" />
        </button>

        {/* Heading */}
        <div className="space-y-2 mb-8 pr-8">
          <h2 className="text-3xl font-bold tracking-tight text-[#14312b]">
            Start Your Smart Farming Journey
          </h2>
          <p className="text-sm text-[#58706a]">Takes less than 5 seconds ⚡</p>
        </div>

        {/* Location Display */}
        {!locationLoading && (
          <div className="mb-6 flex items-center gap-2 rounded-[16px] bg-green-500/10 border border-green-500/20 px-4 py-3">
            <MapPin className="h-5 w-5 text-green-600 flex-shrink-0" />
            <span className="text-sm font-medium text-green-700">
              📍 {detectedLocation.location_name || "Detecting location..."}
            </span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleStartFarming} className="space-y-5">
          {/* Name Input */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#14312b]">
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(""); // Clear error on input
              }}
              placeholder="e.g., Rajesh Kumar"
              className="w-full rounded-[14px] border border-[#d0d9d5] bg-white px-4 py-3 text-[#14312b] placeholder-[#9ba39f] focus:border-[#1f7a63] focus:outline-none focus:ring-2 focus:ring-[#1f7a63]/20 transition"
              disabled={loading}
              autoFocus
            />
          </div>

          {/* Farming Experience */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-[#14312b]">
              Your Farming Experience
            </label>
            <div className="space-y-2">
              {[
                { value: "experienced", label: "👨‍🌾 Experienced Farmer", description: "I farm regularly" },
                { value: "beginner", label: "🌱 New Farmer", description: "Just starting out" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setFarmingExperience(option.value);
                    setError("");
                  }}
                  className={`w-full rounded-[12px] border-2 p-3 text-left transition ${
                    farmingExperience === option.value
                      ? "border-[#1f7a63] bg-[#1f7a63]/10"
                      : "border-[#d0d9d5] bg-white hover:border-[#1f7a63]/50"
                  } disabled:opacity-50`}
                  disabled={loading}
                >
                  <div className="font-medium text-[#14312b]">{option.label}</div>
                  <div className="text-xs text-[#58706a]">{option.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-[12px] border border-red-300 bg-red-50 px-4 py-3 flex gap-3">
              <div className="h-5 w-5 rounded-full bg-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <ActionButton
            size="lg"
            onClick={handleStartFarming}
            disabled={loading || !name.trim()}
            className="w-full mt-6"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Logging in...
              </>
            ) : (
              <>
                Start Farming
                <ChevronRight className="h-4 w-4" />
              </>
            )}
          </ActionButton>
        </form>

        {/* Footer text */}
        <p className="mt-5 text-center text-xs text-[#58706a]">
          No passwords, no complexity. Just farming. 🌾
        </p>
      </div>
    </div>
  );
}
