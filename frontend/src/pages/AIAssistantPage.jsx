import React, { useState, useMemo } from "react";
import { BrainCircuit, Mic, Sparkles, Volume2, Wheat } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useVoice } from "../lib/VoiceContext.jsx";
import {
  AICard,
  ActionButton,
  PageSectionHeader,
  StatusIndicatorBadge,
} from "../components/system/FarmDesignSystem.jsx";
import { useGeminiStream } from "../hooks/useGeminiStream";
import { aiOrchestrator } from "../services/aiOrchestrator.js";
import { useFarmer } from "../context/FarmerContext";
import { StreamOutput } from "../components/StreamOutput";
import { useGlobalFarm } from "../context/GlobalFarmContext.jsx";

export default function AIAssistantPage() {
  const { t } = useTranslation();
  const { speak } = useVoice();
  const { farmerCtx } = useFarmer();
  const { addConversation } = useGlobalFarm();
  const { output, loading, error, run } = useGeminiStream();
  
  // Memoize topics from translation to ensure stability
  const topics = useMemo(() => [
    {
      id: "water",
      title: t("assistant.topics.water.title"),
      category: t("assistant.topics.water.category"),
      response: t("assistant.topics.water.response"),
    },
    {
      id: "task",
      title: t("assistant.topics.task.title"),
      category: t("assistant.topics.task.category"),
      response: t("assistant.topics.task.response"),
    },
    {
      id: "market",
      title: t("assistant.topics.market.title"),
      category: t("assistant.topics.market.category"),
      response: t("assistant.topics.market.response"),
    },
    {
      id: "disease",
      title: t("assistant.topics.disease.title"),
      category: t("assistant.topics.disease.category"),
      response: t("assistant.topics.disease.response"),
    },
  ], [t]);

  const [selected, setSelected] = useState(topics[0]);

  const handleSelect = (topic) => {
    setSelected(topic);
    addConversation("user", topic.title);
    run((onChunk) => aiOrchestrator.chat(topic.title, [], farmerCtx, onChunk));
    speak(topic.response);
  };

  return (
    <div className="space-y-6">
      <section className="agri-hero px-6 py-8 md:px-8">
        <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <div>
            <div className="agri-pill border border-white/70 bg-white/82 text-[#58726c]">
              <Sparkles className="h-3.5 w-3.5" />
              {t("assistant.heroSubtitle")}
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#14312b] md:text-5xl">
              {t("assistant.heroTitle")}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#566e68]">
              {t("assistant.heroDescription")}
            </p>
          </div>
          <AICard className="p-6" accent="blue">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6f857f]">
                  {t("assistant.currentAnswer")}
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#14312b]">{selected.title}</h2>
              </div>
              <div className="agri-wave flex h-14 w-14 items-center justify-center rounded-[22px] bg-[#e8f5ed] text-[#1f7a63]">
                <BrainCircuit className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-5">
              <StreamOutput text={output || selected.response} loading={loading} error={error} emptyLabel={selected.response} />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <StatusIndicatorBadge tone="healthy">{selected.category}</StatusIndicatorBadge>
              <ActionButton variant="secondary" onClick={() => speak(output || selected.response)}>
                <Volume2 className="h-4 w-4" />
                {t("assistant.speakAgain")}
              </ActionButton>
            </div>
          </AICard>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <AICard className="p-6">
          <PageSectionHeader
            eyebrow={t("assistant.quickPrompts")}
            title={t("assistant.promptsTitle")}
            description={t("assistant.promptsDesc")}
          />
          <div className="mt-6 grid gap-3">
            {topics.map((topic) => (
              <button
                key={topic.id}
                onClick={() => handleSelect(topic)}
                className={`rounded-[24px] p-4 text-left transition ${
                  selected.id === topic.id ? "bg-[#143d35] text-white" : "bg-[#f7faf8] text-[#14312b] hover:bg-white"
                }`}
              >
                <p className="text-sm font-semibold uppercase tracking-[0.18em] opacity-70">{topic.category}</p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight">{topic.title}</h3>
              </button>
            ))}
          </div>
        </AICard>

        <div className="agri-grid">
          <AICard className="p-6">
            <Mic className="h-7 w-7 text-[#2f6987]" />
            <h3 className="mt-4 text-2xl font-semibold tracking-tight text-[#14312b]">
              {t("assistant.voiceGuidance")}
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#58706a]">
              {t("assistant.voiceGuidanceDesc")}
            </p>
          </AICard>
          <AICard className="p-6" accent="amber">
            <Wheat className="h-7 w-7 text-[#946626]" />
            <h3 className="mt-4 text-2xl font-semibold tracking-tight text-[#14312b]">
              {t("assistant.clarity")}
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#58706a]">
              {t("assistant.clarityDesc")}
            </p>
          </AICard>
        </div>
      </section>
    </div>
  );
}
