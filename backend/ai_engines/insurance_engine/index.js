const { askAgriMind } = require("../../services/geminiService");

async function getInsuranceAdvice(farmerContext) {
    const prompt = `Provide Indian crop insurance guidance. Explain schemes, claim process, required documents, and claim eligibility prediction.\nFarmer context: ${farmerContext}`;
    return askAgriMind(prompt);
}

module.exports = { getInsuranceAdvice };
