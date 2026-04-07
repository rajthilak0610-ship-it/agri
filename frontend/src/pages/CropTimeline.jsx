import React, { useState, useEffect } from "react";
import { 
  Calendar, 
  MapPin, 
  Sprout, 
  Search, 
  Plus, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  ArrowRight,
  Upload,
  Camera,
  Loader2
} from "lucide-react";
import { apiCall } from "../lib/api.js";
import { useTranslation } from "react-i18next";
import { useVoice } from "../lib/VoiceContext.jsx";
import { useUser } from "../context/UserContext.jsx";

const CropTimeline = () => {
  const { t } = useTranslation();
  const { speak } = useVoice();
  const { awardCredits } = useUser();
  const [loading, setLoading] = useState(false);
  const [crop, setCrop] = useState("Tomato");
  const [soil, setSoil] = useState("Red loamy soil");
  const [location, setLocation] = useState("Madurai, TN");
  const [plantingDate, setPlantingDate] = useState(new Date().toISOString().split('T')[0]);
  const [timeline, setTimeline] = useState(() => {
    const saved = localStorage.getItem("agri-crop-timeline");
    return saved ? JSON.parse(saved) : null;
  });
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  useEffect(() => {
    if (timeline) {
      localStorage.setItem("agri-crop-timeline", JSON.stringify(timeline));
    }
  }, [timeline]);

  const generateTimeline = async () => {
    setLoading(true);
    try {
      const data = await apiCall("/api/timeline/generate", {
        method: "POST",
        body: JSON.stringify({
          crop_name: crop,
          soil_data: soil,
          location: location,
          planting_date: plantingDate
        })
      });
      setTimeline(data);
      setActiveStageIdx(0);
    } catch (err) {
      alert("Failed to generate timeline: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (stageName, taskTitle, file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append("image", file);
    formData.append("stage", stageName);
    formData.append("task", taskTitle);

    try {
      const res = await apiCall("/api/timeline/validate-photo", {
        method: "POST",
        body: formData,
        headers: {} // Let browser set boundary
      });
      
      // Update timeline with validation result
      const newTimeline = { ...timeline };
      const stage = newTimeline.stages.find(s => s.stage === stageName);
      const task = stage.daily_tasks.find(t => t.task === taskTitle);
      task.validation = res;
      setTimeline(newTimeline);

      if (res.status === "disease_risk") {
        speak("Warning: Potential disease detected. Please check the Disease Predictor.");
        // We will handle navigation in App.jsx or via a global state if needed
      } else if (res.status === "correct") {
        speak("Task validated successfully. Great job!");
      }
      
      // Award credits when an image is successfully checked
      awardCredits(10);
    } catch (err) {
      alert("Validation failed: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Header Section */}
      <div className="bg-white border-b border-slate-200 px-8 py-10 shadow-sm">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-3 text-green-600 font-black uppercase tracking-[0.2em] text-xs mb-4">
            <Clock size={16} />
            Crop Lifecycle Management
          </div>
          <h1 className="text-4xl font-black text-slate-900 mb-8 tracking-tight">
            Field Operations <span className="text-green-600">Timeline</span>
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Crop</label>
              <div className="relative">
                <Sprout className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  value={crop} 
                  onChange={(e) => setCrop(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Soil / Location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  value={`${soil}, ${location}`} 
                  onChange={(e) => setSoil(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <div className="flex items-end">
              <button 
                onClick={generateTimeline}
                disabled={loading}
                className="w-full bg-slate-900 text-white rounded-xl py-3 px-6 font-bold text-sm flex items-center justify-center gap-2 hover:bg-black transition-all shadow-lg hover:shadow-slate-200"
              >
                {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Plus size={18} />}
                {loading ? "Planning..." : "Generate Plan"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-8 py-10">
        {!timeline ? (
          <div className="text-center py-40 border-4 border-dashed border-slate-200 rounded-[3rem]">
            <Calendar size={64} className="mx-auto text-slate-200 mb-6" />
            <h3 className="text-xl font-bold text-slate-400">No active timeline found.</h3>
            <p className="text-slate-400">Generate a plan to start your optimized farming journey.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Stage Progress Bar */}
            <div className="flex justify-between items-start gap-4 mb-16 overflow-x-auto pb-4 scrollbar-hide">
              {timeline.stages.map((stage, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveStageIdx(idx)}
                  className="flex-1 min-w-[140px] text-left group"
                >
                  <div className={`h-2 rounded-full mb-3 transition-all duration-500 ${idx === activeStageIdx ? 'bg-green-600' : idx < activeStageIdx ? 'bg-green-400' : 'bg-slate-200'}`} />
                  <p className={`text-[10px] font-black uppercase tracking-widest ${idx === activeStageIdx ? 'text-green-600' : 'text-slate-400'}`}>
                    Day {stage.start_day}-{stage.end_day}
                  </p>
                  <p className={`text-sm font-bold truncate ${idx === activeStageIdx ? 'text-slate-900' : 'text-slate-400 group-hover:text-slate-600'}`}>
                    {stage.stage}
                  </p>
                </button>
              ))}
            </div>

            {/* Active Stage Detail */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-6">
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3 mb-8">
                  <div className="bg-green-100 text-green-700 p-2 rounded-xl">
                    <CheckCircle2 size={24} />
                  </div>
                  {timeline.stages[activeStageIdx].stage} Tasks
                </h2>

                <div className="space-y-4">
                  {timeline.stages[activeStageIdx].daily_tasks.map((task, tidx) => (
                    <div key={tidx} className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all group">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex gap-5">
                          <div className="bg-slate-50 text-slate-400 w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black shrink-0 border border-slate-100">
                            <span className="text-[10px] leading-none uppercase">Day</span>
                            <span className="text-lg leading-none">{task.day}</span>
                          </div>
                          <div>
                            <h4 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-green-700 transition-colors">{task.task}</h4>
                            <div className="flex flex-wrap gap-3 mt-2">
                              {task.irrigation !== "None" && (
                                <span className="flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-bold ring-1 ring-blue-100">
                                  💧 {task.irrigation}
                                </span>
                              )}
                              {task.fertilizer !== "None" && (
                                <span className="flex items-center gap-1.5 bg-purple-50 text-purple-700 px-3 py-1 rounded-lg text-xs font-bold ring-1 ring-purple-100">
                                  🧪 {task.fertilizer}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-end gap-3">
                          <label className="cursor-pointer bg-slate-900 text-white p-3 rounded-2xl hover:bg-black transition-all shadow-lg shadow-slate-200">
                            <input 
                              type="file" 
                              className="hidden" 
                              accept="image/*" 
                              onChange={(e) => handlePhotoUpload(timeline.stages[activeStageIdx].stage, task.task, e.target.files[0])}
                            />
                            <Camera size={20} />
                          </label>
                          {task.validation && (
                            <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                              task.validation.status === 'correct' ? 'bg-green-100 text-green-700' :
                              task.validation.status === 'disease_risk' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                              {task.validation.status}
                            </div>
                          )}
                        </div>
                      </div>

                      {task.validation && (
                        <div className="mt-6 pt-6 border-t border-slate-50 flex gap-3">
                          <div className={`p-2 rounded-lg h-fit ${
                            task.validation.status === 'disease_risk' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                          }`}>
                            {task.validation.status === 'disease_risk' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">{task.validation.correction_message}</p>
                            <p className="text-xs text-slate-400 mt-1">Adjustment: {task.validation.timeline_adjustment}</p>
                          </div>
                        </div>
                      )}

                      {!task.validation && (
                        <div className="mt-4 bg-amber-50/50 border border-amber-100 rounded-xl p-3 flex gap-3 items-center">
                          <Search size={14} className="text-amber-600" />
                          <p className="text-xs text-amber-700 font-bold">Hint: {task.expected_visual}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Sidebar AI Recs */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
                  <div className="relative z-10">
                    <div className="bg-green-600 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-green-900/40">
                      <Leaf size={24} />
                    </div>
                    <h3 className="text-xl font-black mb-2">AI Insights</h3>
                    <p className="text-slate-400 text-sm leading-relaxed mb-6 font-medium">
                      Based on current progress, your harvest quality probability is 92%.
                    </p>
                    <div className="space-y-3">
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
                         <span className="text-xs font-bold text-slate-300">Stress Level</span>
                         <span className="text-green-400 font-black">Low</span>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
                         <span className="text-xs font-bold text-slate-300">Pest Probability</span>
                         <span className="text-amber-400 font-black">12%</span>
                      </div>
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-green-600/20 blur-[60px]" />
                </div>

                <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
                  <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest mb-6">Recommendations</h4>
                  <ul className="space-y-6">
                    <li className="flex gap-4">
                      <div className="bg-blue-100 text-blue-600 p-2 rounded-xl h-fit">
                        <MapPin size={18} />
                      </div>
                      <p className="text-sm font-bold text-slate-700">Increase irrigation flow by 10% next week due to dry winds.</p>
                    </li>
                    <li className="flex gap-4">
                      <div className="bg-purple-100 text-purple-600 p-2 rounded-xl h-fit">
                        <Sprout size={18} />
                      </div>
                      <p className="text-sm font-bold text-slate-700">Prepare organic mulch for root protection in Day 45.</p>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CropTimeline;
