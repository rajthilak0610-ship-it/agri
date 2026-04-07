import React, { useState } from "react";
import { Bell, Menu, Mic, Settings2, User, Waves, X } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useVoice } from "../../lib/VoiceContext.jsx";
import FloatingAssistant from "../../chat_assistant/FloatingAssistant.jsx";
import { ActionButton, cn } from "./FarmDesignSystem.jsx";
import { APP_EVENTS, emitAppEvent } from "../../utils/appEvents.js";
import { getLang, setLang } from "../../i18n/i18n.js";
import { toSupportedLanguage } from "../../i18n/translations.js";

const navItems = [
  { label: "navigation.dashboard", fallback: "Dashboard", path: "/" },
  { label: "navigation.soilAnalysis", fallback: "Soil Analysis", path: "/soil-analysis" },
  { label: "navigation.cropRecommendation", fallback: "Crop Recommendation", path: "/crop-recommendation" },
  { label: "navigation.timeline", fallback: "Timeline", path: "/timeline" },
  { label: "navigation.disease", fallback: "Disease", path: "/disease" },
  { label: "navigation.knowledgeCenter", fallback: "Knowledge Center", path: "/knowledge-center" },
  { label: "navigation.cksDashboard", fallback: "CKS Dashboard", path: "/cks-dashboard" },
  { label: "navigation.farmSummary", fallback: "Farm Summary", path: "/farm-summary" },
];

function ProfilePanel({ onClose }) {
  const { t, i18n } = useTranslation();
  const { voiceSpeed, setVoiceSpeed, voiceVolume, setVoiceVolume, speak } = useVoice();
  const activeLanguage = toSupportedLanguage(i18n.language || getLang());

  return (
    <div className="agri-card absolute right-0 top-[calc(100%+12px)] z-50 w-[320px] rounded-[28px] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6d857f]">{t('dashboard.farmerProfile') || 'Farmer profile'}</p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-[#14312b]">{t('voice.languageAndVoice') || 'Language and voice'}</h3>
        </div>
        <button onClick={onClose} className="light rounded-full bg-[#f2f7f4] p-2 text-[#57706a] transition hover:bg-[#e7f0ea]" aria-label="Close profile panel">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#708781]">{t('language')}</p>
        <select
          id="languageSwitcher"
          value={activeLanguage}
          onChange={(e) => {
            const selected = setLang(e.target.value);
            speak(`${selected} selected`);
            emitAppEvent(APP_EVENTS.APP_INFO, {
              message: `${selected} language enabled.`,
              variant: "info",
            });
          }}
          className="mt-3 w-full rounded-[18px] border border-[#d7e3de] bg-[#f5f8f6] px-3 py-2 text-sm font-semibold text-[#31524a] outline-none"
        >
          <option value="en">English</option>
          <option value="ta">{"\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD"}</option>
          <option value="ml">{"\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02"}</option>
          <option value="hi">{"\u0939\u093F\u0928\u094D\u0926\u0940"}</option>
        </select>
      </div>

      <div className="mt-5">
        <label className="text-xs font-semibold uppercase tracking-[0.22em] text-[#708781]">{t('voice.voiceSpeed')} {voiceSpeed.toFixed(1)}x</label>
        <input
          type="range"
          min="0.7"
          max="2"
          step="0.1"
          value={voiceSpeed}
          onChange={(event) => setVoiceSpeed(parseFloat(event.target.value))}
          className="mt-3 w-full accent-[#1f7a63]"
        />
      </div>

      <div className="mt-5">
        <label className="text-xs font-semibold uppercase tracking-[0.22em] text-[#708781]">{t('voice.voiceVolume')} {Math.round(voiceVolume * 100)}%</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={voiceVolume}
          onChange={(event) => setVoiceVolume(parseFloat(event.target.value))}
          className="mt-3 w-full accent-[#1f7a63]"
        />
      </div>

      <ActionButton className="mt-5 w-full" onClick={() => speak("Voice settings updated. Your farm assistant is ready.")}>
        <Waves className="h-4 w-4" />
        Test voice
      </ActionButton>
    </div>
  );
}

export default function AppShell({ children }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="agri-app-shell">
      <header className="agri-top-nav">
        <div className="agri-glass rounded-[30px] px-4 py-3 md:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-[linear-gradient(135deg,#1f7a63,#8dc8a4)] text-white shadow-[0_18px_35px_rgba(31,122,99,0.2)]">
                <Waves className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6c847d]">{t('appSubtitle')}</p>
                <h1 className="truncate text-lg font-semibold tracking-tight text-[#14312b] md:text-xl">{t('appTitle')}</h1>
              </div>
            </div>

            <nav className="hidden items-center gap-2 lg:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      "rounded-full px-4 py-2.5 text-sm font-semibold transition",
                      isActive ? "bg-white text-[#174f46] shadow-sm" : "text-[#58716b] hover:bg-white/70 hover:text-[#174f46]",
                    )
                  }
                >
                  {t(item.label, { defaultValue: item.fallback || item.label })}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <ActionButton variant="ghost" size="sm" className="hidden md:inline-flex" onClick={() => navigate("/assistant")}>
                <Mic className="h-4 w-4" />
                {t('navigation.assistant')}
              </ActionButton>
              <button className="light relative rounded-full bg-white/70 p-3 text-[#56706a] transition hover:bg-white" aria-label="Notifications">
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#1f7a63]" />
                <span className="sr-only">Notifications</span>
              </button>
              <div className="relative">
                <button
                  onClick={() => setProfileOpen((value) => !value)}
                  className="light flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f6fbf8,#e7f3ed)] text-[#174f46] shadow-sm transition hover:bg-white"
                  aria-label="Farmer profile"
                >
                  <User className="h-4 w-4" />
                  <span className="sr-only">Farmer Profile</span>
                </button>
                {profileOpen ? <ProfilePanel onClose={() => setProfileOpen(false)} /> : null}
              </div>
              <button
                onClick={() => setMenuOpen((value) => !value)}
                className="light rounded-full bg-white/70 p-3 text-[#56706a] transition hover:bg-white lg:hidden"
                aria-label="Toggle navigation menu"
              >
                {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                <span className="sr-only">{menuOpen ? "Close Menu" : "Open Menu"}</span>
              </button>
            </div>
          </div>

          {menuOpen ? (
            <div className="mt-4 border-t border-white/70 pt-4 lg:hidden">
              <div className="grid gap-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "rounded-[18px] px-4 py-3 text-sm font-semibold transition",
                        isActive ? "bg-white text-[#174f46]" : "bg-white/55 text-[#58716b]",
                      )
                    }
                  >
                    {t(item.label, { defaultValue: item.fallback || item.label })}
                  </NavLink>
                ))}
              </div>
              <ActionButton variant="ghost" className="mt-3 w-full justify-center" onClick={() => {
                setMenuOpen(false);
                navigate("/assistant");
              }}>
                <Mic className="h-4 w-4" />
                {t('navigation.assistant')}
              </ActionButton>
            </div>
          ) : null}
        </div>
      </header>

      <main key={location.pathname} className="agri-page-wrap page-shell">
        {children}
      </main>

      <FloatingAssistant />
    </div>
  );
}
