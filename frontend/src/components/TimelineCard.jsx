import React, { useState } from 'react';
import { Camera, Volume2 } from 'lucide-react';
import AutoMedia from "./AutoMedia.jsx";

/**
 * TimelineCard - Farm calendar day card
 * Shows daily task with visual status
 */
export const TimelineCard = ({ 
  day, 
  title, 
  instruction,
  image,
  status = 'good', // good, warning, danger
  onUploadPhoto,
  onPlayVoice,
  taskIcon,
  waterNeeded,
  fertilizerNeeded
}) => {
  const [photoUploaded, setPhotoUploaded] = useState(false);

  const statusColors = {
    good: { bg: 'bg-green-100', border: 'border-green-400', text: 'text-green-700', badge: '✓ All Good' },
    warning: { bg: 'bg-yellow-100', border: 'border-yellow-400', text: 'text-yellow-700', badge: '⚠ Check Soon' },
    danger: { bg: 'bg-red-100', border: 'border-red-400', text: 'text-red-700', badge: '❌ Action Needed' }
  };

  const colors = statusColors[status];

  return (
    <div className={`rounded-2xl border-2 p-6 min-w-80 flex-shrink-0 ${colors.bg} ${colors.border}`}>
      {/* Header: Day + Status */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="text-4xl font-black text-gray-800">
            {day}
          </div>
          <div>
            <p className="text-xs font-bold text-gray-600 uppercase">Day</p>
            <p className={`text-sm font-black ${colors.text}`}>{colors.badge}</p>
          </div>
        </div>
        {taskIcon && <span className="text-4xl">{taskIcon}</span>}
      </div>

      {/* Illustration */}
      {image && (
        <div className="w-full h-32 rounded-xl mb-4 overflow-hidden bg-gray-300">
          <AutoMedia
            imageSrc={image}
            alt={title}
            className="hero-media w-full h-full object-cover"
          />
        </div>
      )}

      {/* Task Title */}
      <h4 className="text-xl font-black text-gray-900 mb-2">
        {title}
      </h4>

      {/* Simple Instruction */}
      <p className="text-base text-gray-700 mb-4 leading-relaxed">
        {instruction}
      </p>

      {/* Water & Fertilizer Indicators */}
      {(waterNeeded || fertilizerNeeded) && (
        <div className="flex gap-3 mb-4">
          {waterNeeded && (
            <div className="flex items-center gap-2 bg-blue-200 rounded-lg px-3 py-2">
              <span>💧</span>
              <span className="text-xs font-bold text-blue-800">Water Today</span>
            </div>
          )}
          {fertilizerNeeded && (
            <div className="flex items-center gap-2 bg-orange-200 rounded-lg px-3 py-2">
              <span>🌾</span>
              <span className="text-xs font-bold text-orange-800">Add Fertilizer</span>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={onPlayVoice}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-black py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <Volume2 size={20} />
          <span className="hidden sm:inline">Listen</span>
        </button>

        <button
          onClick={() => onUploadPhoto?.call && onUploadPhoto()}
          className={`flex-1 ${photoUploaded ? 'bg-green-600' : 'bg-gray-600'} hover:${photoUploaded ? 'bg-green-700' : 'bg-gray-700'} text-white font-black py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95`}
        >
          <Camera size={20} />
          <span className="hidden sm:inline">{photoUploaded ? '✓ Photo' : 'Photo'}</span>
        </button>
      </div>

      {/* Feedback if Photo Uploaded */}
      {photoUploaded && (
        <div className="mt-4 p-3 bg-green-200 rounded-lg border border-green-400">
          <p className="text-sm font-bold text-green-800">
            📸 Photo uploaded! AI is checking...
          </p>
        </div>
      )}
    </div>
  );
};

export default TimelineCard;
