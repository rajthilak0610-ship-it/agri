import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { VoiceProvider } from "./lib/VoiceContext.jsx";
import { UserProvider } from "./context/UserContext.jsx";
import { FarmerProvider } from "./context/FarmerContext.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import {
  PublicRoute,
  SetupRoute,
  AppRoute,
} from "./components/ProtectedRoute.jsx";
import AppShell from "./components/system/AppShell.jsx";
import GlobalNotifier from "./components/GlobalNotifier.jsx";
import GlobalA11yEnhancer from "./components/GlobalA11yEnhancer.jsx";
import { GlobalFarmProvider } from "./context/GlobalFarmContext.jsx";
import FarmEventManager from "./components/system/FarmEventManager.jsx";

const SignupPage = lazy(() => import("./pages/SignupPage.jsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const SetupWizardPage = lazy(() => import("./pages/SetupWizardPage.jsx"));
const FarmDashboard = lazy(() => import("./dashboard/FarmDashboard.jsx"));
const SoilAnalysisPage = lazy(() => import("./pages/SoilAnalysisPage.jsx"));
const CropRecommendationPage = lazy(() => import("./pages/CropRecommendationPage.jsx"));
const CropTimelinePageNew = lazy(() => import("./pages/CropTimelinePageNew.jsx"));
const DiseasePredictorPageNew = lazy(() => import("./pages/DiseasePredictorPageNew.jsx"));
const KnowledgeCenterPage = lazy(() => import("./pages/KnowledgeCenterPage.jsx"));
const AIAssistantPage = lazy(() => import("./pages/AIAssistantPage.jsx"));
const CKSDashboardPage = lazy(() => import("./pages/CKSDashboardPage.jsx"));
const FarmSummaryPage = lazy(() => import("./pages/FarmSummaryPage.jsx"));

/**
 * App.jsx - Netflix-style preview architecture
 * 
 * FLOW:
 * 1. VISITOR -> / (Dashboard in PREVIEW mode - public view, location auto-detecting)
 * 2. Click "Login to Unlock" -> LoginModal appears (instant name-based login)
 * 3. LOGIN -> / (Dashboard in ACTIVE mode - full access)
 * 4. SETUP_COMPLETE -> Full AppShell navigation available
 */

function RoutedApp() {
  return (
    <Router>
      <Suspense fallback={<div className="m-4 rounded-[16px] bg-[#f7faf8] p-3 text-sm text-[#58706a]">Loading...</div>}>
        <Routes>
          <Route
            path="/"
            element={
              <AppRoute>
                <FarmDashboard />
              </AppRoute>
            }
          />
          
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />

          <Route
            path="/signup"
            element={
              <PublicRoute>
                <SignupPage />
              </PublicRoute>
            }
          />

          {/* Setup Routes - requires login, but setup NOT complete */}
          <Route
            path="/setup-wizard"
            element={
              <SetupRoute>
                <SetupWizardPage />
              </SetupRoute>
            }
          />

          {/* Application Routes - requires login AND setup complete */}
          <Route
            path="/*"
            element={
              <AppRoute>
                <AppShell>
                  <Routes>
                    <Route path="/soil-analysis" element={<SoilAnalysisPage />} />
                    <Route path="/crop-recommendation" element={<CropRecommendationPage />} />
                    <Route path="/timeline" element={<CropTimelinePageNew />} />
                    <Route path="/disease" element={<DiseasePredictorPageNew />} />
                    <Route path="/knowledge-center" element={<KnowledgeCenterPage />} />
                    <Route path="/cks-dashboard" element={<CKSDashboardPage />} />
                    <Route path="/assistant" element={<AIAssistantPage />} />
                    <Route path="/farm-summary" element={<FarmSummaryPage />} />
                    {/* Catch-all within AppShell */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </AppShell>
              </AppRoute>
            }
          />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    const savedLanguage =
      localStorage.getItem("preferredLanguage") ||
      localStorage.getItem("app_lang") ||
      localStorage.getItem("lang") ||
      "en";
    if (i18n.language !== savedLanguage) {
      i18n.changeLanguage(savedLanguage);
    }
  }, [i18n]);

  return (
    <ErrorBoundary>
      <h1 data-i18n="welcome" className="sr-only" />
      <UserProvider>
        <VoiceProvider>
          <GlobalFarmProvider>
            <FarmerProvider>
              <GlobalA11yEnhancer />
              <GlobalNotifier />
              <FarmEventManager />
              <RoutedApp />
            </FarmerProvider>
          </GlobalFarmProvider>
        </VoiceProvider>
      </UserProvider>
    </ErrorBoundary>
  );
}
