import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Loader2, MapPin, Phone, Ruler, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useUser } from "../context/UserContext.jsx";
import { getFullLocation } from "../lib/geolocation.js";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ta", label: "Tamil" },
  { code: "ml", label: "Malayalam" },
  { code: "hi", label: "Hindi" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginWithName, detectedLocation: initialLocation, language, setLanguage } = useUser();
  const { t, i18n } = useTranslation();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [farmSize, setFarmSize] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [locStatus, setLocStatus] = useState("idle");
  const [locData, setLocData] = useState({ lat: null, lon: null, name: null });

  useEffect(() => {
    i18n.changeLanguage(language);
  }, [language, i18n]);

  useEffect(() => {
    if (initialLocation?.latitude) {
      setLocData({
        lat: initialLocation.latitude,
        lon: initialLocation.longitude,
        name: initialLocation.location_name,
      });
      setLocStatus("found");
    }
  }, [initialLocation]);

  const canSubmit = useMemo(() => name.trim().length >= 2 && phone.trim().length === 10, [name, phone]);

  const fetchLocationManual = async () => {
    setLocStatus("fetching");
    try {
      const pos = await getFullLocation();
      setLocData({
        lat: pos.latitude,
        lon: pos.longitude,
        name: pos.location_name,
      });
      setLocStatus("found");
      setError("");
    } catch (err) {
      setLocStatus("error");
      setError(err.message || "Failed to fetch location.");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      setError("Please ensure name and 10-digit phone number are entered.");
      return;
    }

    let finalLat = locData.lat;
    let finalLon = locData.lon;
    let finalLocName = locData.name;

    if (locStatus === "idle") {
      setLocStatus("fetching");
      try {
        const pos = await getFullLocation();
        finalLat = pos.latitude;
        finalLon = pos.longitude;
        finalLocName = pos.location_name;
        setLocData({ lat: finalLat, lon: finalLon, name: finalLocName });
        setLocStatus("found");
      } catch {
        setLocStatus("error");
      }
    }

    setError("");
    setLoading(true);
    const result = await loginWithName({
      name: name.trim(),
      phone: phone.trim(),
      farmSize: farmSize.trim(),
      farmingExperience: "experienced",
      latitude: finalLat,
      longitude: finalLon,
      locationName: finalLocName,
    });
    setLoading(false);

    if (!result.success) {
      setError(result.error || "Login failed. Please try again.");
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f7f5] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-[#d9e2dd] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#14312b]">
              {t("login.title", { defaultValue: "AgriClaim AI" })}
            </h1>
            <p className="mt-1 text-sm text-[#58706a]">
              {t("login.subtitle", { defaultValue: "Farmer Portal - Sign In to Continue" })}
            </p>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-lg border border-[#d0d9d5] bg-white px-2 py-2 text-xs text-[#14312b] focus:border-[#1f7a63] focus:outline-none"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <label className="block text-sm font-medium text-[#14312b]">
            {t("login.farmerName", { defaultValue: "Farmer Name" })}
            <div className="relative mt-1">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b8d86]" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("login.farmerNamePlaceholder", { defaultValue: "Enter your full name" })}
                className="w-full rounded-lg border border-[#d0d9d5] py-2.5 pl-9 pr-3 text-sm text-[#14312b] outline-none focus:border-[#1f7a63] focus:ring-2 focus:ring-[#1f7a63]/20"
              />
            </div>
          </label>

          <label className="block text-sm font-medium text-[#14312b]">
            {t("login.phoneNumber", { defaultValue: "Phone Number" })}
            <div className="relative mt-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b8d86]" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder={t("login.phonePlaceholder", { defaultValue: "10-digit mobile number" })}
                className="w-full rounded-lg border border-[#d0d9d5] py-2.5 pl-9 pr-3 text-sm text-[#14312b] outline-none focus:border-[#1f7a63] focus:ring-2 focus:ring-[#1f7a63]/20"
              />
            </div>
          </label>

          <label className="block text-sm font-medium text-[#14312b]">
            {t("login.farmSize", { defaultValue: "Farm Size (Acres)" })}
            <div className="relative mt-1">
              <Ruler className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b8d86]" />
              <input
                type="number"
                value={farmSize}
                onChange={(e) => setFarmSize(e.target.value)}
                placeholder={t("login.farmSizePlaceholder", { defaultValue: "e.g. 2.5" })}
                step="0.1"
                min="0"
                className="w-full rounded-lg border border-[#d0d9d5] py-2.5 pl-9 pr-3 text-sm text-[#14312b] outline-none focus:border-[#1f7a63] focus:ring-2 focus:ring-[#1f7a63]/20"
              />
            </div>
          </label>

          <div className="rounded-lg border border-[#d0d9d5] bg-[#f7faf8] p-3">
            <div className="flex items-center gap-2 text-sm text-[#3f5650]">
              <MapPin className="h-4 w-4 text-[#1f7a63]" />
              {locStatus === "idle" && t("login.locIdle", { defaultValue: "Location not fetched yet." })}
              {locStatus === "fetching" && t("login.locFetching", { defaultValue: "Detecting your location..." })}
              {locStatus === "error" && t("login.locError", { defaultValue: "Could not fetch location. Proceeding without it." })}
              {locStatus === "found" && (
                <span>
                  {locData.name || "Location found"} ({locData.lat?.toFixed(4)}, {locData.lon?.toFixed(4)})
                </span>
              )}
            </div>

            {locStatus !== "found" && (
              <button
                type="button"
                onClick={fetchLocationManual}
                disabled={locStatus === "fetching"}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#1f7a63] px-3 py-2 text-sm font-medium text-[#1f7a63] hover:bg-[#1f7a63]/5 disabled:opacity-60"
              >
                {locStatus === "fetching" ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                {locStatus === "fetching"
                  ? t("login.btnFetching", { defaultValue: "Fetching Location..." })
                  : t("login.btnGetLoc", { defaultValue: "Get Location manually" })}
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !canSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1f7a63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#19644f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t("login.submitBtn", { defaultValue: "Login / Continue" })}
          </button>
        </form>
      </div>
    </div>
  );
}
