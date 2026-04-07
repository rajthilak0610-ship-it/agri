import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ShieldCheck, Zap, Activity } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-16 py-12">
      {/* Hero Section */}
      <section className="text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-800 text-sm font-semibold mb-4">
          <Activity className="w-4 h-4" />
          <span>Real-Time Disease Detection</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
          AI-Powered Crop Insurance <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-600">
            Claim Intelligence
          </span>
        </h1>
        <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto">
          Instantly assess crop damage using advanced YOLOv8 computer vision. Generate reliable, automated PMFBY claim recommendations in seconds.
        </p>
        <div className="pt-4 flex items-center justify-center gap-4">
          <button 
            onClick={() => navigate('/upload')}
            className="group px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
          >
            Start Assessment <Camera className="w-5 h-5 group-hover:rotate-12 transition-transform" />
          </button>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid md:grid-cols-3 gap-8 pt-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center mb-6">
            <Zap className="w-7 h-7 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Instant Analysis</h3>
          <p className="text-slate-600">Upload a field image and get sub-second disease detection and damage severity metrics powered by YOLOv8 nano.</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <ShieldCheck className="w-32 h-32" />
          </div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center mb-6">
            <ShieldCheck className="w-7 h-7 text-emerald-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">PMFBY Aligned</h3>
          <p className="text-slate-600">Built-in business logic maps AI damage assessments directly to Pradhan Mantri Fasal Bima Yojana claim recommendations.</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-purple-100 flex items-center justify-center mb-6">
            <Activity className="w-7 h-7 text-purple-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Precision Metrics</h3>
          <p className="text-slate-600">Calculates precise damage percentages by comparing infected bounding box areas against total healthy leaf surfaces.</p>
        </div>
      </section>
    </div>
  );
}
