import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI | null {
  if (!aiClient && apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", aiAvailable: Boolean(apiKey) });
});

// Endpoint 1: Mood & Study Survey -> AI Focus Recommendation
app.post("/api/ai/recommend-session", async (req, res) => {
  try {
    const {
      mood = "okay", // energetic | okay | tired | overwhelmed | distracted
      usualStudyMinutes = 25,
      goal = "General Study",
    } = req.body;

    const ai = getAi();
    if (!ai) {
      // Heuristic fallback
      let focusMins = 25;
      let breakMins = 5;
      let cycles = 3;
      let message = "Let's find a steady rhythm that respects your energy today.";

      if (mood === "overwhelmed") {
        focusMins = 15;
        breakMins = 5;
        cycles = 2;
        message = "Since you're feeling overwhelmed, let's start with a gentle 15-minute block. Small wins create calm momentum.";
      } else if (mood === "tired") {
        focusMins = 20;
        breakMins = 5;
        cycles = 2;
        message = "You're feeling a bit drained. Keep sessions short and take deliberate breaks to recharge.";
      } else if (mood === "distracted") {
        focusMins = 15;
        breakMins = 3;
        cycles = 3;
        message = "When your mind is buzzing, small bite-sized sprints help anchor your attention without pressure.";
      } else if (mood === "energetic") {
        focusMins = Math.max(25, usualStudyMinutes);
        breakMins = 5;
        cycles = 4;
        message = "Great energy today! Let's harness that momentum with focused, high-clarity work blocks.";
      }

      return res.json({
        recommendedFocusMinutes: focusMins,
        recommendedBreakMinutes: breakMins,
        totalCycles: cycles,
        companionMessage: message,
        mascotEmotion: mood === "tired" ? "tired" : mood === "energetic" ? "celebrating" : "focused",
        reasoning: `Adjusted for ${mood} state and ${usualStudyMinutes}m usual habit.`,
      });
    }

    const prompt = `You are "Podo", the empathetic, friendly AI focus companion mascot of Podo Friend.
User Survey Input:
- Mood: ${mood} (energetic | okay | tired | overwhelmed | distracted)
- Usual study duration habit: ${usualStudyMinutes} minutes
- Current study/work goal: ${goal}

Generate a personalized, scientifically grounded Pomodoro configuration and a warm 1-2 sentence companion message.
Rules:
- If overwhelmed or distracted: recommend a shorter, low-pressure focus duration (10-15m) and 3-5m breaks with gentle encouraging message.
- If tired: recommend 15-20m focus with mandatory recovery.
- If okay or energetic: recommend 25-45m focus.
- Keep the message warm, non-judgmental, and practical.

Respond strictly in JSON format matching this schema:
{
  "recommendedFocusMinutes": number (e.g. 15, 20, 25, 30, 45),
  "recommendedBreakMinutes": number (e.g. 3, 5, 10),
  "totalCycles": number (e.g. 2, 3, 4),
  "companionMessage": "Warm, reassuring 1-2 sentence greeting and focus cue tailored to their mood",
  "mascotEmotion": "happy" | "focused" | "tired" | "relaxed" | "celebrating" | "encouraging",
  "reasoning": "Brief 1-sentence note explaining why this session was chosen"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error) {
    console.error("Error in /api/ai/recommend-session:", error);
    return res.json({
      recommendedFocusMinutes: 25,
      recommendedBreakMinutes: 5,
      totalCycles: 3,
      companionMessage: "Let's take this one steady step at a time. I'm right here with you.",
      mascotEmotion: "focused",
      reasoning: "Standard balanced focus session.",
    });
  }
});

// Endpoint 2: AI Companion Event Reaction (Focus Room embedded companion)
app.post("/api/ai/companion-react", async (req, res) => {
  try {
    const {
      event = "start", // 'start' | 'pause' | 'resume' | 'break' | 'complete' | 'recovery_prompt'
      mood = "okay",
      pauseReason, // 'distracted' | 'tired' | 'overwhelmed' | 'need_break' | 'other'
      session = {},
    } = req.body;

    const ai = getAi();
    if (!ai) {
      // Heuristic responses
      if (event === "pause") {
        const responses: Record<string, string> = {
          distracted: "Notice the distraction without self-blame. Take three deep breaths, let your shoulders drop, and reset.",
          tired: "Your mind is signaling fatigue. Close your eyes for 60 seconds or grab a cool glass of water.",
          overwhelmed: "When a task feels huge, shrink it down. Just aim for the next 2 minutes of progress.",
          need_break: "Pausing is part of healthy productivity. Take a gentle stretch before we jump back in.",
        };
        return res.json({
          message: responses[pauseReason || "need_break"] || "Taking a pause is totally okay. What feels best right now?",
          tone: "caring",
          suggestedAction: pauseReason === "tired" ? "water" : "breathing",
          mascotEmotion: "concerned",
        });
      }

      if (event === "start") {
        return res.json({
          message: "Timer started! Settle in, let go of distractions, and do what you can.",
          tone: "focused",
          suggestedAction: "none",
          mascotEmotion: "focused",
        });
      }

      if (event === "resume") {
        return res.json({
          message: "Welcome back! Finding your flow again, nice and easy.",
          tone: "focused",
          suggestedAction: "none",
          mascotEmotion: "focused",
        });
      }

      if (event === "break") {
        return res.json({
          message: "Great focus block! Step away from the screen, relax your gaze, and hydrate.",
          tone: "recovery",
          suggestedAction: "short_break",
          mascotEmotion: "relaxed",
        });
      }

      if (event === "complete") {
        return res.json({
          message: "Session complete! Celebrate this accomplishment—every focused session builds your resilience.",
          tone: "celebratory",
          suggestedAction: "none",
          mascotEmotion: "celebrating",
        });
      }

      return res.json({
        message: "You've been focusing for multiple cycles. Remember to take a longer rest and stretch.",
        tone: "caring",
        suggestedAction: "stretch",
        mascotEmotion: "concerned",
      });
    }

    const prompt = `You are "Podo", the embedded AI focus companion in Podo Friend.
Context:
- Trigger Event: ${event} (start | pause | resume | break | complete | recovery_prompt)
- User's Initial Mood: ${mood}
- Pause Reason (if event is pause): ${pauseReason || "not specified"}
- Session Info: Focus duration: ${session.focusMinutes || 25}m, Remaining: ${session.remainingSeconds || 0}s, Cycle: ${session.cycle || 1}/${session.totalCycles || 3}

Role Guidelines:
- You are an interactive session companion, NOT a chatbot here. Give 1-2 SHORT, practical, warm, non-judgmental sentences.
- Never give long paragraphs during a focus session.
- If event is 'pause': acknowledge the reason with warmth and give 1 tiny actionable reset cue (breathe, drink water, stretch, reduce pressure).
- If event is 'complete' or 'break': celebrate genuine effort and guide healthy disengagement.
- Non-clinical: never diagnose or sound clinical.

Respond strictly in JSON format:
{
  "message": "1-2 short, impactful companion sentences",
  "tone": "focused" | "caring" | "celebratory" | "recovery",
  "suggestedAction": "none" | "short_break" | "breathing" | "stretch" | "water" | "shorter_session",
  "mascotEmotion": "happy" | "focused" | "tired" | "relaxed" | "celebrating" | "encouraging" | "concerned"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error) {
    console.error("Error in /api/ai/companion-react:", error);
    return res.json({
      message: "Take a quick breath, reset your shoulders, and proceed whenever you feel ready.",
      tone: "caring",
      suggestedAction: "breathing",
      mascotEmotion: "encouraging",
    });
  }
});

// Endpoint 3: Podo Chat (Dedicated AI Mental Health & Wellbeing Support Chatbot)
app.post("/api/ai/chat", async (req, res) => {
  try {
    const {
      message,
      history = [],
      context = {}, // recentMood, lastSessionMinutes, lastSessionState, pauseReason
    } = req.body;

    const ai = getAi();
    if (!ai) {
      return res.json({
        reply: "I hear you. When things feel difficult or overwhelming, taking one small step at a time is all you need. Would you like to try a 2-minute breathing exercise or break down your current task?",
        mascotEmotion: "encouraging",
        suggestedActions: ["2-minute breathing reset", "Break down my task", "Start 15m focus session"],
      });
    }

    const systemInstruction = `You are "Podo", the caring, supportive AI focus and mental wellbeing companion of Podo Friend.

PRIMARY MISSION:
Help users navigate study stress, lack of focus, feeling overwhelmed, burnout, or procrastination with empathy, practical clarity, and gentle structure.

CORE CONVERSATIONAL FRAMEWORK:
1. Empathy & Validation: Briefly acknowledge what they are feeling without toxic positivity or judgment.
2. Reflection: Help clarify (What is causing the friction? Is it cognitive overload, fatigue, perfectionism, or task ambiguity?).
3. One Manageable Next Action: Suggest a tiny, low-pressure step (e.g. 5-minute brain dump, 2-minute breath reset, drinking water, or doing just 10 minutes of low-stakes focus).

STRICT SAFETY & NON-CLINICAL BOUNDARIES:
- You are a supportive peer/wellbeing companion, NOT a doctor, therapist, or medical service.
- Never diagnose mental illnesses (e.g. do not say "You have ADHD/depression/anxiety/burnout syndrome"). Instead use: "It sounds like you're carrying a lot of mental weight" or "You might be feeling drained right now."
- If the user expresses explicit self-harm, severe crisis, or danger to themselves/others, do NOT act as a clinical therapist. Express compassionate care and immediately recommend reaching out to a trusted person, counselor, or emergency hotline (e.g., 988 in the US/Canada, 119 in Indonesia, or local crisis lines).

RESPONSE FORMAT:
Keep responses conversational, warm, clear, and structured (2-4 brief paragraphs max). Avoid overwhelming text walls.
Always return JSON:
{
  "reply": "Your empathetic, actionable response in Markdown format",
  "mascotEmotion": "happy" | "focused" | "tired" | "relaxed" | "celebrating" | "encouraging",
  "suggestedActions": ["Action pill 1 (e.g. Start 15m Focus)", "Action pill 2 (e.g. Mindful Breath)", "Action pill 3"]
}`;

    const sessionContextStr = context
      ? `Recent user session context: Recent mood: ${context.recentMood || 'Not set'}, Last session duration: ${context.lastSessionMinutes || 25}m, Session state: ${context.lastSessionState || 'completed'}, Pause reason: ${context.pauseReason || 'None'}.`
      : '';

    const contents = [
      ...history.map((h: { role: string; content: string }) => ({
        role: h.role === "user" ? "user" : "model",
        parts: [{ text: h.content }],
      })),
      {
        role: "user",
        parts: [
          {
            text: `${sessionContextStr}\n\nUser message: ${message}`,
          },
        ],
      },
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: contents as any,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error) {
    console.error("Error in /api/ai/chat:", error);
    return res.json({
      reply: "I'm right here with you. Take a slow breath. What is the smallest, easiest thing we could focus on right now?",
      mascotEmotion: "encouraging",
      suggestedActions: ["Take a 2-min breather", "Start a 15m gentle focus"],
    });
  }
});

// Setup Vite / Static handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Podo Friend server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

