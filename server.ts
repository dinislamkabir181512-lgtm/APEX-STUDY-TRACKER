import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Lazy-initialize Gemini client to prevent startup crashes when GEMINI_API_KEY is not configured
  const getAIClient = () => {
    if (!process.env.GEMINI_API_KEY) {
      console.warn("WARNING: GEMINI_API_KEY is not defined. Using robust static fallbacks.");
      return null;
    }
    try {
      return new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI client:", e);
      return null;
    }
  };

  // Simple in-memory cache
  const cache = {
    quote: { data: null, timestamp: 0 },
    mission: { data: null, dateStr: "" }
  };
  const CACHE_TTL = 1000 * 60 * 60 * 24; // 24 hours

  app.use(express.json());

  const cleanJson = (text: string) => {
    // Remove potential markdown code blocks
    let cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    // Find the actual JSON portion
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

  const safeJsonParse = (text: string, defaultValue: any) => {
    try {
      const cleaned = cleanJson(text);
      if (!cleaned) return defaultValue;
      return JSON.parse(cleaned);
    } catch (e) {
      console.error("JSON Parse Error:", e, "Cleaned text sample:", cleanJson(text).substring(0, 100));
      return defaultValue;
    }
  };

  // API for Daily Quote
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
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              en: { type: Type.STRING },
              bn: { type: Type.STRING },
              source: { type: Type.STRING },
              type: { type: Type.STRING }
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
    } catch (error: any) {
      console.error("Quote Error:", error);
      
      if (cache.quote.data) {
        return res.json(cache.quote.data);
      }

      res.json({ 
        en: "The only limit to our realization of tomorrow is our doubts of today.", 
        bn: "আগামীকাল সম্পর্কে আমাদের উপলব্ধির একমাত্র সীমা হল আজকের সন্দেহ।", 
        source: "Franklin D. Roosevelt", 
        type: "Success" 
      });
    }
  });

  // API for Sage AI Assistant Chat proxy
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const ai = getAIClient();
      if (!ai) throw new Error("Gemini API Key is not configured on the server.");

      const { message, history } = req.body;
      const contents = history && history.length > 0 
        ? history.map((h: any) => ({
            role: h.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: h.content }]
          })).concat([{ role: 'user', parts: [{ text: message }] }])
        : message;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction: "You are an elite AI Study Assistant. Your goal is to help the user master their study subjects. Provide clear, concise, and academically rigorous explanations. Use formatting like bold text and bullet points for clarity. Encourage active recall and spaced repetition techniques. Tailor examples to Bangladesh high school (HSC) and college admission (BUET, Dhaka University, Medical Colleges) where relevant.",
        }
      });

      res.json({ text: response.text || "No response received." });
    } catch (error: any) {
      console.error("AI Assistant Endpoint Error:", error);
      res.status(500).json({ error: "Transmission error from Sage AI. Continue manual practice." });
    }
  });

  // API for Analytics Insights proxy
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
    } catch (error: any) {
      console.error("Analytics Insight Endpoint Error:", error);
      res.json({ text: "Error in transmissions. Let absolute study discipline be your code." });
    }
  });

  // API for Analyzing Study Progression and Improvement Notes
  app.post("/api/gemini/analyze-improvement-notes", async (req, res) => {
    try {
      const ai = getAIClient();
      if (!ai) throw new Error("Gemini API Key is not configured on the server.");

      const { note, lang } = req.body;
      const isBn = lang === "bn";
      
      const prompt = `Analyze this student's Daily Study Improvement Note and provide deep, professional, scientific study-coaching feedback.
      
      Note Details:
      - Title: ${note.title || "Untitled Progress Note"}
      - Date: ${note.date || ""}
      - Daily Progression: ${note.progression || "None recorded"}
      - Missing Goals: ${note.missingGoals || "None recorded"}
      - What needs to be done: ${note.todoTasks || "None recorded"}
      - Student's Self-Analysis: ${note.analysis || "None recorded"}
      
      Requirements:
      - Provide high-octane academic advice specifically geared for cracking tough high-stakes exams (like BUET, HSC, medical admissions, etc.).
      - Use clear, professional, direct, and elite language. No fluff.
      - ${isBn ? "The entire response contents MUST be written in elegant, high-standard, professional Bengali (বাংলা) language." : "The response must be written in English."}
      - Return a strictly valid JSON object with:
        1. "recommendations": String (A concise paragraph summarizing your clinical study-coaching advice, identifying study bottlenecks, and providing scientific solutions like active recall or spatial distribution).
        2. "upgrades": Array of strings (3 concrete, actionable study-system/habit "upgrades" they can apply starting tomorrow).
        3. "betterApproach": String (Explain what specific study methodology or action would be far better for them to implement based on their missing goals and current progression).
        4. "motivation": String (A deep, powerful, motivating mindset punchline).
        
      Ensure the output is 100% valid JSON matching this schema exactly. Return ONLY raw JSON.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: { type: Type.STRING },
              upgrades: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              betterApproach: { type: Type.STRING },
              motivation: { type: Type.STRING }
            },
            required: ["recommendations", "upgrades", "betterApproach", "motivation"]
          }
        }
      });

      const text = response.text || "";
      const data = safeJsonParse(text, {
        recommendations: isBn 
          ? "সামঞ্জস্যপূর্ণ গতি বজায় রাখার দিকে মনোযোগ দিন। নিষ্ক্রিয় পড়াশোনার পাশাপাশি অ্যাক্টিভ রিকল এবং স্পেসড রিপিটেশন পদ্ধতি অনুশীলন নিশ্চিত করুন।"
          : "Focus on maintaining consistent momentum. Ensure you balance your active recall practices with your passive learning lectures.",
        upgrades: isBn ? [
          "৫০/১০ স্টাডি ব্লক স্ট্র্যাটেজি বাস্তবায়ন করুন",
          "ছুটে যাওয়া লক্ষ্যগুলো অবিলম্বে ডায়েরিতে তালিকাভুক্ত করুন",
          "ঘুমানোর আগে অন্তত ১৫ মিনিট নিজের ভুলগুলো পর্যালোচনা করুন"
        ] : [
          "Implement the 50/10 study block strategy",
          "Log missing study items immediately as goals",
          "Review mistakes for at least 15 minutes before sleeping"
        ],
        betterApproach: isBn
          ? "নিষ্ক্রিয় পড়ার পরিবর্তে, আপনার দুর্বলতাগুলো চিহ্নিত করতে প্রথমে বোর্ড এবং ভর্তি পরীক্ষার প্রশ্নগুলো রিভার্স-ইঞ্জিনিয়ার করুন।"
          : "Instead of focusing heavily on passive reading, reverse-engineer board and entry test questions first to find your focus zones.",
        motivation: isBn
          ? "শৃঙ্খলা হলো লক্ষ্য এবং অর্জনের মধ্যবর্তী সেতু। নিয়মিত অনুশীলনের মাধ্যমেই শ্রেষ্ঠত্ব অর্জিত হয়।"
          : "Discipline is the bridge between goals and accomplishment. Mastery is forged in consistent daily blocks."
      });

      res.json(data);
    } catch (error: any) {
      console.error("Improvement Notes Analysis Error:", error);
      res.status(500).json({ error: "Failed to connect to the Sage AI Analysis node." });
    }
  });

  // API for Daily Beast Mission/Challenge
  app.get("/api/gemini/daily-mission", async (req, res) => {
    const todayStr = new Date().toDateString();
    
    // Check in-memory cache first
    if (cache.mission.data && cache.mission.dateStr === todayStr) {
      return res.json(cache.mission.data);
    }

    const fallbacks = [
      {
        title: "Syllabus Hack: 80/20 Pareto Board Analysis",
        bengaliTitle: "সিলেবাস হ্যাক: ৮০/২০ প্যারেটো বোর্ড বিশ্লেষণ",
        detail: "Analyze the last 5 years HSC Board questions for a tough chapter (e.g., Physics: Thermodynamics). Identify the 3 core types of math that account for 80% of marks, and master only those today.",
        bengaliDetail: "যেকোনো একটি কঠিন অধ্যায়ের (যেমন- তাপগতিবিদ্যা) বিগত ৫ বছরের বোর্ড প্রশ্ন বিশ্লেষণ করো। ৮০% নম্বর কভার করে এমন ৩টি মূল ম্যাথ টাইপ চিহ্নিত করে আজই সেগুলোর উপর দক্ষতা অর্জন করো।",
        category: "Syllabus Hyper-Speed",
        xpReward: 130,
        estimatedTime: "2 Hours"
      },
      {
        title: "Reverse-Engineered Mathematics Speedrun",
        bengaliTitle: "বিপরীত প্রকৌশলে গণিত সিলেবাস স্পিডরান",
        detail: "Select a fresh chapter (e.g., Integration). Without reading theory, open the past BUET and HSC CQ bank. Solve 15 math problems by actively looking up rules only when blocked. This bypasses passive delay.",
        bengaliDetail: "একটি নতুন অধ্যায় সিলেক্ট করো (যেমন- যোগজীকরণ)। থিওরি রিডিং বাদ দিয়ে সরাসরি বুয়েট ও বোর্ড প্রশ্নব্যাংক খোলো। আটকে গেলেই কেবল থিওরি দেখে ১৫টি গাণিতিক জটিলতা সমাধান করো।",
        category: "Mathematics Acceleration",
        xpReward: 140,
        estimatedTime: "3 Hours"
      },
      {
        title: "Organic Chemistry Multi-Step Reaction Blurting",
        bengaliTitle: "জৈব যৌগ বহুস্তর বিক্রিয়া অ্যাক্টিভ ব্লার্টিং",
        detail: "Rapidly view prep/reactions of Alcohols, Aldehydes and Acids on a sheet for 10 minutes. Put it away and brain-dump all conversion chain reactions on blank sheets. Color-code the gaps.",
        bengaliDetail: "অ্যালকোহল, অ্যালডিহাইড ও অ্যাসিড প্রস্তুতি ও ধর্মে ১০ মিনিট চোখ বুলাও। শিটটি সরিয়ে রেখে সম্পূর্ণ রূপান্তরের চেইনগুলো ফাঁকা খাতায় ডাম্প করো। ভুলগুলো সংশোধন করো।",
        category: "Chemistry Speed-Up",
        xpReward: 120,
        estimatedTime: "1.5 Hours"
      },
      {
        title: "1.5x Speed One-Shot Lecture Blitz",
        bengaliTitle: "১.৫ গুণ গতিতে ওয়ান-শট লেকচার ব্লিৎজ",
        detail: "Select a chapter you haven't completed. Stream a focused board CQ One-Shot lecture at 1.5x speed. Create a 1-page cheat sheet of all formulas and definitions. Complete the syllabus segment.",
        bengaliDetail: "অসম্পূর্ণ একটি অধ্যায় বেছে নাও। ১.৫x স্পিডে সেটির একটি বোর্ড CQ ওয়ান-শট লেকচার দেখো। সবগুলো সূত্র এবং সংজ্ঞার মাত্র ১ পৃষ্ঠার চিট শিট তৈরি করে অধ্যায়টি কভার করো।",
        category: "Syllabus Coverage",
        xpReward: 110,
        estimatedTime: "2.5 Hours"
      },
      {
        title: "Biology High-Yield Concept Speed-Indexing",
        bengaliTitle: "জীববিজ্ঞান অতি-গুরুত্বপূর্ণ অধ্যায় স্পিড-ইনডেক্সিং",
        detail: "Pick a high-weightage Biology chapter (e.g., Plant Physiology). Skip block text; spend 30 minutes memorizing only marked board figures, labels, and differences. Flash-test yourself on CQ trends.",
        bengaliDetail: "জীববিজ্ঞানের বেশি মার্কসের একটি অধ্যায় বেছে নাও। গাদা গাদা রিডিং বাদ দিয়ে বোর্ড প্রশ্নবান্ধব চিত্র, লেবেলিং এবং পার্থক্যসমূহ ৩০ মিনিটে মুখস্থ করো ও নিজেকে টেস্ট করো।",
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

      Return ONLY a strictly valid JSON object matching the requested schema. Do not include extra comments or markdown block wrappers. Keep Bengali translation exceptionally sharp and highly motivating (e.g., calling it Beast Mode, স্পিডরান, সিলেবাস হ্যাকিং).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              bengaliTitle: { type: Type.STRING },
              detail: { type: Type.STRING },
              bengaliDetail: { type: Type.STRING },
              category: { type: Type.STRING },
              xpReward: { type: Type.INTEGER },
              estimatedTime: { type: Type.STRING }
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
    } catch (error: any) {
      console.error("Daily Mission Generator Error:", error);
      // Fallback rotates based on day of the month
      const dayIndex = new Date().getDate() % fallbacks.length;
      res.json(fallbacks[dayIndex]);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
