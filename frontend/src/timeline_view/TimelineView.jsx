import React from "react";
import { useTranslation } from "react-i18next";

export default function TimelineView({ days = [], harvestPrediction = {}, storageRecommendation = "" }) {
  const { t } = useTranslation();

  if (!days.length) {
    return <p className="text-sm text-slate-500">{t("timelineView.noData")}</p>;
  }

  return (
    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
      {days.map((day, index) => (
        <div key={index} className="border border-emerald-100 rounded-xl p-3 bg-emerald-50/50">
          <div className="text-xs font-bold text-emerald-700">{t("timelineView.day", { offset: day.dayOffset ?? index })}</div>
          <div className="font-semibold text-slate-800">{day.title}</div>
          {day.date ? <div className="text-xs text-slate-500">{day.date}</div> : null}
          {day.status ? <div className="text-xs text-slate-500">{t("timelineView.status", { status: day.status })}</div> : null}
          {(day.tasks || []).length > 0 ? (
            <ul className="text-sm text-slate-600 mt-1 list-disc list-inside">
              {(day.tasks || []).map((task, itemIndex) => (
                <li key={itemIndex}>{task}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
      {harvestPrediction?.estimatedDayOffset != null ? (
        <div className="text-sm text-slate-600">
          <strong>{t("timelineView.harvestWindow")}</strong> {t("timelineView.aroundDay", { day: harvestPrediction.estimatedDayOffset })} ({t("timelineView.confidence", { value: harvestPrediction.confidence ?? "-" })})
        </div>
      ) : null}
      {harvestPrediction?.estimatedDate ? (
        <div className="text-sm text-slate-600">
          <strong>{t("timelineView.harvestDate")}</strong> {harvestPrediction.estimatedDate} ({t("timelineView.confidence", { value: harvestPrediction.confidence ?? "-" })})
        </div>
      ) : null}
      {storageRecommendation ? (
        <div className="text-sm bg-white border border-slate-200 rounded-xl p-3">{storageRecommendation}</div>
      ) : null}
    </div>
  );
}
