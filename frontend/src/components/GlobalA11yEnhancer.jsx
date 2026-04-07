import { useEffect } from "react";

function buildLabel(element) {
  const explicit =
    element.getAttribute("aria-label") ||
    element.getAttribute("title") ||
    element.getAttribute("data-tooltip") ||
    "";
  if (explicit.trim()) return explicit.trim();

  const text = (element.textContent || "").replace(/\s+/g, " ").trim();
  if (text) return text;

  const iconHint =
    element.getAttribute("name") ||
    element.getAttribute("id") ||
    element.className?.toString().split(" ").find((c) => c.includes("icon")) ||
    "action button";
  return iconHint.replace(/[_-]+/g, " ").trim();
}

function applyButtonA11y(root = document) {
  root.querySelectorAll("button").forEach((button) => {
    const label = buildLabel(button);
    if (!button.getAttribute("aria-label")) button.setAttribute("aria-label", label);
    if (!button.getAttribute("title")) button.setAttribute("title", label);
    if (!button.getAttribute("data-tooltip")) button.setAttribute("data-tooltip", label);
  });
}

export default function GlobalA11yEnhancer() {
  useEffect(() => {
    applyButtonA11y(document);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return;
          const element = node;
          if (element.matches?.("button")) applyButtonA11y(element.parentElement || document);
          if (element.querySelectorAll) applyButtonA11y(element);
        });
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}

