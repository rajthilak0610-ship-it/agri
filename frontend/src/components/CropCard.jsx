import React from 'react';
import { Droplet, TrendingUp, Clock } from 'lucide-react';
import AutoMedia from "./AutoMedia.jsx";

/**
 * CropCard - Show individual crop recommendation
 * Large visual card with crop details
 */
export const CropCard = ({ 
  cropName, 
  image,
  waterNeed = 'High', 
  profit = 'High', 
  duration = '120 days',
  reason,
  onSelect,
  selected = false
}) => {
  const waterIcon = waterNeed === 'High' ? '💧💧' : waterNeed === 'Medium' ? '💧' : '🏜️';
  const profitIcon = profit === 'High' ? '💰💰' : profit === 'Medium' ? '💰' : '📊';

  return (
    <div className={`rounded-3xl border-3 overflow-hidden transition-all cursor-pointer ${
      selected 
        ? 'border-green-600 shadow-2xl shadow-green-200 scale-105' 
        : 'border-gray-300 hover:border-green-400 hover:shadow-lg'
    }`}>
      {/* Crop Image */}
      <div className="w-full h-48 overflow-hidden bg-gray-200">
        <AutoMedia
          imageSrc={image || "https://source.unsplash.com/featured/?crop,farming"}
          alt={cropName}
          className="hero-media w-full h-full object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-6 bg-white">
        {/* Crop Name - LARGE */}
        <h3 className="text-4xl font-black text-gray-900 mb-4">
          {cropName}
        </h3>

        {/* Icon Row: Water + Profit + Duration */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* Water Need */}
          <div className="bg-blue-50 rounded-2xl p-4 text-center">
            <div className="text-4xl mb-2">{waterIcon}</div>
            <p className="text-xs font-bold text-blue-800 uppercase">Water</p>
            <p className="text-sm font-black text-blue-900">{waterNeed}</p>
          </div>

          {/* Profit */}
          <div className="bg-yellow-50 rounded-2xl p-4 text-center">
            <div className="text-4xl mb-2">{profitIcon}</div>
            <p className="text-xs font-bold text-yellow-800 uppercase">Profit</p>
            <p className="text-sm font-black text-yellow-900">{profit}</p>
          </div>

          {/* Duration */}
          <div className="bg-purple-50 rounded-2xl p-4 text-center">
            <div className="text-4xl mb-2">⏱️</div>
            <p className="text-xs font-bold text-purple-800 uppercase">Time</p>
            <p className="text-sm font-black text-purple-900">{duration}</p>
          </div>
        </div>

        {/* Reason/Explanation */}
        {reason && (
          <p className="text-base text-gray-700 mb-6 leading-relaxed">
            <span className="font-bold">Why?</span> {reason}
          </p>
        )}

        {/* Select Button */}
        <button
          onClick={onSelect}
          className={`w-full font-black py-4 px-6 rounded-2xl text-lg transition-all active:scale-95 ${
            selected
              ? 'bg-green-600 hover:bg-green-700 text-white'
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          {selected ? '✓ Selected!' : '✓ Select This Crop'}
        </button>
      </div>
    </div>
  );
};

export default CropCard;
