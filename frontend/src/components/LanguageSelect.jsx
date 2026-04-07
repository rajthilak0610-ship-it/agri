import React from "react";
import { useTranslation } from "react-i18next";
import { Globe, Check } from "lucide-react";
import { cn } from "./system/FarmDesignSystem.jsx";

const languages = [
  { code: "en", name: "English", native: "English" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "ml", name: "Malayalam", native: "മലയാളం" }
];

export default function LanguageSelect({ variant = "default", className }) {
  const { i18n, t } = useTranslation();
  const currentLanguage = i18n.language || "en";

  const handleLanguageChange = (code) => {
    i18n.changeLanguage(code);
    localStorage.setItem("preferredLanguage", code);
    localStorage.setItem("lang", code); // Sync with legacy if needed
  };

  if (variant === "compact") {
    return (
      <div className={cn("flex flex-wrap gap-2", className)}>
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all",
              currentLanguage === lang.code
                ? "bg-[#1f7a63] text-white shadow-md shadow-[#1f7a63]/20"
                : "bg-white/70 text-[#58716b] hover:bg-white hover:text-[#1f7a63]"
            )}
          >
            <span>{lang.native}</span>
            {currentLanguage === lang.code && <Check className="h-3 w-3" />}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center gap-2 text-[#58716b]">
        <Globe className="h-4 w-4" />
        <span className="text-xs font-bold uppercase tracking-widest">{t("language") || "Language"}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            className={cn(
              "group relative flex flex-col items-start rounded-2xl border-2 p-3 text-left transition-all",
              currentLanguage === lang.code
                ? "border-[#1f7a63] bg-[#f0f9f6] text-[#14312b]"
                : "border-transparent bg-white/50 text-[#58716b] hover:border-[#d7e3de] hover:bg-white"
            )}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">{lang.name}</span>
            <span className="mt-0.5 text-sm font-bold">{lang.native}</span>
            {currentLanguage === lang.code && (
              <div className="absolute right-2 top-2 rounded-full bg-[#1f7a63] p-0.5 text-white">
                <Check className="h-2.5 w-2.5" />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
