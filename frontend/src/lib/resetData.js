/**
 * Data Reset Utility (Phase 8)
 * 
 * Clears all local application data to simulate a fresh install/new user experience.
 */
export const resetAppData = () => {
  const keys = [
    "agri-logged-in",
    "agri-onboarding-completed",
    "agri-setup-completed",
    "agri-farmer-profile",
    "agri-selected-crops",
    "farmLang",
    "agri-voice-enabled"
  ];
  
  keys.forEach(key => localStorage.removeItem(key));
  
  // Reload the application to return to the login state
  window.location.href = "/login";
};
