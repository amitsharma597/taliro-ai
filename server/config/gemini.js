let aiInstance = null;

const getGemini = async () => {
  if (aiInstance) return aiInstance;

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing");
  }

  const { GoogleGenAI } = await import("@google/genai");

  aiInstance = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  return aiInstance;
};

module.exports = getGemini;
