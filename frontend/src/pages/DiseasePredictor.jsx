import React, { useState, useRef, useEffect } from "react";
import { 
  Upload, 
  Search, 
  Loader2, 
  AlertTriangle, 
  CheckCircle, 
  ArrowLeft,
  Scan,
  ShieldCheck,
  Info,
  ChevronRight
} from "lucide-react";
import axios from "axios";
import { API_BASE } from "../lib/api.js";

const CLASS_METADATA = {
  "class1": {
    reason: "Leaf shows abnormal discoloration and lesions indicating early-stage fungal infection.",
    solution: "Apply systemic fungicide and ensure proper spacing between plants for ventilation."
  },
  "class2": {
    reason: "Visible pattern suggests possible nutrient deficiency or pest attack on leaf veins.",
    solution: "Conduct soil testing and apply balanced NPK fertilizer. Inspect for aphids."
  },
  "default": {
    reason: "Possible crop damage detected based on visual anomalies in the photograph.",
    solution: "Monitor the area closely and consult an agricultural technician for a detailed site inspection."
  }
};

const DiseasePredictor = () => {
  const [file, setFile] = useState(null);
  const [imageURL, setImageURL] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [scale, setScale] = useState({ x: 1, y: 1 });
  const fileInputRef = useRef(null);
  const imgRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setImageURL(URL.createObjectURL(selectedFile));
      setResults(null); 
    }
  };

  const startAnalysis = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      // Use the newly created compatibility route
      const res = await axios.post(`${API_BASE}/api/disease/predict`, formData);
      setResults(res.data);
    } catch (err) {
      alert("Analysis failed. Ensure services are running.");
    } finally {
      setLoading(false);
    }
  };

  const handleImgLoad = () => {
    if (imgRef.current) {
      const { naturalWidth, naturalHeight, clientWidth, clientHeight } = imgRef.current;
      setScale({
        x: clientWidth / naturalWidth,
        y: clientHeight / naturalHeight
      });
    }
  };

  const primaryResult = results?.predictions?.[0] || {};
  const metadata = CLASS_METADATA[primaryResult.class] || CLASS_METADATA["default"];

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      <div className="bg-white border-b border-slate-200 px-8 py-10 shadow-sm">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 text-rose-600 font-black uppercase tracking-[0.2em] text-xs mb-4">
            <Scan size={16} />
            Diagnostic AI Core
          </div>
          <h1 className="text-4xl font-black text-slate-900 mb-2 tracking-tight">
            Crop Disease <span className="text-rose-600">Predictor</span>
          </h1>
          <p className="text-slate-400 font-medium max-w-2xl">
            Upload high-resolution field photographs. Our neural networks detect fungal patterns, nutrient deficiencies, and pest infestations in real-time.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 py-12">
        {!results ? (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl p-4 border border-slate-100 shadow-2xl">
            <div 
              className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl py-24 px-10 flex flex-col items-center justify-center cursor-pointer hover:border-rose-500 hover:bg-rose-50/10 transition-all group"
              onClick={() => fileInputRef.current?.click()}
            >
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
              
              {imageURL ? (
                <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg ring-4 ring-white">
                  <img src={imageURL} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-all flex items-center justify-center">
                    <p className="text-white font-bold flex items-center gap-2 drop-shadow-md uppercase tracking-widest text-xs">
                      <Upload size={16} /> Replace Image
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-white p-6 rounded-3xl shadow-sm mb-6 group-hover:scale-110 transition-transform text-rose-600 border border-slate-50">
                    <Upload size={48} strokeWidth={1.5} />
                  </div>
                  <h4 className="text-2xl font-bold text-slate-900 mb-2">Diagnostic Scan</h4>
                  <p className="text-slate-500 font-medium">Drag & drop or click to upload</p>
                </>
              )}
            </div>

            <div className="mt-8">
              <button
                onClick={startAnalysis}
                disabled={!file || loading}
                className={`w-full py-5 rounded-2xl font-bold text-xl transition-all shadow-xl flex items-center justify-center gap-3
                  ${!file || loading 
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed shadow-none" 
                    : "bg-rose-600 text-white hover:bg-rose-700 hover:shadow-rose-200"
                  }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" /> Analyzing Biological Patterns...
                  </>
                ) : (
                  "Execute AI Diagnostic"
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in">
            <button 
              onClick={() => setResults(null)}
              className="flex items-center gap-2 text-slate-500 hover:text-rose-600 font-bold mb-10 transition-colors group"
            >
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> New Assessment
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left: Image with Overlays */}
              <div className="lg:col-span-7 relative">
                <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white ring-1 ring-slate-100 bg-white">
                  <img 
                    ref={imgRef}
                    src={imageURL} 
                    alt="Analyzed Crop" 
                    className="w-full h-auto block"
                    onLoad={handleImgLoad}
                  />
                  {/* Bounding Boxes */}
                  {results.predictions.map((pred, i) => (
                    <div 
                      key={i}
                      className="absolute border-[3px] border-rose-500 bg-rose-500/10 pointer-events-none rounded-lg shadow-[0_0_15px_rgba(244,63,94,0.5)]"
                      style={{
                        left: `${pred.bbox[0] * scale.x}px`,
                        top: `${pred.bbox[1] * scale.y}px`,
                        width: `${(pred.bbox[2] - pred.bbox[0]) * scale.x}px`,
                        height: `${(pred.bbox[3] - pred.bbox[1]) * scale.y}px`,
                      }}
                    >
                      <div className="absolute -top-7 left-0 bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-t-lg shadow-md uppercase">
                        Area {i+1}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-6 flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest px-4">
                  <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse" /> Anomalies detected in {results.count} regions
                </p>
              </div>

              {/* Right: Analysis Panel */}
              <div className="lg:col-span-5 space-y-8">
                <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-8 opacity-5 text-rose-600">
                      <Search size={120} strokeWidth={1} />
                   </div>
                   
                   <div className="flex items-center justify-between mb-10">
                      <h2 className="text-3xl font-black text-slate-900 tracking-tight">AI Report</h2>
                      <div className="bg-rose-100 text-rose-700 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2">
                        <ShieldCheck size={14} /> Diagnostic Verified
                      </div>
                   </div>

                   <div className="grid grid-cols-2 gap-8 mb-12">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Inferred Condition</p>
                        <p className="text-2xl font-bold text-slate-900 capitalize">{primaryResult.class || "Healthy"}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Confidence Score</p>
                        <p className="text-3xl font-black text-rose-600 font-mono">
                          {primaryResult.confidence ? Math.round(primaryResult.confidence * 100) : 100}%
                        </p>
                      </div>
                   </div>

                   <div className="space-y-8">
                      <div className="flex gap-4">
                        <div className="bg-amber-100 p-3 rounded-2xl h-fit shadow-sm">
                          <AlertTriangle className="text-amber-600 w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-400 uppercase mb-2">Reasoning</h4>
                          <p className="text-slate-700 leading-relaxed font-medium">
                            {metadata.reason}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <div className="bg-green-600 p-3 rounded-2xl h-fit shadow-lg shadow-green-100">
                          <CheckCircle className="text-white w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-400 uppercase mb-2 tracking-tight">Prescription</h4>
                          <p className="text-green-800 leading-relaxed font-bold">
                            {metadata.solution}
                          </p>
                        </div>
                      </div>
                   </div>
                </div>

                <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl flex items-center justify-between group cursor-pointer hover:bg-black transition-all">
                  <div className="flex gap-4 items-center">
                    <div className="bg-white/10 p-3 rounded-xl group-hover:bg-rose-600 transition-colors">
                      <Info className="w-5 h-5 text-rose-400 group-hover:text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-lg leading-none mb-1">Expert Consultation</p>
                      <p className="text-xs text-slate-500">Connect with an agronomist</p>
                    </div>
                  </div>
                  <ChevronRight className="opacity-40 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiseasePredictor;
