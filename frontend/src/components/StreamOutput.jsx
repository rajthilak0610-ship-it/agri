import React from "react";

export function StreamOutput({ text, loading, error, emptyLabel = "Results will appear here", className = "" }) {
  if (error) {
    return (
      <div className={`rounded-[20px] border border-[#f5d8d3] bg-[#fff3f1] p-4 text-sm text-[#a55246] ${className}`}>
        {error}
      </div>
    );
  }

  if (!text && !loading) {
    return (
      <div className={`rounded-[20px] border border-[#e4ece7] bg-[#f7faf8] p-4 text-sm text-[#58706a] ${className}`}>
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className={`rounded-[20px] border border-[#e4ece7] bg-[#f7faf8] p-4 text-sm leading-7 text-[#14312b] whitespace-pre-wrap ${className}`}>
      {text}
      {loading ? <span className="inline-block ml-1 animate-pulse">...</span> : null}
    </div>
  );
}
