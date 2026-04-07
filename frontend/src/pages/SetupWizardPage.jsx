import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Droplets, Globe, Languages, Library, Mic, Sprout, Wind } from "lucide-react";
import { useUser } from "../context/UserContext.jsx";
import { useTranslation } from "react-i18next";
import { ActionButton, PageSectionHeader, AICard, StatusIndicatorBadge } from "../components/system/FarmDesignSystem.jsx";
import { setLanguage as setUILanguage } from "../i18n.js";

const CROPS = [
  { id: "rice", name: "Paddy/Rice", icon: "🌾", category: "Grain" },
  { id: "wheat", name: "Wheat", icon: "🌽", category: "Grain" },
  { id: "turmeric", name: "Turmeric", icon: "🟡", category: "Spice" },
  { id: "maize", name: "Maize/Corn", icon: "🌽", category: "Grain" },
  { id: "tomato", name: "Tomato", icon: "🍅", category: "Vegetable" },
  { id: "onion", name: "Onion", icon: "🧅", category: "Vegetable" },
  { id: "cotton", name: "Cotton", icon: "☁️", category: "Fiber" },
  { id: "sugarcane", name: "Sugarcane", icon: "🌾", category: "Sugar" },
];

const SOIL_TYPES = ["Alluvial", "Red", "Black", "Laterite", "Desert", "Mountain"];

