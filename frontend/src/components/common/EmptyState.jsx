import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { ActionButton } from "../system/FarmDesignSystem.jsx";

export const EmptyState = ({ 
  title = "No data found", 
  message = "We couldn't find any information for this section.", 
  icon = <AlertCircle size={48} className="text-gray-300" />,
  onRetry 
}) => (
  <div className="flex flex-col items-center justify-center rounded-[32px] bg-white/50 p-12 text-center border-2 border-dashed border-gray-100">
    <div className="mb-6 rounded-full bg-white p-6 shadow-sm">{icon}</div>
    <h3 className="text-xl font-bold tracking-tight text-gray-900">{title}</h3>
    <p className="mt-2 max-w-xs text-sm font-medium text-gray-500 leading-relaxed">{message}</p>
    {onRetry && (
      <ActionButton onClick={onRetry} className="mt-8 scale-110">
        <RefreshCw size={16} />
        Try again
      </ActionButton>
    )}
  </div>
);

export const ErrorState = ({ error, onRetry }) => (
  <EmptyState
    title="Something went wrong"
    message={error?.message || "We encountered an error while loading your farm data."}
    onRetry={onRetry}
  />
);
