import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { LanguageProvider, useLanguage } from "./lib/LanguageContext.jsx";
import Sidebar from "./components/Sidebar/Sidebar.jsx";
import FarmerHome from "./pages/FarmerHome.jsx";
import CropRecommendationPage from "./pages/CropRecommendationPage.jsx";
import CropTimelinePageNew from "./pages/CropTimelinePageNew.jsx";
import DiseasePredictorPageNew from "./pages/DiseasePredictorPageNew.jsx";
import AIAssistantPage from "./pages/AIAssistantPage.jsx";
import FloatingAssistant from "./chat_assistant/FloatingAssistant.jsx";
import { Settings, Volume2 } from "lucide-react";

/**
 * Farmer-Friendly Top Bar
 * Shows language settings and voice controls
 */
const TopBar = () => {
  const { lang, setLang, voiceSpeed, setVoiceSpeed, voiceVolume, setVoiceVolume, speak } = useLanguage();
  const [showSettings, setShowSettings] = useState(false);

  const languages = [
    { code: 'en', label: 'English', nativeName: 'English' },
    { code: 'ta', label: 'தமிழ்', nativeName: 'Tamil' },
    { code: 'hi', label: 'हिंदी', nativeName: 'Hindi' },
    { code: 'ml', label: 'മലയാളം', nativeName: 'Malayalam' },
    { code: 'te', label: 'తెలుగు', nativeName: 'Telugu' }
  ];

  const handleLanguageChange = (newLang) => {
    setLang(newLang);
    const selectedLang = languages.find(l => l.code === newLang);
    speak(`${selectedLang.nativeName} language selected`, null);
  };

  return (
    <header className="h-16 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 flex items-center justify-between sticky top-0 z-40 border-b-4 border-green-700 shadow-lg">
      {/* Logo Area */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">🌾</span>
        <span className="text-xl font-black">AgriAI</span>
      </div>

      {/* Settings Area */}
      <div className="relative">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-3 rounded-xl bg-white/20 hover:bg-white/30 transition-all text-white font-black text-sm flex items-center gap-2"
        >
          <Settings size={20} />
          <span className="hidden sm:inline">Settings</span>
        </button>

        {showSettings && (
          <div className="absolute right-0 top-full mt-2 w-80 bg-white text-gray-900 border-2 border-green-300 rounded-3xl shadow-2xl p-6 z-50">
            <h3 className="font-black text-lg text-gray-900 mb-6 flex items-center gap-2">
              <Settings size={20} /> Settings
            </h3>

            {/* Language Selection */}
            <div className="mb-6">
              <label className="block text-sm font-black text-gray-600 uppercase mb-3">🌐 Language</label>
              <div className="grid grid-cols-2 gap-2">
                {languages.map(l => (
                  <button
                    key={l.code}
                    onClick={() => {
                      handleLanguageChange(l.code);
                      setShowSettings(false);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-black transition-all ${
                      lang === l.code
                        ? 'bg-green-600 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Speed */}
            <div className="mb-6">
              <label className="block text-sm font-black text-gray-600 uppercase mb-3">
                🎙️ Voice Speed: {voiceSpeed.toFixed(1)}x
              </label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={voiceSpeed}
                onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                className="w-full accent-green-600 cursor-pointer"
              />
              <div className="flex gap-2 mt-2">
                {[1, 1.5, 2].map(speed => (
                  <button
                    key={speed}
                    onClick={() => setVoiceSpeed(speed)}
                    className={`text-xs px-3 py-1 rounded font-bold transition-all ${
                      Math.abs(voiceSpeed - speed) < 0.1
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* Volume */}
            <div className="mb-6">
              <label className="block text-sm font-black text-gray-600 uppercase mb-3">
                🔊 Volume: {Math.round(voiceVolume * 100)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={voiceVolume}
                onChange={(e) => setVoiceVolume(parseFloat(e.target.value))}
                className="w-full accent-green-600 cursor-pointer"
              />
            </div>

            {/* Test Voice Button */}
            <button
              onClick={() => {
                speak("Voice settings updated. Ready to help with your farming!", null);
              }}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-black py-3 rounded-xl text-sm transition-all mb-3"
            >
              🔊 Test Voice
            </button>

            <button
              onClick={() => setShowSettings(false)}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-black py-2 rounded-xl text-sm transition-all"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

/**
 * Main Layout Component
 */
const Layout = ({ children }) => {
  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar - Farmer-friendly navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Bar */}
        <TopBar />

        {/* Page Content */}
        {children}

        {/* Floating Assistant */}
        <FloatingAssistant />
      </div>
    </div>
  );
};

/**
 * Main App Component
 */
const AppContent = () => {
  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            <Layout>
              <FarmerHome />
            </Layout>
          }
        />
        <Route
          path="/crop-recommendation"
          element={
            <Layout>
              <CropRecommendationPage />
            </Layout>
          }
        />
        <Route
          path="/timeline"
          element={
            <Layout>
              <CropTimelinePageNew />
            </Layout>
          }
        />
        <Route
          path="/disease"
          element={
            <Layout>
              <DiseasePredictorPageNew />
            </Layout>
          }
        />
        <Route
          path="/assistant"
          element={
            <Layout>
              <AIAssistantPage />
            </Layout>
          }
        />
      </Routes>
    </Router>
  );
};

/**
 * Root App with Language Provider
 */
export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
