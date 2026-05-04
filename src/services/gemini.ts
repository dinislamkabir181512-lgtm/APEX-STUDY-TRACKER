import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateStudyInsight(rank: string, isSOTW: boolean) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an elite academic mentor for a "topper" student who is currently at the "${rank}" rank. 
      ${isSOTW ? "The student is currently in 'Study of the Week' (SOTW) mode, which is a brutal, high-intensity study week." : ""}
      Generate a "Thinking Power" challenge or an elite study insight (max 150 words). 
      Focus on high-level cognitive skills, meta-learning, or advanced discipline. 
      Make it sound professional, motivating, and intellectually demanding.`,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Focus is the art of saying no to a thousand things. Today, master the art of deep concentration.";
  }
}
