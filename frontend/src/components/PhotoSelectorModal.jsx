import React, { useState } from "react";
import { X, Camera, Trash2 } from "lucide-react";
import { ActionButton } from "./system/FarmDesignSystem.jsx";

/**
 * PhotoSelectorModal - Select and manage photos for a task
 * Shows checkboxes, on check it ticks and disappears
 */
export default function PhotoSelectorModal({ isOpen, onClose, dayNumber, taskName, onPhotoSelect }) {
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [availablePhotos] = useState([
    { id: 1, name: "Photo 1", date: "Today" },
    { id: 2, name: "Photo 2", date: "Yesterday" },
    { id: 3, name: "Photo 3", date: "2 days ago" },
    { id: 4, name: "Photo 4", date: "3 days ago" },
    { id: 5, name: "Photo 5", date: "Last week" },
  ]);

  const handlePhotoCheck = (photoId) => {
    // Add to selected and animate out
    setSelectedPhotos([...selectedPhotos, photoId]);
    
    // After animation, call callback and close modal
    setTimeout(() => {
      onPhotoSelect(photoId);
      onClose();
    }, 300);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      {/* Modal Container */}
      <div className="relative w-full max-w-md rounded-[24px] border border-[#d7e6dd] bg-white p-6 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[10px] p-2 hover:bg-[#f0f0f0] transition"
          aria-label="Close"
        >
          <X className="h-5 w-5 text-[#58706a]" />
        </button>

        {/* Header */}
        <div className="space-y-1 pr-8">
          <h2 className="text-2xl font-bold text-[#14312b]">
            📸 Select Photo
          </h2>
          <p className="text-sm text-[#58706a]">
            Day {dayNumber}: {taskName}
          </p>
        </div>

        {/* Photo List */}
        <div className="mt-6 space-y-3 max-h-[300px] overflow-y-auto">
          {availablePhotos.map((photo) => {
            const isSelected = selectedPhotos.includes(photo.id);
            
            return (
              <button
                key={photo.id}
                onClick={() => handlePhotoCheck(photo.id)}
                className={`w-full rounded-[16px] border-2 p-3 text-left transition ${
                  isSelected
                    ? "border-[#1f7a63] bg-[#1f7a63]/10 opacity-0 scale-95"
                    : "border-[#d7e6dd] bg-[#f9fbfa] hover:border-[#1f7a63] hover:bg-[#edf5f1]"
                } ${isSelected ? "pointer-events-none" : ""}`}
                style={{
                  transitionProperty: "opacity, transform, border, background",
                  transitionDuration: "300ms",
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#e8f5ed] text-[#1f7a63]">
                      <Camera className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#14312b]">{photo.name}</p>
                    <p className="text-xs text-[#9ba39f]">{photo.date}</p>
                  </div>
                  <div className={`flex h-5 w-5 items-center justify-center rounded border-2 ${
                    isSelected 
                      ? "border-[#1f7a63] bg-[#1f7a63]" 
                      : "border-[#d0d9d5] bg-white"
                  }`}>
                    {isSelected && (
                      <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Camera Capture */}
        <div className="mt-6 rounded-[16px] bg-[#f7faf8] p-4">
          <p className="text-sm font-semibold text-[#14312b] mb-3">Or capture new photo</p>
          <label className="flex cursor-pointer items-center justify-center rounded-[12px] border-2 border-dashed border-[#1f7a63] bg-[#edf5f1] px-4 py-3 transition hover:bg-[#e0ebe7]">
            <Camera className="h-5 w-5 text-[#1f7a63] mr-2" />
            <span className="text-sm font-medium text-[#1f7a63]">Take Photo</span>
            <input
              type="file"
              accept="image/*"
              capture={true}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  onPhotoSelect(e.target.files[0].name);
                  onClose();
                }
              }}
            />
          </label>
        </div>

        {/* Footer Info */}
        <p className="mt-4 text-center text-xs text-[#9ba39f]">
          Click to select, it ticks and disappears ✓
        </p>
      </div>
    </div>
  );
}
