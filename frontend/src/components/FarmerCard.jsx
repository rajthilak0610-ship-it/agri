import React from "react";
import { ArrowRight } from "lucide-react";
import AutoMedia from "./AutoMedia.jsx";

const toneStyles = {
  green: {
    shell: "from-[#f5fbf7] via-white to-[#eef8f2] border-[#d6e9de]",
    icon: "bg-[#e7f6ee] text-[#1f7a63]",
    button: "bg-[#1f7a63] hover:bg-[#174f46] text-white",
  },
  yellow: {
    shell: "from-[#fffaf0] via-white to-[#fff5de] border-[#f2dfb0]",
    icon: "bg-[#fff0c7] text-[#8a5a00]",
    button: "bg-[#8b5e3c] hover:bg-[#6f4b2f] text-white",
  },
  red: {
    shell: "from-[#fff7f6] via-white to-[#fdf0ee] border-[#f1d9d6]",
    icon: "bg-[#fde8e5] text-[#bc4d3a]",
    button: "bg-[#bc4d3a] hover:bg-[#983929] text-white",
  },
  blue: {
    shell: "from-[#f5fbff] via-white to-[#eef6ff] border-[#d9e7f7]",
    icon: "bg-[#e5f2ff] text-[#2d6b96]",
    button: "bg-[#2d6b96] hover:bg-[#225273] text-white",
  },
  purple: {
    shell: "from-[#f8f7ff] via-white to-[#f3f0ff] border-[#e0daf6]",
    icon: "bg-[#eee9ff] text-[#6651b8]",
    button: "bg-[#6651b8] hover:bg-[#523f97] text-white",
  },
};

export const FarmerCard = ({
  icon,
  color = "green",
  title,
  description,
  image,
  action,
  actionLabel = "Continue",
  badge,
  badgeColor = "green",
}) => {
  const tone = toneStyles[color] || toneStyles.green;
  const badgeTone = toneStyles[badgeColor] || toneStyles.green;

  return (
    <article
      className={`group agri-panel overflow-hidden rounded-[32px] border bg-gradient-to-br ${tone.shell} p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(23,79,70,0.12)] md:p-6`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className={`flex h-14 w-14 items-center justify-center rounded-[20px] ${tone.icon}`}>
          {typeof icon === "string" ? <span className="text-3xl">{icon}</span> : icon}
        </div>
        {badge ? (
          <div className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeTone.icon}`}>
            {badge}
          </div>
        ) : null}
      </div>

      {image ? (
        <div className="mt-5 overflow-hidden rounded-[24px] border border-white/70 bg-white/70">
          <AutoMedia
            imageSrc={image}
            alt={title}
            className="hero-media h-44 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        </div>
      ) : null}

      <div className="mt-5">
        <h3 className="text-2xl font-semibold tracking-tight text-[#14312b]">{title}</h3>
        <p className="mt-3 text-base leading-7 text-[#516962]">{description}</p>
      </div>

      {action ? (
        <button
          onClick={action}
          className={`mt-6 inline-flex w-full items-center justify-between rounded-full px-5 py-3 text-base font-semibold transition ${tone.button}`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      ) : null}
    </article>
  );
};

export default FarmerCard;
