var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  const getAIClient = () => {
    if (!process.env.GEMINI_API_KEY) {
      console.warn("WARNING: GEMINI_API_KEY is not defined. Using robust static fallbacks.");
      return null;
    }
    try {
      return new import_genai.GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI client:", e);
      return null;
    }
  };
  const cache = {
    quote: { data: null, timestamp: 0 },
    mission: { data: null, dateStr: "" }
  };
  const CACHE_TTL = 1e3 * 60 * 60 * 24;
  app.use(import_express.default.json());
  const cleanJson = (text) => {
    let cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const firstBracket = cleaned.indexOf("[");
    const firstBrace = cleaned.indexOf("{");
    let startIdx = -1;
    let endIdx = -1;
    if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
      startIdx = firstBracket;
      endIdx = cleaned.lastIndexOf("]");
    } else if (firstBrace !== -1) {
      startIdx = firstBrace;
      endIdx = cleaned.lastIndexOf("}");
    }
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      cleaned = cleaned.substring(startIdx, endIdx + 1);
    }
    return cleaned;
  };
  const safeJsonParse = (text, defaultValue) => {
    try {
      const cleaned = cleanJson(text);
      if (!cleaned) return defaultValue;
      return JSON.parse(cleaned);
    } catch (e) {
      console.error("JSON Parse Error:", e, "Cleaned text sample:", cleanJson(text).substring(0, 100));
      return defaultValue;
    }
  };
  app.get("/api/daily-quote", async (req, res) => {
    const now = Date.now();
    const forceRefresh = req.query.refresh === "true";
    if (!forceRefresh && cache.quote.data && now - cache.quote.timestamp < CACHE_TTL) {
      return res.json(cache.quote.data);
    }
    try {
      const ai = getAIClient();
      if (!ai) throw new Error("Gemini API Key is not configured on the server.");
      const prompt = `Generate a short, deep, and powerful motivational quote for a student who wants to reach god-like levels of discipline. 
            Category: Elite Mindset, Success, Stoicism, or Sci-Fi Intelligence.
            Requirements:
            - Max 25 words.
            - Focus on discipline, pain of regret vs pain of discipline, or the "path of the warrior student".
            - Bengali translation.
            - JSON: { "en": "quote", "bn": "bn translation", "source": "author", "type": "category" }
            Return ONLY the raw JSON object. Do not include literal newlines inside strings.`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai.Type.OBJECT,
            properties: {
              en: { type: import_genai.Type.STRING },
              bn: { type: import_genai.Type.STRING },
              source: { type: import_genai.Type.STRING },
              type: { type: import_genai.Type.STRING }
            },
            required: ["en", "bn", "source", "type"]
          }
        }
      });
      const text = response.text || "";
      const data = safeJsonParse(text, null);
      if (data && data.en) {
        cache.quote.data = data;
        cache.quote.timestamp = now;
        res.json(data);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error("Quote Error:", error);
      if (cache.quote.data) {
        return res.json(cache.quote.data);
      }
      res.json({
        en: "The only limit to our realization of tomorrow is our doubts of today.",
        bn: "\u0986\u0997\u09BE\u09AE\u09C0\u0995\u09BE\u09B2 \u09B8\u09AE\u09CD\u09AA\u09B0\u09CD\u0995\u09C7 \u0986\u09AE\u09BE\u09A6\u09C7\u09B0 \u0989\u09AA\u09B2\u09AC\u09CD\u09A7\u09BF\u09B0 \u098F\u0995\u09AE\u09BE\u09A4\u09CD\u09B0 \u09B8\u09C0\u09AE\u09BE \u09B9\u09B2 \u0986\u099C\u0995\u09C7\u09B0 \u09B8\u09A8\u09CD\u09A6\u09C7\u09B9\u0964",
        source: "Franklin D. Roosevelt",
        type: "Success"
      });
    }
  });
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const ai = getAIClient();
      if (!ai) throw new Error("Gemini API Key is not configured on the server.");
      const { message, history } = req.body;
      const contents = history && history.length > 0 ? history.map((h) => ({
        role: h.role === "assistant" ? "model" : "user",
        parts: [{ text: h.content }]
      })).concat([{ role: "user", parts: [{ text: message }] }]) : message;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: "You are an elite AI Study Assistant. Your goal is to help the user master their study subjects. Provide clear, concise, and academically rigorous explanations. Use formatting like bold text and bullet points for clarity. Encourage active recall and spaced repetition techniques. Tailor examples to Bangladesh high school (HSC) and college admission (BUET, Dhaka University, Medical Colleges) where relevant."
        }
      });
      res.json({ text: response.text || "No response received." });
    } catch (error) {
      console.error("AI Assistant Endpoint Error:", error);
      res.status(500).json({ error: "Transmission error from Sage AI. Continue manual practice." });
    }
  });
  app.post("/api/gemini/analytics-insight", async (req, res) => {
    try {
      const ai = getAIClient();
      if (!ai) throw new Error("Gemini API Key is not configured on the server.");
      const { statsSummary } = req.body;
      const prompt = `Analyze these student study stats and provide one profound, direct piece of advice (max 40 words) for improvement. 
      Focus on the "Neural Path" and "Elite Discipline" suitable for high-stakes exams. 
      Stats: 
      - Avg Study Time: ${statsSummary.totalMinutes} total mins across ${statsSummary.totalSessions} sessions.
      - Avg Exam Result: ${statsSummary.avgExamScore}%.
      - Goal Completion: ${statsSummary.goalCompletion}%.
      - Revision Rate: ${statsSummary.revisionConsistency}%.
      
      Output format: Direct advice only, no preamble.`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt
      });
      res.json({ text: response.text || "Focus is the bridge between action and dream." });
    } catch (error) {
      console.error("Analytics Insight Endpoint Error:", error);
      res.json({ text: "Error in transmissions. Let absolute study discipline be your code." });
    }
  });
  app.get("/api/gemini/daily-mission", async (req, res) => {
    const todayStr = (/* @__PURE__ */ new Date()).toDateString();
    if (cache.mission.data && cache.mission.dateStr === todayStr) {
      return res.json(cache.mission.data);
    }
    const fallbacks = [
      {
        title: "Syllabus Hack: 80/20 Pareto Board Analysis",
        bengaliTitle: "\u09B8\u09BF\u09B2\u09C7\u09AC\u09BE\u09B8 \u09B9\u09CD\u09AF\u09BE\u0995: \u09EE\u09E6/\u09E8\u09E6 \u09AA\u09CD\u09AF\u09BE\u09B0\u09C7\u099F\u09CB \u09AC\u09CB\u09B0\u09CD\u09A1 \u09AC\u09BF\u09B6\u09CD\u09B2\u09C7\u09B7\u09A3",
        detail: "Analyze the last 5 years HSC Board questions for a tough chapter (e.g., Physics: Thermodynamics). Identify the 3 core types of math that account for 80% of marks, and master only those today.",
        bengaliDetail: "\u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u098F\u0995\u099F\u09BF \u0995\u09A0\u09BF\u09A8 \u0985\u09A7\u09CD\u09AF\u09BE\u09DF\u09C7\u09B0 (\u09AF\u09C7\u09AE\u09A8- \u09A4\u09BE\u09AA\u0997\u09A4\u09BF\u09AC\u09BF\u09A6\u09CD\u09AF\u09BE) \u09AC\u09BF\u0997\u09A4 \u09EB \u09AC\u099B\u09B0\u09C7\u09B0 \u09AC\u09CB\u09B0\u09CD\u09A1 \u09AA\u09CD\u09B0\u09B6\u09CD\u09A8 \u09AC\u09BF\u09B6\u09CD\u09B2\u09C7\u09B7\u09A3 \u0995\u09B0\u09CB\u0964 \u09EE\u09E6% \u09A8\u09AE\u09CD\u09AC\u09B0 \u0995\u09AD\u09BE\u09B0 \u0995\u09B0\u09C7 \u098F\u09AE\u09A8 \u09E9\u099F\u09BF \u09AE\u09C2\u09B2 \u09AE\u09CD\u09AF\u09BE\u09A5 \u099F\u09BE\u0987\u09AA \u099A\u09BF\u09B9\u09CD\u09A8\u09BF\u09A4 \u0995\u09B0\u09C7 \u0986\u099C\u0987 \u09B8\u09C7\u0997\u09C1\u09B2\u09CB\u09B0 \u0989\u09AA\u09B0 \u09A6\u0995\u09CD\u09B7\u09A4\u09BE \u0985\u09B0\u09CD\u099C\u09A8 \u0995\u09B0\u09CB\u0964",
        category: "Syllabus Hyper-Speed",
        xpReward: 130,
        estimatedTime: "2 Hours"
      },
      {
        title: "Reverse-Engineered Mathematics Speedrun",
        bengaliTitle: "\u09AC\u09BF\u09AA\u09B0\u09C0\u09A4 \u09AA\u09CD\u09B0\u0995\u09CC\u09B6\u09B2\u09C7 \u0997\u09A3\u09BF\u09A4 \u09B8\u09BF\u09B2\u09C7\u09AC\u09BE\u09B8 \u09B8\u09CD\u09AA\u09BF\u09A1\u09B0\u09BE\u09A8",
        detail: "Select a fresh chapter (e.g., Integration). Without reading theory, open the past BUET and HSC CQ bank. Solve 15 math problems by actively looking up rules only when blocked. This bypasses passive delay.",
        bengaliDetail: "\u098F\u0995\u099F\u09BF \u09A8\u09A4\u09C1\u09A8 \u0985\u09A7\u09CD\u09AF\u09BE\u09DF \u09B8\u09BF\u09B2\u09C7\u0995\u09CD\u099F \u0995\u09B0\u09CB (\u09AF\u09C7\u09AE\u09A8- \u09AF\u09CB\u0997\u099C\u09C0\u0995\u09B0\u09A3)\u0964 \u09A5\u09BF\u0993\u09B0\u09BF \u09B0\u09BF\u09A1\u09BF\u0982 \u09AC\u09BE\u09A6 \u09A6\u09BF\u09DF\u09C7 \u09B8\u09B0\u09BE\u09B8\u09B0\u09BF \u09AC\u09C1\u09DF\u09C7\u099F \u0993 \u09AC\u09CB\u09B0\u09CD\u09A1 \u09AA\u09CD\u09B0\u09B6\u09CD\u09A8\u09AC\u09CD\u09AF\u09BE\u0982\u0995 \u0996\u09CB\u09B2\u09CB\u0964 \u0986\u099F\u0995\u09C7 \u0997\u09C7\u09B2\u09C7\u0987 \u0995\u09C7\u09AC\u09B2 \u09A5\u09BF\u0993\u09B0\u09BF \u09A6\u09C7\u0996\u09C7 \u09E7\u09EB\u099F\u09BF \u0997\u09BE\u09A3\u09BF\u09A4\u09BF\u0995 \u099C\u099F\u09BF\u09B2\u09A4\u09BE \u09B8\u09AE\u09BE\u09A7\u09BE\u09A8 \u0995\u09B0\u09CB\u0964",
        category: "Mathematics Acceleration",
        xpReward: 140,
        estimatedTime: "3 Hours"
      },
      {
        title: "Organic Chemistry Multi-Step Reaction Blurting",
        bengaliTitle: "\u099C\u09C8\u09AC \u09AF\u09CC\u0997 \u09AC\u09B9\u09C1\u09B8\u09CD\u09A4\u09B0 \u09AC\u09BF\u0995\u09CD\u09B0\u09BF\u09DF\u09BE \u0985\u09CD\u09AF\u09BE\u0995\u09CD\u099F\u09BF\u09AD \u09AC\u09CD\u09B2\u09BE\u09B0\u09CD\u099F\u09BF\u0982",
        detail: "Rapidly view prep/reactions of Alcohols, Aldehydes and Acids on a sheet for 10 minutes. Put it away and brain-dump all conversion chain reactions on blank sheets. Color-code the gaps.",
        bengaliDetail: "\u0985\u09CD\u09AF\u09BE\u09B2\u0995\u09CB\u09B9\u09B2, \u0985\u09CD\u09AF\u09BE\u09B2\u09A1\u09BF\u09B9\u09BE\u0987\u09A1 \u0993 \u0985\u09CD\u09AF\u09BE\u09B8\u09BF\u09A1 \u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4\u09BF \u0993 \u09A7\u09B0\u09CD\u09AE\u09C7 \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u099A\u09CB\u0996 \u09AC\u09C1\u09B2\u09BE\u0993\u0964 \u09B6\u09BF\u099F\u099F\u09BF \u09B8\u09B0\u09BF\u09DF\u09C7 \u09B0\u09C7\u0996\u09C7 \u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u09B0\u09C2\u09AA\u09BE\u09A8\u09CD\u09A4\u09B0\u09C7\u09B0 \u099A\u09C7\u0987\u09A8\u0997\u09C1\u09B2\u09CB \u09AB\u09BE\u0981\u0995\u09BE \u0996\u09BE\u09A4\u09BE\u09DF \u09A1\u09BE\u09AE\u09CD\u09AA \u0995\u09B0\u09CB\u0964 \u09AD\u09C1\u09B2\u0997\u09C1\u09B2\u09CB \u09B8\u0982\u09B6\u09CB\u09A7\u09A8 \u0995\u09B0\u09CB\u0964",
        category: "Chemistry Speed-Up",
        xpReward: 120,
        estimatedTime: "1.5 Hours"
      },
      {
        title: "1.5x Speed One-Shot Lecture Blitz",
        bengaliTitle: "\u09E7.\u09EB \u0997\u09C1\u09A3 \u0997\u09A4\u09BF\u09A4\u09C7 \u0993\u09DF\u09BE\u09A8-\u09B6\u099F \u09B2\u09C7\u0995\u099A\u09BE\u09B0 \u09AC\u09CD\u09B2\u09BF\u09CE\u099C",
        detail: "Select a chapter you haven't completed. Stream a focused board CQ One-Shot lecture at 1.5x speed. Create a 1-page cheat sheet of all formulas and definitions. Complete the syllabus segment.",
        bengaliDetail: "\u0985\u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u098F\u0995\u099F\u09BF \u0985\u09A7\u09CD\u09AF\u09BE\u09DF \u09AC\u09C7\u099B\u09C7 \u09A8\u09BE\u0993\u0964 \u09E7.\u09EBx \u09B8\u09CD\u09AA\u09BF\u09A1\u09C7 \u09B8\u09C7\u099F\u09BF\u09B0 \u098F\u0995\u099F\u09BF \u09AC\u09CB\u09B0\u09CD\u09A1 CQ \u0993\u09DF\u09BE\u09A8-\u09B6\u099F \u09B2\u09C7\u0995\u099A\u09BE\u09B0 \u09A6\u09C7\u0996\u09CB\u0964 \u09B8\u09AC\u0997\u09C1\u09B2\u09CB \u09B8\u09C2\u09A4\u09CD\u09B0 \u098F\u09AC\u0982 \u09B8\u0982\u099C\u09CD\u099E\u09BE\u09B0 \u09AE\u09BE\u09A4\u09CD\u09B0 \u09E7 \u09AA\u09C3\u09B7\u09CD\u09A0\u09BE\u09B0 \u099A\u09BF\u099F \u09B6\u09BF\u099F \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C7 \u0985\u09A7\u09CD\u09AF\u09BE\u09DF\u099F\u09BF \u0995\u09AD\u09BE\u09B0 \u0995\u09B0\u09CB\u0964",
        category: "Syllabus Coverage",
        xpReward: 110,
        estimatedTime: "2.5 Hours"
      },
      {
        title: "Biology High-Yield Concept Speed-Indexing",
        bengaliTitle: "\u099C\u09C0\u09AC\u09AC\u09BF\u099C\u09CD\u099E\u09BE\u09A8 \u0985\u09A4\u09BF-\u0997\u09C1\u09B0\u09C1\u09A4\u09CD\u09AC\u09AA\u09C2\u09B0\u09CD\u09A3 \u0985\u09A7\u09CD\u09AF\u09BE\u09DF \u09B8\u09CD\u09AA\u09BF\u09A1-\u0987\u09A8\u09A1\u09C7\u0995\u09CD\u09B8\u09BF\u0982",
        detail: "Pick a high-weightage Biology chapter (e.g., Plant Physiology). Skip block text; spend 30 minutes memorizing only marked board figures, labels, and differences. Flash-test yourself on CQ trends.",
        bengaliDetail: "\u099C\u09C0\u09AC\u09AC\u09BF\u099C\u09CD\u099E\u09BE\u09A8\u09C7\u09B0 \u09AC\u09C7\u09B6\u09BF \u09AE\u09BE\u09B0\u09CD\u0995\u09B8\u09C7\u09B0 \u098F\u0995\u099F\u09BF \u0985\u09A7\u09CD\u09AF\u09BE\u09DF \u09AC\u09C7\u099B\u09C7 \u09A8\u09BE\u0993\u0964 \u0997\u09BE\u09A6\u09BE \u0997\u09BE\u09A6\u09BE \u09B0\u09BF\u09A1\u09BF\u0982 \u09AC\u09BE\u09A6 \u09A6\u09BF\u09DF\u09C7 \u09AC\u09CB\u09B0\u09CD\u09A1 \u09AA\u09CD\u09B0\u09B6\u09CD\u09A8\u09AC\u09BE\u09A8\u09CD\u09A7\u09AC \u099A\u09BF\u09A4\u09CD\u09B0, \u09B2\u09C7\u09AC\u09C7\u09B2\u09BF\u0982 \u098F\u09AC\u0982 \u09AA\u09BE\u09B0\u09CD\u09A5\u0995\u09CD\u09AF\u09B8\u09AE\u09C2\u09B9 \u09E9\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F\u09C7 \u09AE\u09C1\u0996\u09B8\u09CD\u09A5 \u0995\u09B0\u09CB \u0993 \u09A8\u09BF\u099C\u09C7\u0995\u09C7 \u099F\u09C7\u09B8\u09CD\u099F \u0995\u09B0\u09CB\u0964",
        category: "Biology Acceleration",
        xpReward: 100,
        estimatedTime: "1 Hour"
      }
    ];
    try {
      const ai = getAIClient();
      if (!ai) throw new Error("Gemini API Key is not configured on the server.");
      const prompt = `Generate a high-octane, elite Daily Study Mission specifically focused on HOW TO COMPLETE THE SYLLABUS AS FAST AS POSSIBLE for a student aiming to rank 1st in Higher Secondary Certificate (HSC) exams and get admission to Bangladesh's premium colleges (BUET, Dhaka University, Medical Colleges).

      The mission MUST center on curriculum compression, rapid syllabus-hacking, Pareto 80/20 chapter tackling, speed-running question banks, and hyper-efficient active retention models.

      Rotate subjects: Physics, Chemistry, Higher Mathematics, Biology, English, or ICT.
      Use academic strategies popular for elite board preparation in Bangladesh.

      Return ONLY a strictly valid JSON object matching the requested schema. Do not include extra comments or markdown block wrappers. Keep Bengali translation exceptionally sharp and highly motivating (e.g., calling it Beast Mode, \u09B8\u09CD\u09AA\u09BF\u09A1\u09B0\u09BE\u09A8, \u09B8\u09BF\u09B2\u09C7\u09AC\u09BE\u09B8 \u09B9\u09CD\u09AF\u09BE\u0995\u09BF\u0982).`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai.Type.OBJECT,
            properties: {
              title: { type: import_genai.Type.STRING },
              bengaliTitle: { type: import_genai.Type.STRING },
              detail: { type: import_genai.Type.STRING },
              bengaliDetail: { type: import_genai.Type.STRING },
              category: { type: import_genai.Type.STRING },
              xpReward: { type: import_genai.Type.INTEGER },
              estimatedTime: { type: import_genai.Type.STRING }
            },
            required: ["title", "bengaliTitle", "detail", "bengaliDetail", "category", "xpReward", "estimatedTime"]
          }
        }
      });
      const text = response.text || "";
      const parsed = safeJsonParse(text, null);
      if (parsed && parsed.title) {
        cache.mission.data = parsed;
        cache.mission.dateStr = todayStr;
        return res.json(parsed);
      } else {
        throw new Error("Invalid output layout");
      }
    } catch (error) {
      console.error("Daily Mission Generator Error:", error);
      const dayIndex = (/* @__PURE__ */ new Date()).getDate() % fallbacks.length;
      res.json(fallbacks[dayIndex]);
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
