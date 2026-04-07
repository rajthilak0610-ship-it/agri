import React, { createContext, useContext, useMemo } from "react";
import { useUser } from "./UserContext.jsx";
import { toSupportedLanguage } from "../i18n/translations.js";

const FarmerContext = createContext(null);

function resolveLanguage(input) {
  return toSupportedLanguage(input);
}

export function FarmerProvider({ children }) {
  const { farmerProfile, user, selectedCrops, language } = useUser();

  const farmerCtx = useMemo(() => {
    const stored = localStorage.getItem("agri-farm-state");
    let farmState = {};
    try {
      farmState = stored ? JSON.parse(stored) : {};
    } catch {
      farmState = {};
    }

    const liveLang = resolveLanguage(localStorage.getItem("lang") || localStorage.getItem("farmLang") || language);

    return {
      name: farmerProfile?.name || user?.name || "Farmer",
      village: farmState.village || "Unknown",
      district: farmState.district || farmerProfile?.location_name || "Unknown",
      state: farmState.state || "Unknown",
      farmSize: farmState.fieldSize || farmState.farmSize || "5",
      soilType: farmState.soilType || "Loamy",
      irrigation: farmState.irrigation || "Canal + Borewell",
      crops: (selectedCrops || []).map((crop) => crop.name || crop.cropName).filter(Boolean),
      season: farmState.season || "Current",
      language: liveLang,
      experience: farmerProfile?.farming_experience || "experienced",
    };
  }, [farmerProfile, user, selectedCrops, language]);

  return <FarmerContext.Provider value={{ farmerCtx }}>{children}</FarmerContext.Provider>;
}

export function useFarmer() {
  const context = useContext(FarmerContext);
  if (!context) throw new Error("useFarmer must be used within FarmerProvider");
  return context;
}
