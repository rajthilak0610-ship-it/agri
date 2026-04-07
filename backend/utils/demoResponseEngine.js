function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(" ")
    .filter(Boolean);
}

const knowledgeBase = {
  weather: {
    keywords: ["weather", "rain", "temperature", "climate", "forecast", "sun", "heat"],
    reply:
      "Weather conditions appear partially favorable. Maintain irrigation balance and monitor soil moisture. Rice or millets can perform well under these conditions.",
  },
  disease: {
    keywords: ["disease", "infection", "spots", "yellow", "fungus", "pest", "leaf", "damage"],
    reply:
      "Possible crop disease symptoms detected. Apply neem oil spray or fungicide treatment. Remove affected leaves and monitor spread.",
  },
  fertilizer: {
    keywords: ["fertilizer", "nutrient", "urea", "npk", "dap", "compost", "manure"],
    reply:
      "Recommended fertilizers include NPK for balanced nutrition, organic compost for soil health, and urea for nitrogen boost during growth stage.",
  },
  irrigation: {
    keywords: ["water", "irrigation", "dry", "moisture", "watering"],
    reply:
      "Maintain moderate irrigation. Avoid waterlogging and ensure drainage to protect root health.",
  },
  crop: {
    keywords: ["crop", "grow", "plant", "farming", "seed", "yield"],
    reply:
      "Based on general farm conditions, rice cultivation is suitable. Ensure proper spacing, timely watering, and nutrient management.",
  },
};

function generateDemoReply(message) {
  const words = normalize(message);

  let bestMatch = null;
  let matchScore = 0;

  for (const topic in knowledgeBase) {
    const matches = words.filter((word) => knowledgeBase[topic].keywords.includes(word));

    if (matches.length >= 1) {
      if (matches.length > matchScore) {
        matchScore = matches.length;
        bestMatch = topic;
      }
    }
  }

  if (bestMatch) {
    const confidenceLabel = matchScore >= 3 ? "High" : "Medium";
    return `${knowledgeBase[bestMatch].reply}\nAI Confidence: ${confidenceLabel} - Based on keyword analysis.`;
  }

  return "Farm condition looks stable. Continue monitoring crops, maintain irrigation schedule, and apply balanced nutrients.";
}

module.exports = generateDemoReply;

