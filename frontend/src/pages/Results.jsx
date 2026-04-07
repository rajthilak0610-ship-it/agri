import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { ShieldAlert, ShieldCheck, Activity, Search, RefreshCw, AlertTriangle, FileText, ChevronRight } from 'lucide-react';

export default function Results() {
  const location = useLocation();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  const data = location.state?.result;
  const previewUrl = location.state?.previewUrl;

  // Draw bounding boxes when image is loaded
  useEffect(() => {
    if (imageLoaded && canvasRef.current && imageRef.current && data?.boxes) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = imageRef.current;

      // Set canvas dimensions to match displayed image, not native size
      canvas.width = img.width;
      canvas.height = img.height;

      // Calculate scaling factor between native image and displayed image
      const scaleX = img.width / data.image_dimensions.width;
      const scaleY = img.height / data.image_dimensions.height;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      data.boxes.forEach((box) => {
        // Apply scaling
        const x = box.x1 * scaleX;
        const y = box.y1 * scaleY;
        const w = (box.x2 - box.x1) * scaleX;
        const h = (box.y2 - box.y1) * scaleY;

        // Set styles
        ctx.strokeStyle = '#ef4444'; // Red-500
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)'; // 20% transparent red

        // Draw box and fill
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.stroke();
        ctx.fill();

        // Draw label background
        const labelText = `${box.label.replace(/_/g, ' ')} ${(box.confidence * 100).toFixed(0)}%`;
        ctx.font = 'bold 14px sans-serif';
        const textWidth = ctx.measureText(labelText).width;
        
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x, y - 24 > 0 ? y - 24 : 0, textWidth + 12, 24);

        // Draw label text
        ctx.fillStyle = 'white';
        ctx.fillText(labelText, x + 6, y - 24 > 0 ? y - 8 : 16);
      });
    }
  }, [imageLoaded, data]);

  // If no data, redirect to upload
  if (!data || !previewUrl) {
    return <Navigate to="/upload" replace />;
  }

  const {
    severity,
    confidence,
    damage_percentage,
    disease,
    claim_recommendation,
    claim_priority,
    estimated_compensation,
    next_steps,
    damage_detected
  } = data;

  // Theme configuration based on severity
  const themes = {
    high: { color: 'red', icon: <ShieldAlert className="w-10 h-10 text-red-500" />, bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' },
    moderate: { color: 'amber', icon: <AlertTriangle className="w-10 h-10 text-amber-500" />, bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700' },
    low: { color: 'emerald', icon: <ShieldCheck className="w-10 h-10 text-emerald-500" />, bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700' },
  };

  const theme = themes[severity] || themes.low;
  const isHealthy = !damage_detected || damage_percentage === 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header section */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Assessment Report</h2>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <FileText className="w-4 h-4" /> PMFBY Claim Analysis • {new Date(data.assessment_date).toLocaleString()}
          </p>
        </div>
        <button
          onClick={() => navigate('/upload')}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-sm transition-colors flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> New Scan
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Column - Image & Visuals */}
        <div className="lg:col-span-7 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-sm uppercase tracking-wider font-bold text-slate-500 mb-4 px-2">Visual Analysis</h3>
          
          <div className="relative w-full rounded-xl overflow-hidden bg-slate-100 flex-1 min-h-[400px]">
            {/* The hidden actual image to get dimensions */}
            <img
              ref={imageRef}
              src={previewUrl}
              alt="Uploaded crop"
              className="absolute inset-0 w-full h-full object-contain"
              onLoad={() => setImageLoaded(true)}
            />
            {/* The canvas overlay */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            />
            
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="animate-pulse flex flex-col items-center">
                  <Search className="w-8 h-8 text-slate-300 mb-2" />
                  <span className="text-slate-400 font-medium">Processing image...</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="mt-4 flex gap-4 px-2">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="w-3 h-3 rounded-full bg-red-500 opacity-80 inline-block"></span>
              Detected Damage Area ({data.boxes?.length || 0} regions)
            </div>
          </div>
        </div>

        {/* Right Column - Data & Recommendations */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Claim Highlight Card */}
          <div className={`p-6 rounded-2xl border ${theme.bg} ${theme.border} shadow-sm relative overflow-hidden`}>
            {/* Decorative background circle */}
            <div className={`absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-10 bg-${theme.color}-500 blur-xl pointer-events-none`}></div>
            
            <div className="flex items-start gap-4 relativer">
              <div className={`p-3 bg-white rounded-xl shadow-sm ${theme.text}`}>
                {theme.icon}
              </div>
              <div>
                <span className={`inline-flex px-2 py-1 rounded text-xs font-bold uppercase tracking-wider mb-2 bg-white ${theme.text} shadow-sm border ${theme.border}`}>
                  Priority: {claim_priority}
                </span>
                <h3 className={`text-xl font-bold mb-1 text-slate-800`}>
                  {claim_recommendation}
                </h3>
                <p className={`text-sm ${theme.text} font-medium`}>
                  Est. Compensation: {estimated_compensation}
                </p>
              </div>
            </div>
          </div>

          {/* AI Metrics Grid */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-sm uppercase tracking-wider font-bold text-slate-500 mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4" /> Detection Metrics
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">Status</p>
                <p className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  {!isHealthy ? (
                    <span className="capitalize">{severity} Damage</span>
                  ) : (
                    <span className="text-emerald-600">Healthy</span>
                  )}
                </p>
              </div>
              
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">Impact Area</p>
                <p className="text-2xl font-black text-slate-800">
                  {damage_percentage}%
                </p>
              </div>

              <div className="col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-100 flex justify-between items-center">
                <div>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">Primary Disease</p>
                  <p className="text-lg font-bold text-slate-800 capitalize">
                    {disease.replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">AI Confidence</p>
                  <p className="text-lg font-bold text-slate-800">
                    {(confidence * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Next Steps List */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-sm uppercase tracking-wider font-bold text-slate-500 mb-4">Required Actions for PMFBY</h3>
            <ul className="space-y-3">
              {next_steps.map((step, idx) => (
                <li key={idx} className="flex gap-3 text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <ChevronRight className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-sm font-medium">{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
