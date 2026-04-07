import React from "react";
import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useUser } from "../context/UserContext.jsx";

function InlineAuthHint({ title }) {
  return <div className="m-4 rounded-[16px] bg-[#f7faf8] p-3 text-sm text-[#58706a]">{title}</div>;
}

/**
 * PublicRoute - Only accessible when NOT logged in (e.g. /login)
 */
export function PublicRoute({ children }) {
  const { isLoggedIn, isSetupCompleted, authLoading } = useUser();
  
  if (authLoading) return <InlineAuthHint title="AI is thinking..." />;

  if (isLoggedIn) {
    if (!isSetupCompleted) return <Navigate to="/setup-wizard" replace />;
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}

/**
 * SetupRoute - Requires login AND that setup is NOT completed.
 */
export function SetupRoute({ children }) {
  const { isLoggedIn, isSetupCompleted, authLoading } = useUser();

  if (authLoading) return <InlineAuthHint title="AI is thinking..." />;

  if (!isLoggedIn) return <Navigate to="/login" replace />;
  
  if (isSetupCompleted) {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}

/**
 * AppRoute - Requires login AND setup completion.
 * If not setup, redirect to setup wizard.
 */
export function AppRoute({ children }) {
  const { isLoggedIn, isSetupCompleted, authLoading } = useUser();

  if (authLoading) return <InlineAuthHint title="AI is thinking..." />;

  if (!isLoggedIn) return <Navigate to="/login" replace />;
  
  if (!isSetupCompleted) {
    return <Navigate to="/setup-wizard" replace />;
  }

  return children || <Outlet />;
}