export default function SetupWizardPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, completeSetup, setLanguage, setVoiceEnabled } = useUser();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    farmSize: "",
    soilType: "Alluvial",
    irrigationAvailable: true,
    selectedCrops: [],
    language: "en",
    voiceEnabled: true
  });

  const nextStep = () => setStep(s => Math.min(s + 1, 4));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const handleCropToggle = (crop) => {
    setFormData(prev => {
      const exists = prev.selectedCrops.find(c => c.id === crop.id);
      return {
        ...prev,
        selectedCrops: exists 
          ? prev.selectedCrops.filter(c => c.id !== crop.id)
          : [...prev.selectedCrops, crop]
      };
    });
  };

  const handleFinish = async () => {
    const result = await completeSetup(formData);
    if (result.success) {
      navigate("/");
    } else {
      alert("Failed to save settings: " + result.error);
    }
  };

  const handleLanguageSelect = (lang) => {
    setFormData(prev => ({ ...prev, language: lang }));
    setUILanguage(lang);
    setLanguage(lang);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f0f4f2]">
      {/* Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1.5 bg-gray-200 z-50">
        <div 
          className="h-full bg-[#1f7a63] transition-all duration-500 ease-out"
          style={{ width: `${(step / 4) * 100}%` }}
        />
      </div>

      <div className="flex-1 px-6 py-12">
        <div className="mx-auto max-w-3xl">
          
          {/* Step 1: Farm Details */}
          {step === 1 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <PageSectionHeader
                eyebrow="Step 1 of 4"
                title="Tell us about your farm"
                description="This helps the AI calibrate recommendations for your specific land."
              />
              
              <AICard className="p-8 space-y-8">
                <div className="grid gap-8 md:grid-cols-2">
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-[#14312b] uppercase tracking-wider">Farm Size (Acres)</label>
                    <input
                      type="number"
                      value={formData.farmSize}
                      onChange={(e) => setFormData(prev => ({ ...prev, farmSize: e.target.value }))}
                      className="w-full rounded-[20px] border-2 border-[#d9ebe2] bg-white px-5 py-4 text-xl font-semibold text-[#14312b] focus:border-[#1f7a63] outline-none transition-all"
                      placeholder="e.g. 5"
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-[#14312b] uppercase tracking-wider">Soil Type</label>
                    <select
                      value={formData.soilType}
                      onChange={(e) => setFormData(prev => ({ ...prev, soilType: e.target.value }))}
                      className="w-full rounded-[20px] border-2 border-[#d9ebe2] bg-white px-5 py-4 text-lg font-semibold text-[#14312b] focus:border-[#1f7a63] outline-none appearance-none transition-all"
                    >
                      {SOIL_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                    </select>
                  </div>
                </div>

                <div className="pt-4">
                  <label className="text-sm font-bold text-[#14312b] uppercase tracking-wider mb-4 block">Irrigation Availability</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setFormData(prev => ({ ...prev, irrigationAvailable: true }))}
                      className={`flex items-center justify-center gap-3 p-5 rounded-[24px] border-2 font-bold transition-all ${
                        formData.irrigationAvailable ? "bg-[#1f7a63] text-white border-[#1f7a63]" : "bg-white text-[#14312b] border-[#d9ebe2]"
                      }`}
                    >
                      <Droplets className="h-5 w-5" />
                      Yes, Available
                    </button>
                    <button
                      onClick={() => setFormData(prev => ({ ...prev, irrigationAvailable: false }))}
                      className={`flex items-center justify-center gap-3 p-5 rounded-[24px] border-2 font-bold transition-all ${
                        !formData.irrigationAvailable ? "bg-[#1f7a63] text-white border-[#1f7a63]" : "bg-white text-[#14312b] border-[#d9ebe2]"
                      }`}
                    >
                      <Wind className="h-5 w-5" />
                      No / Rainfed
                    </button>
                  </div>
                </div>
              </AICard>

              <div className="flex justify-end pt-4">
                <ActionButton size="lg" onClick={nextStep} className="px-12 py-7 rounded-[22px] text-xl">
                  Next Step
                  <ArrowRight className="h-6 w-6" />
                </ActionButton>
              </div>
            </div>
          )}

          {/* Step 2: Crop Selection */}
          {step === 2 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <PageSectionHeader
                eyebrow="Step 2 of 4"
                title="What are you growing?"
                description="Select all crops currently planted or planned for this season."
              />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {CROPS.map(crop => {
                  const isSelected = formData.selectedCrops.find(c => c.id === crop.id);
                  return (
                    <button
                      key={crop.id}
                      onClick={() => handleCropToggle(crop)}
                      className={`relative overflow-hidden rounded-[32px] p-6 text-left transition-all duration-300 ${
                        isSelected 
                          ? "bg-[#1f7a63] text-white shadow-xl scale-[1.02]" 
                          : "bg-white text-[#14312b] border-2 border-white hover:border-[#1f7a63]/30 shadow-sm"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <span className="text-4xl">{crop.icon}</span>
                        {isSelected && <div className="bg-white rounded-full p-1"><Check className="h-4 w-4 text-[#1f7a63]" /></div>}
                      </div>
                      <h3 className="text-lg font-bold">{crop.name}</h3>
                      <p className={`text-sm ${isSelected ? "text-white/70" : "text-gray-500"}`}>{crop.category}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between items-center pt-8">
                <button onClick={prevStep} className="flex items-center gap-2 font-bold text-[#1f7a63] px-6 py-3">
                  <ArrowLeft className="h-5 w-5" /> Back
                </button>
                <div className="flex items-center gap-4">
                  <p className="text-sm font-bold text-gray-500">{formData.selectedCrops.length} Crops Selected</p>
                  <ActionButton size="lg" onClick={nextStep} className="px-12 py-7 rounded-[22px] text-xl">
                    Continue
                    <ArrowRight className="h-6 w-6" />
                  </ActionButton>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Language */}
          {step === 3 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <PageSectionHeader
                eyebrow="Step 3 of 4"
                title="Choose your language"
                description="AgriAI will speak and display information in your preferred tongue."
              />

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { code: "en", name: "English", native: "English", icon: <Globe className="h-8 w-8" /> },
                  { code: "ta", name: "Tamil", native: "தமிழ்", icon: <Languages className="h-8 w-8" /> },
                  { code: "hi", name: "Hindi", native: "हिन्दी", icon: <Wind className="h-8 w-8" /> },
                  { code: "ml", name: "Malayalam", native: "\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02", icon: <Library className="h-8 w-8" /> },
                ].map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => handleLanguageSelect(lang.code)}
                    className={`flex flex-col items-center justify-center gap-4 p-10 rounded-[40px] border-4 transition-all ${
                      formData.language === lang.code 
                        ? "border-[#1f7a63] bg-[#e8f5ed] text-[#1f7a63]" 
                        : "border-white bg-white text-gray-400 hover:border-gray-200"
                    }`}
                  >
                    <div className={formData.language === lang.code ? "text-[#1f7a63]" : "text-gray-300"}>
                      {lang.icon}
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-black">{lang.native}</p>
                      <p className="text-sm font-bold opacity-60">{lang.name}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex justify-between items-center pt-8">
                <button onClick={prevStep} className="flex items-center gap-2 font-bold text-[#1f7a63] px-6 py-3">
                  <ArrowLeft className="h-5 w-5" /> Back
                </button>
                <ActionButton size="lg" onClick={nextStep} className="px-12 py-7 rounded-[22px] text-xl">
                  Go to Voice
                  <ArrowRight className="h-6 w-6" />
                </ActionButton>
              </div>
            </div>
          )}

          {/* Step 4: Voice Preferences */}
          {step === 4 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <PageSectionHeader
                eyebrow="Step 4 of 4"
                title="AI Voice Assistant"
                description="Enable hands-free mode to hear your farm updates narrated out loud."
              />

              <AICard className="p-10 text-center space-y-8">
                <div className={`mx-auto flex h-32 w-32 items-center justify-center rounded-full transition-all duration-500 ${
                  formData.voiceEnabled ? "bg-green-100 text-[#1f7a63] scale-110 shadow-lg" : "bg-gray-100 text-gray-400"
                }`}>
                  <Mic className={`h-16 w-16 ${formData.voiceEnabled ? "animate-pulse" : ""}`} />
                </div>
                
                <div className="max-w-md mx-auto">
                  <h3 className="text-2xl font-bold text-[#14312b]">
                    {formData.voiceEnabled ? "Voice Assistant Enabled" : "Voice Assistant Disabled"}
                  </h3>
                  <p className="mt-3 text-gray-500 leading-relaxed font-medium">
                    When enabled, your farm advisor will speak to you in {formData.language === "en"
                      ? "English"
                      : formData.language === "ta"
                        ? "Tamil"
                        : formData.language === "hi"
                          ? "Hindi"
                          : formData.language === "ml" ? "Malayalam"
                            : "English"}.
                  </p>
                </div>

                <div className="flex justify-center pt-4">
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, voiceEnabled: !prev.voiceEnabled }))}
                    className={`relative inline-flex h-14 w-28 items-center rounded-full transition-colors focus:outline-none ${
                      formData.voiceEnabled ? "bg-[#1f7a63]" : "bg-gray-300"
                    }`}
                  >
                    <span 
                      className={`inline-block h-10 w-10 transform rounded-full bg-white transition-transform duration-300 ${
                        formData.voiceEnabled ? "translate-x-16" : "translate-x-2"
                      }`} 
                    />
                  </button>
                </div>
              </AICard>

              <div className="flex justify-between items-center pt-8">
                <button onClick={prevStep} className="flex items-center gap-2 font-bold text-[#1f7a63] px-6 py-3">
                  <ArrowLeft className="h-5 w-5" /> Back
                </button>
                <ActionButton size="lg" onClick={handleFinish} className="px-16 py-8 rounded-[24px] text-2xl shadow-2xl">
                  Finish Setup
                  <Check className="h-8 w-8" />
                </ActionButton>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

