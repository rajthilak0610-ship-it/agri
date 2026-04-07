import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  AudioLines,
  BrainCircuit,
  CheckCircle2,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sprout,
  Upload,
} from "lucide-react";
import { useVoice } from "../lib/VoiceContext.jsx";
import { WeatherCard, SoilStatusCard, RecommendedCropCard } from "../components/InfoCards";
import { FarmerCard } from "../components/FarmerCard";

const signalCards = [
  {
    title: "Safe irrigation window",
    detail: "Best watering time is early morning before the soil warms.",
    tone: "bg-[#eaf7ef] text-[#1f7a63]",
  },
  {
    title: "Low risk weather",
    detail: "No major rain alert today. Field work can continue smoothly.",
    tone: "bg-[#eef7ff] text-[#2d6b96]",
  },
  {
    title: "Farmer-friendly guidance",
    detail: "Each step is explained in plain language with voice support.",
    tone: "bg-[#fff5de] text-[#8b5e3c]",
  },
];

const HomePage = () => {
  const { speak } = useVoice();
  const navigate = useNavigate();
  const [weather] = useState({
    temperature: 28,
    condition: "Sunny",
    humidity: 65,
    windSpeed: 12,
    rainfall: 0,
    location: "Your Farm",
  });
  const [soil] = useState({
    status: "Good",
    pH: 6.8,
    moisture: 65,
    nitrogen: "High",
    suggestion: "Soil is healthy today. Keep moisture steady and start planting with confidence.",
  });
  const [recommendedCrop] = useState({
    cropName: "Paddy (Rice)",
    reason: "Soil pH, moisture, and current weather make paddy the safest high-potential choice right now.",
    waterNeeded: true,
    image:
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&q=80&w=1200",
  });
  const [activeCropState] = useState(() => {
    const savedState = localStorage.getItem("agri-farm-state");
    return savedState ? JSON.parse(savedState) : null;
  });

  useEffect(() => {
    speak("Welcome to your farm dashboard!", null);
  }, [speak]);

  const handleStartCropRecommendation = () => {
    speak("Let's find the best crop for your farm", null);
    navigate("/crop-recommendation");
  };

  const handleViewTimeline = () => {
    speak("Opening your farming timeline", null);
    navigate("/timeline");
  };

  const handleCheckCropHealth = () => {
    speak("Let's check your crop health", null);
    navigate("/disease");
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 pb-24 pt-6 md:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-[40px] bg-[radial-gradient(circle_at_top_left,_rgba(168,213,186,0.35),_transparent_30%),linear-gradient(135deg,_#ffffff,_#f6fbf8_48%,_#edf5f1)] px-6 py-8 shadow-[0_30px_80px_rgba(23,79,70,0.08)] md:px-8 md:py-10">
        <div className="absolute right-[-5%] top-8 hidden h-56 w-56 rounded-full bg-[rgba(107,182,217,0.18)] blur-3xl lg:block" />
        <div className="absolute bottom-0 left-1/2 hidden h-32 w-32 rounded-full bg-[rgba(168,213,186,0.22)] blur-3xl lg:block" />

        <div className="relative grid gap-8 xl:grid-cols-[1.15fr_0.85fr] xl:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#dceae3] bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-[#45645d]">
              <Sparkles className="h-3.5 w-3.5" />
              AI Agriculture Assistant
            </div>

            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-[#14312b] md:text-5xl xl:text-6xl">
              Calm, clear farming guidance powered by AI.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#4d6660]">
              Designed for real farmers first: simple actions, visual signals, voice help, and premium decision support for every day on the field.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={handleStartCropRecommendation}
                className="inline-flex items-center gap-2 rounded-full bg-[#1f7a63] px-6 py-3 text-base font-semibold text-white transition hover:bg-[#174f46]"
              >
                Find best crop
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={handleViewTimeline}
                className="inline-flex items-center gap-2 rounded-full border border-[#d8e7e0] bg-white/90 px-6 py-3 text-base font-semibold text-[#174f46] transition hover:bg-[#f6fbf8]"
              >
                View AI timeline
              </button>
            </div>

            <div className="mt-8 grid gap-3 md:grid-cols-3">
              {signalCards.map((card) => (
                <div key={card.title} className={`rounded-[24px] px-4 py-4 ${card.tone}`}>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-80">Signal</p>
                  <h2 className="mt-2 text-lg font-semibold">{card.title}</h2>
                  <p className="mt-2 text-sm leading-6 opacity-80">{card.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="agri-glass rounded-[32px] p-5 md:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#69847c]">AI Greeting</p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#14312b] md:text-3xl">
                  Good morning. Your farm looks stable today.
                </h2>
              </div>
              <div className="agri-orb flex h-14 w-14 items-center justify-center rounded-[22px] bg-[#e7f6ee] text-[#1f7a63]">
                <BrainCircuit className="h-7 w-7" />
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="rounded-[24px] bg-white/75 p-4">
                <p className="text-sm font-semibold text-[#14312b]">Today’s priority</p>
                <p className="mt-2 text-base leading-7 text-[#4d6660]">
                  Check moisture early, review crop recommendation, and keep the disease scanner ready for any unusual leaf spots.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[24px] border border-white/80 bg-white/70 p-4">
                  <ShieldCheck className="mb-3 h-5 w-5 text-[#1f7a63]" />
                  <p className="text-sm font-semibold text-[#14312b]">Trust signal</p>
                  <p className="mt-2 text-sm leading-6 text-[#5a726c]">Weather and soil are in a safe zone for normal work.</p>
                </div>
                <button
                  onClick={() => navigate("/assistant")}
                  className="rounded-[24px] border border-[#dceae3] bg-[#f6fbf8] p-4 text-left transition hover:bg-white"
                >
                  <AudioLines className="mb-3 h-5 w-5 text-[#2d6b96]" />
                  <p className="text-sm font-semibold text-[#14312b]">Voice assistant</p>
                  <p className="mt-2 text-sm leading-6 text-[#5a726c]">Ask in simple words and get spoken guidance instantly.</p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {weather ? (
          <WeatherCard
            temperature={weather.temperature}
            condition={weather.condition}
            humidity={weather.humidity}
            windSpeed={weather.windSpeed}
            rainfall={weather.rainfall}
            location={weather.location}
          />
        ) : null}

        {soil ? (
          <SoilStatusCard
            status={soil.status}
            pH={soil.pH}
            moisture={soil.moisture}
            nitrogen={soil.nitrogen}
            suggestion={soil.suggestion}
          />
        ) : null}
      </section>

      <section className="mt-8">
        {activeCropState ? (
          <div className="relative overflow-hidden rounded-[36px] bg-[linear-gradient(135deg,_#153f38,_#1f7a63_55%,_#74b59f)] p-6 text-white shadow-[0_32px_80px_rgba(23,79,70,0.28)] md:p-8">
            <div className="absolute right-[-4rem] top-[-2rem] h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="relative grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-white/80">
                  <Sprout className="h-3.5 w-3.5" />
                  Active Crop
                </div>
                <h2 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">{activeCropState.activeCrop}</h2>
                <p className="mt-3 text-lg text-white/84">Field location: {activeCropState.location}</p>

                <div className="mt-8">
                  <div className="mb-3 flex items-center justify-between text-sm font-medium text-white/78">
                    <span>Planting</span>
                    <span>Mid-cycle</span>
                    <span>Harvest</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,_#d8f3dc,_#f2c14e)]"
                      style={{ width: `${Math.min((activeCropState.currentDay / 120) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="agri-glass rounded-[30px] border-white/10 p-5 text-[#14312b]">
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#5d746d]">Next AI Task</p>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight">Increase water slightly today</h3>
                <p className="mt-3 text-base leading-7 text-[#56706a]">
                  Based on current soil moisture, add around 10 liters more water than yesterday to keep growth steady.
                </p>
                <button
                  onClick={handleViewTimeline}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1f7a63] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#174f46]"
                >
                  Open full timeline
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ) : recommendedCrop ? (
          <RecommendedCropCard
            cropName={recommendedCrop.cropName}
            image={recommendedCrop.image}
            reason={recommendedCrop.reason}
            waterNeeded={recommendedCrop.waterNeeded}
            action={handleStartCropRecommendation}
          />
        ) : null}
      </section>

      <section className="mt-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#69847c]">Simple actions</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#14312b] md:text-4xl">Choose one clear next step</h2>
          </div>
          <p className="max-w-xl text-base leading-7 text-[#566f68]">
            Every action is kept visual, short, and farmer-friendly so the platform feels advanced without feeling difficult.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <FarmerCard
            icon={<Leaf className="h-7 w-7" />}
            color="green"
            title="Grow a new crop"
            description="Get crop choices based on soil, weather, and water conditions with easy reasons for each recommendation."
            image="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=800"
            actionLabel="Find crop"
            action={handleStartCropRecommendation}
          />

          <FarmerCard
            icon={<Upload className="h-7 w-7" />}
            color="red"
            title="Check crop health"
            description="Upload a plant image and see the disease name, confidence level, and simple treatment steps."
            image="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&q=80&w=800"
            actionLabel="Scan plant"
            action={handleCheckCropHealth}
          />

          <FarmerCard
            icon={<BrainCircuit className="h-7 w-7" />}
            color="purple"
            title="Talk to the AI assistant"
            description="Ask farming questions in simple language and get voice-ready guidance without long reading."
            image="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=800"
            actionLabel="Ask now"
            action={() => navigate("/assistant")}
          />
        </div>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="agri-panel rounded-[32px] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-[#eaf7ef] text-[#1f7a63]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#69847c]">Quick tip</p>
              <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[#14312b]">Daily moisture check</h3>
            </div>
          </div>
          <p className="mt-5 text-lg leading-8 text-[#516962]">
            Touch the soil about 5 cm deep. If it feels dry there, give water early in the day for better absorption.
          </p>
        </div>

        <div className="agri-panel rounded-[32px] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#69847c]">Why this feels simple</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-[24px] bg-[#f7faf7] p-4">
              <p className="text-lg font-semibold text-[#14312b]">Large text</p>
              <p className="mt-2 text-sm leading-6 text-[#5a726c]">Readable at a glance, even outdoors on mobile.</p>
            </div>
            <div className="rounded-[24px] bg-[#f7faf7] p-4">
              <p className="text-lg font-semibold text-[#14312b]">Clear color signals</p>
              <p className="mt-2 text-sm leading-6 text-[#5a726c]">Green for safe, yellow for attention, red for risk.</p>
            </div>
            <div className="rounded-[24px] bg-[#f7faf7] p-4">
              <p className="text-lg font-semibold text-[#14312b]">One action at a time</p>
              <p className="mt-2 text-sm leading-6 text-[#5a726c]">The UI leads farmers to the next best step without clutter.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default HomePage;
