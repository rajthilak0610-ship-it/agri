import React, { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileImage, X, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

export default function Upload() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  }, []);

  const validateAndSetFile = (selectedFile) => {
    setError(null);
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG).');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB.');
      return;
    }

    setFile(selectedFile);
    
    // Create preview
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await axios.post(`${baseUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Pass result via state to the results page
      navigate('/results', { state: { result: response.data, previewUrl } });
    } catch (err) {
      console.error('Upload failed:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to upload and process image.';
      const detailMsg = err.response?.data?.detail ? ` - ${err.response.data.detail}` : '';
      setError(errorMsg + detailMsg);
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-slate-800 mb-3">Upload Field Image</h2>
        <p className="text-slate-600">Submit a clear photo of the suspected damaged crop for instant PMFBY compliance analysis.</p>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
        {!file ? (
          <form onDragEnter={handleDrag} onSubmit={(e) => e.preventDefault()}>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleChange}
            />
            
            <div 
              className={`relative rounded-3xl border-2 border-dashed transition-all duration-200 ease-in-out flex flex-col items-center justify-center p-16 text-center cursor-pointer
                ${isDragging ? 'border-emerald-500 bg-emerald-50 drag-active' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400'}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors
                ${isDragging ? 'bg-emerald-100 text-emerald-600' : 'bg-white text-slate-400 shadow-sm'}`}>
                <UploadCloud className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-700 mb-1">
                Drag & drop or click to upload
              </h3>
              <p className="text-slate-500 text-sm">
                Supports JPG, PNG up to 10MB.
              </p>
            </div>
          </form>
        ) : (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            {/* Image Preview Card */}
            <div className="relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 group">
              <img 
                src={previewUrl} 
                alt="Selected crop" 
                className="w-full h-80 object-cover"
              />
              <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                <button 
                  onClick={removeFile}
                  disabled={isUploading}
                  className="bg-white/20 hover:bg-white/30 text-white rounded-full p-3 backdrop-blur-md transition-all"
                  title="Remove image"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              {/* File Info Banner */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-900/80 to-transparent p-4 flex items-center gap-3">
                <FileImage className="text-white/80 w-5 h-5" />
                <div className="flex-1 truncate">
                  <p className="text-white text-sm font-medium truncate">{file.name}</p>
                  <p className="text-white/60 text-xs">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 text-red-700 p-4 rounded-xl flex gap-3 text-sm items-start border border-red-100">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={removeFile}
                disabled={isUploading}
                className="px-6 py-3 font-medium text-slate-600 hover:text-slate-900 bg-transparent hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isUploading}
                className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md disabled:bg-emerald-400 disabled:cursor-not-allowed flex items-center gap-2 transition-all active:scale-95"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing Image...
                  </>
                ) : (
                  <>Run AI Assessment</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
