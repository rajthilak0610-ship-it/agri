import React from "react";
import { CheckCircle2, ChevronRight, Sparkles, Upload } from "lucide-react";
import AutoMedia from "../AutoMedia.jsx";

export function cn(...values) {
  return values.filter(Boolean).join(" ");
}

export function ActionButton({
  children,
  className = "",
  variant = "primary",
  size = "md",
  ...props
}) {
  const variantClass =
    variant === "secondary"
      ? "border border-[#d7e6dd] bg-white/78 text-[#174f46] hover:bg-white"
      : variant === "ghost"
        ? "bg-[#edf5f1] text-[#174f46] hover:bg-[#e4f0e9]"
        : "bg-[#2d7a3a] text-white hover:bg-[#235f2d] shadow-[0_18px_35px_rgba(45,122,58,0.18)]";

  const sizeClass =
    size === "lg"
      ? "px-6 py-4 text-base"
      : size === "sm"
        ? "px-4 py-2.5 text-sm"
        : "px-5 py-3 text-sm";

  const toneClass = variant === "primary" ? "dark" : "light";

  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98]",
        variantClass,
        sizeClass,
        toneClass,
        className,
      )}
    >
      {children}
    </button>
  );
}

export function StatusIndicatorBadge({ tone = "healthy", icon, children, className = "" }) {
  const toneClass =
    tone === "warning"
      ? "bg-[#fff5df] text-[#8d6328]"
      : tone === "danger"
        ? "bg-[#fff0ec] text-[#a55246]"
        : tone === "info"
          ? "bg-[#eef6fb] text-[#2f6987]"
          : "bg-[#e8f5ed] text-[#1f7a63]";

  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold", toneClass, className)}>
      {icon || <CheckCircle2 className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

export function AICard({ className = "", children, accent = "green" }) {
  const accentClass =
    accent === "blue"
      ? "before:bg-[radial-gradient(circle,_rgba(139,186,211,0.28),_transparent_60%)]"
      : accent === "amber"
        ? "before:bg-[radial-gradient(circle,_rgba(242,193,78,0.2),_transparent_60%)]"
        : "before:bg-[radial-gradient(circle,_rgba(141,200,164,0.24),_transparent_60%)]";

  return (
    <article
      className={cn(
        "agri-card agri-card-hover relative overflow-hidden before:absolute before:right-[-60px] before:top-[-60px] before:h-36 before:w-36 before:rounded-full",
        accentClass,
        className,
      )}
    >
      <div className="relative">{children}</div>
    </article>
  );
}

export function InsightWidget({ icon, eyebrow, title, description, value, tone = "green" }) {
  const toneWrap =
    tone === "blue"
      ? "bg-[#eef6fb] text-[#2f6987]"
      : tone === "amber"
        ? "bg-[#fff5df] text-[#946626]"
        : "bg-[#e8f5ed] text-[#1f7a63]";

  return (
    <AICard className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-[18px]", toneWrap)}>{icon}</div>
        {value ? <div className="text-right text-2xl font-semibold tracking-tight text-[#14312b]">{value}</div> : null}
      </div>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#69847c]">{eyebrow}</p>
      <h3 className="mt-2 text-xl font-semibold tracking-tight text-[#14312b]">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-[#566e68]">{description}</p>
    </AICard>
  );
}

export function TimelineBlock({
  day,
  title,
  detail,
  status = "healthy",
  metadata = [],
  active = false,
}) {
  return (
    <AICard className={cn("min-w-[280px] p-5", active ? "border-[#1f7a63]/20 shadow-[0_24px_75px_rgba(31,122,99,0.16)]" : "")} accent="blue">
      <div className="flex items-center justify-between gap-3">
        <StatusIndicatorBadge tone={status}>Day {day}</StatusIndicatorBadge>
        <span className="text-xs font-medium text-[#6a827c]">{active ? "Live now" : "Queued"}</span>
      </div>
      <h3 className="mt-5 text-2xl font-semibold tracking-tight text-[#14312b]">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-[#566e68]">{detail}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {metadata.map((item) => (
          <span key={item} className="rounded-full bg-[#f3f7f4] px-3 py-2 text-xs font-semibold text-[#446159]">
            {item}
          </span>
        ))}
      </div>
    </AICard>
  );
}

export function UploadPanel({
  title,
  description,
  helper,
  fileName,
  onFileChange,
  accept = "image/*",
  label = "Upload file",
  className = "",
  children,
}) {
  return (
    <AICard className={cn("p-6", className)}>
      <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[#cfe2d7] bg-[linear-gradient(180deg,rgba(248,250,247,0.95),rgba(237,244,239,0.88))] px-6 py-10 text-center">
        <div className="agri-wave flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#e7f4ec] text-[#1f7a63]">
          <Upload className="h-7 w-7" />
        </div>
        <h3 className="mt-5 text-2xl font-semibold tracking-tight text-[#14312b]">{title}</h3>
        <p className="mt-3 max-w-xl text-sm leading-7 text-[#5c746e]">{description}</p>
        <label className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-full bg-[#2d7a3a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#235f2d]">
          {label}
          <input type="file" accept={accept} onChange={onFileChange} className="hidden" />
        </label>
        {fileName ? <p className="mt-4 text-sm font-medium text-[#1f7a63]">{fileName}</p> : null}
        {helper ? <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#7b928c]">{helper}</p> : null}
      </div>
      {children ? <div className="mt-5">{children}</div> : null}
    </AICard>
  );
}

export function RecommendationCard({
  image,
  video,
  title,
  subtitle,
  badges = [],
  metrics = [],
  reason,
  expandedContent,
  action,
  actionLabel = "Open",
}) {
  return (
    <AICard className="overflow-hidden">
      <div className="aspect-[16/10] overflow-hidden">
        <AutoMedia
          videoSrc={video}
          imageSrc={image}
          alt={title}
          className="hero-media h-full w-full object-cover"
        />
      </div>
      <div className="p-5">
        {badges.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {badges.map((badge) => (
              <StatusIndicatorBadge key={badge.label} tone={badge.tone} icon={badge.icon}>
                {badge.label}
              </StatusIndicatorBadge>
            ))}
          </div>
        ) : null}
        <h3 className="mt-4 text-2xl font-semibold tracking-tight text-[#14312b]">{title}</h3>
        {subtitle ? <p className="mt-2 text-sm font-medium text-[#55706a]">{subtitle}</p> : null}
        {metrics.length ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {metrics.map((item) => (
              <div key={item.label} className="rounded-[22px] bg-[#f6f9f7] px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#748a84]">{item.label}</p>
                <p className="mt-2 text-base font-semibold text-[#17342d]">{item.value}</p>
              </div>
            ))}
          </div>
        ) : null}
        {(reason || expandedContent) ? (
          <div className="mt-5 rounded-[24px] bg-[#f7faf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6f857f]">Why AI suggests this</p>
            {reason ? <p className="mt-3 text-sm leading-7 text-[#546d67]">{reason}</p> : null}
            {expandedContent ? <div className="mt-4 text-sm leading-7 text-[#546d67]">{expandedContent}</div> : null}
          </div>
        ) : null}
        {action ? (
          <ActionButton className="mt-5 w-full" onClick={action}>
            {actionLabel}
            <ChevronRight className="h-4 w-4" />
          </ActionButton>
        ) : null}
      </div>
    </AICard>
  );
}

export function PageSectionHeader({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6f857f]">{eyebrow}</p> : null}
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#14312b] md:text-4xl">{title}</h2>
      </div>
      {description ? <p className="max-w-2xl text-sm leading-7 text-[#556d67]">{description}</p> : null}
      {action}
    </div>
  );
}

export function ThinkingLoader({ title = "AI is thinking", detail = "Cross-checking live signals for your farm." }) {
  return (
    <AICard className="agri-loader p-6" accent="blue">
      <div className="flex items-center gap-4">
        <div className="agri-wave flex h-14 w-14 items-center justify-center rounded-[20px] bg-[#eaf4fa] text-[#2f6987]">
          <Sparkles className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-xl font-semibold tracking-tight text-[#14312b]">{title}</h3>
          <p className="mt-2 text-sm leading-7 text-[#566e68]">{detail}</p>
        </div>
      </div>
    </AICard>
  );
}
