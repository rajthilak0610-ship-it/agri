import React from "react";

export const CardSkeleton = () => (
  <div className="agri-card animate-pulse">
    <div className="h-48 w-full rounded-2xl bg-gray-200/50" />
    <div className="mt-4 h-6 w-3/4 rounded bg-gray-200" />
    <div className="mt-2 h-4 w-1/2 rounded bg-gray-200" />
  </div>
);

export const TimelineSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    {[1, 2, 3].map((i) => (
      <div key={i} className="flex gap-4">
        <div className="h-12 w-12 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/4 rounded bg-gray-200" />
          <div className="h-20 w-full rounded-xl bg-gray-200/50" />
        </div>
      </div>
    ))}
  </div>
);

export const PageLoading = () => (
  <div className="flex h-64 flex-col items-center justify-center space-y-4">
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#1f7a63] border-t-transparent" />
    <p className="text-sm font-medium text-gray-500 animate-pulse">Loading farm data...</p>
  </div>
);
