const { GoogleGenerativeAI } = require("@google/generative-ai");

let genAI = null;
let proModel = null;
let flashModel = null;
let visionModel = null;

function getModels() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  if (!genAI) {
    genAI = new GoogleGenerativeAI(key);
    proModel = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    flashModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    visionModel = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
  }
  return { proModel, flashModel, visionModel };
}

async function streamToResponse(model, prompt, res) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Transfer-Encoding", "chunked");
  res.setHeader("Cache-Control", "no-cache");
  res.flushHeaders?.();

  try {
    const result = await model.generateContentStream(prompt);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) res.write(text);
    }
    res.end();
  } catch (err) {
    console.error("[Gemini Stream Error]", err.message);
    res.write("AI is temporarily retrying. Please try again in a moment.");
    res.end();
  }
}

async function generateJson(model, content) {
  try {
    const result = await model.generateContent(content);
    const text = result?.response?.text?.() || "";
    const cleaned = String(text).replace(/```json|```/g, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      return { rawText: text, error: false };
    }
  } catch (err) {
    console.error("[Gemini JSON Error]", err.message);
    return { error: true, message: "AI is temporarily retrying..." };
  }
}

module.exports = {
  getModels,
  streamToResponse,
  generateJson,
};
