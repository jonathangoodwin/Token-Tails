import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini
// Note: process.env.API_KEY is assumed to be available as per instructions.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCountryInsight = async (countryName: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a short, whimsical, 64-bit RPG style description of a business partnership in ${countryName}. 
      Keep it under 50 words. Mention a specific cultural landmark or item from that country but give it a "tech" twist. 
      Tone: Soft, cheerful, retro-futuristic.`,
    });

    return response.text || `Data uplink to ${countryName} failed. Static detected.`;
  } catch (error) {
    console.error("Gemini generation error:", error);
    return "Connection to the neural net interrupted. Try again later.";
  }
};

export const suggestPartnershipStrategy = async (countryName: string): Promise<{ strategy: string, focusArea: string }> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `We are opening a branch in ${countryName}. Suggest a business strategy and a focus area.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        strategy: { type: Type.STRING, description: "A one sentence strategy." },
                        focusArea: { type: Type.STRING, description: "Key industry focus (e.g. AI, Green Tech)." }
                    },
                    required: ["strategy", "focusArea"]
                }
            }
        });
        
        const text = response.text;
        if (!text) throw new Error("No text returned");
        return JSON.parse(text);

    } catch (error) {
        console.error("Gemini strategy error:", error);
        return { strategy: "Standard protocols apply.", focusArea: "General Tech" };
    }
}
