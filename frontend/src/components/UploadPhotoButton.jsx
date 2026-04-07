import React, { useRef, useState } from 'react';
import { Camera, Upload } from 'lucide-react';

/**
 * UploadPhotoButton - Large camera-first upload button
 */
export const UploadPhotoButton = ({ 
  onPhotoSelected, 
  label = '📷 Take a Photo of Your Crop',
  icon = '📷',
  fullWidth = true
}) => {
  const fileInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFileSelected = (file) => {
    setUploading(true);
    const reader = new FileReader();
    
    reader.onloadend = () => {
      const imageUrl = reader.result;
      setPreview(imageUrl);
      onPhotoSelected?.(file, imageUrl);
      setUploading(false);
    };
    
    if (file) {
      reader.readAsDataURL(file);
    }
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={fullWidth ? 'w-full' : ''}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
        className="hidden"
      />

      {/* Preview if image selected */}
      {preview && (
        <div className="relative rounded-3xl overflow-hidden mb-6">
          <img 
            src={preview} 
            alt="Preview"
            className="w-full h-64 object-cover"
          />
          <button
            onClick={handleCameraClick}
            className="absolute top-4 right-4 bg-green-600 hover:bg-green-700 text-white font-black py-3 px-4 rounded-xl transition-all active:scale-95"
          >
            📷 Retake
          </button>
        </div>
      )}

      {/* Upload Button */}
      <button
        onClick={handleCameraClick}
        disabled={uploading}
        className={`${fullWidth ? 'w-full' : ''} bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-black py-6 px-8 rounded-3xl text-2xl transition-all active:scale-95 flex items-center justify-center gap-4 shadow-lg hover:shadow-xl`}
      >
        <span className="text-5xl">{icon}</span>
        <div className="text-left">
          <p className="text-lg leading-tight">{label}</p>
          <p className="text-xs font-semibold text-green-100 mt-1">Click or tap to capture</p>
        </div>
      </button>

      {uploading && (
        <p className="text-center mt-4 text-gray-600 font-bold">
          ⏳ Processing your photo...
        </p>
      )}
    </div>
  );
};

export default UploadPhotoButton;
