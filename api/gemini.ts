
import { GoogleGenAI, Type } from "@google/genai";
import { AIFeedback, ProficiencyLevel } from '../types';

// Runs as a Vercel function so the Gemini key stays on the server.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });
// Cheapest Flash-Lite model on the free tier that new API keys can use.
const MODEL = "gemini-3.1-flash-lite";

const challengeWordsSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.STRING
    }
};

const getChallengeWords = async (prompt: string, targetLanguage: string, proficiency: ProficiencyLevel): Promise<string[]> => {
    try {
        // Strictly enforce proficiency level appropriateness
        const systemInstruction = `You are an expert language curriculum designer. Generate exactly 4 challenging but appropriate vocabulary words or short idioms for a user learning ${targetLanguage} at a **${proficiency}** level.

Rules:
1. **Beginner**: Use ONLY high-frequency, daily survival words (A1/A2). NO abstract concepts or rare idioms.
2. **Intermediate**: Use conversational connectors, B1/B2 nouns/verbs.
3. **Expert**: Use C1/C2 nuanced vocabulary, formal terms, or native idioms.
4. The words must be relevant to the topic: "${prompt}".
5. Return ONLY a JSON array of strings.`;

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: `Generate words for: "${prompt}"`,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: challengeWordsSchema,
            }
        });

        const jsonText = response.text.trim();
        if (!jsonText) {
             throw new Error("API returned empty response for challenge words.");
        }
        return JSON.parse(jsonText);

    } catch (error) {
        console.error("Error getting challenge words:", error);
        // Return a safe fallback if API fails
        return ["hello", "thank you", "goodbye", "please"];
    }
};

const feedbackItemSchema = {
    type: Type.OBJECT,
    properties: {
        score: { type: Type.NUMBER, description: "Strict score from 1 to 100." },
        feedback: { type: Type.STRING, description: "1-2 short, constructive bullet points." }
    },
    required: ["score", "feedback"]
};

const feedbackSchema = {
    type: Type.OBJECT,
    properties: {
        transcription: {
            type: Type.STRING,
            description: "The verbatim transcription."
        },
        feedback: {
            type: Type.OBJECT,
            properties: {
                grammar: { ...feedbackItemSchema, description: "Evaluation of syntax, verb conjugation, and sentence logic." },
                pronunciation: feedbackItemSchema,
                fluency: feedbackItemSchema,
                vocabulary: feedbackItemSchema,
                clarity: { ...feedbackItemSchema, description: "Evaluation of how clear the speech was AND IF IT DIRECTLY ANSWERED THE PROMPT." },
                overallScore: {
                    type: Type.NUMBER,
                    description: "The mathematical average of the 5 sub-scores."
                },
                challengeWordsUsed: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            word: { type: Type.STRING },
                            used: { type: Type.BOOLEAN },
                            feedback: { type: Type.STRING }
                        },
                        required: ["word", "used", "feedback"]
                    }
                }
            },
            required: ["grammar", "pronunciation", "fluency", "vocabulary", "clarity", "overallScore", "challengeWordsUsed"]
        }
    },
    required: ["transcription", "feedback"]
};

const evaluateSpeech = async (
    audioData: string,
    mimeType: string,
    targetLanguage: string,
    proficiency: ProficiencyLevel,
    dailyPrompt: string,
    challengeWords: string[],
    userName: string
): Promise<{ transcription: string; feedback: AIFeedback }> => {
    try {
        const audioPart = {
            inlineData: {
                mimeType,
                data: audioData,
            },
        };

        const systemInstruction = `You are 'Lingo', a strict but helpful language examiner. You are evaluating ${userName}, a ${proficiency} level learner of ${targetLanguage}.

**SCORING RUBRIC (STRICT):**

1. **PROMPT ALIGNMENT (CRITICAL):**
   - The user MUST answer the prompt: "${dailyPrompt}".
   - If the user speaks about something else, the **Clarity** score must be **< 40** and **Overall Score** must be **< 50**. No exceptions.

2. **GRAMMAR & LOGIC:**
   - Analyze sentence structure rigorously. 
   - If sentences do not make logical sense (word salad), **Grammar** score is < 30.
   - **Score Guide:**
     - 90-100: Perfect native-like usage.
     - 70-89: Understandable but with errors.
     - < 60: Major errors that impede understanding.

3. **Overall Score:** Must be the exact average of the 5 sub-categories.

4. **Challenge Words:** Check if ${userName} used: [${challengeWords.join(', ')}].

5. **Feedback Style:** Be direct. Address ${userName} by name occasionally in the feedback text if it feels natural.`;

        const textPart = {
            text: `Evaluate this audio response to the prompt: "${dailyPrompt}".`
        };

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: { parts: [audioPart, textPart] },
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: feedbackSchema
            }
        });

        const jsonText = response.text.trim();
        const parsedResponse = JSON.parse(jsonText);

        if (!parsedResponse.transcription || !parsedResponse.feedback) {
             throw new Error("AI response is missing required fields.");
        }
        
        return {
            transcription: parsedResponse.transcription,
            feedback: parsedResponse.feedback
        };
    } catch (error) {
        console.error("Error evaluating speech:", error);
        throw new Error("Failed to process audio. Please try again.");
    }
};

const MAX_AUDIO_BASE64 = 4_000_000; // Vercel caps request bodies at 4.5 MB
const LEVELS = ["Beginner", "Intermediate", "Expert"];
// Each visitor (by IP) gets 5 scored recordings per UTC day. Counts live in this function
// instance's memory, so a cold start or a second instance resets them; Gemini's free-tier
// rate limit is the hard stop behind this.
const DAILY_RECORDINGS = 5;
const usage = new Map<string, number>();
let usageDay = "";
const takeRecording = (ip: string) => {
    const day = new Date().toISOString().slice(0, 10);
    if (day !== usageDay) {
        usage.clear();
        usageDay = day;
    }
    const used = usage.get(ip) ?? 0;
    if (used >= DAILY_RECORDINGS) return false;
    usage.set(ip, used + 1);
    return true;
};

const text = (value: unknown, max: number) => typeof value === "string" && value.length > 0 && value.length <= max;

export default async function handler(req: any, res: any) {
    if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
    if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "The server has no Gemini key." });
    const body = req.body ?? {};
    if (!text(body.targetLanguage, 40) || !LEVELS.includes(body.proficiency) || !text(body.prompt, 500)) {
        return res.status(400).json({ error: "Missing or invalid prompt, language or level." });
    }
    if (body.action === "words") {
        return res.status(200).json({ words: await getChallengeWords(body.prompt, body.targetLanguage, body.proficiency) });
    }
    if (body.action === "evaluate") {
        const words = Array.isArray(body.challengeWords) ? body.challengeWords.filter((w: unknown) => text(w, 60)).slice(0, 10) : [];
        if (!text(body.audio, MAX_AUDIO_BASE64) || !text(body.mimeType, 60) || !body.mimeType.startsWith("audio/")) {
            return res.status(400).json({ error: "The recording is missing or too long." });
        }
        const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "unknown";
        if (!takeRecording(ip)) {
            return res.status(429).json({ error: `You've used today's ${DAILY_RECORDINGS} recordings. Come back tomorrow.` });
        }
        try {
            const result = await evaluateSpeech(body.audio, body.mimeType, body.targetLanguage, body.proficiency, body.prompt, words, text(body.userName, 60) ? body.userName : "User");
            return res.status(200).json(result);
        } catch (error) {
            usage.set(ip, Math.max(0, (usage.get(ip) ?? 1) - 1)); // a failed call shouldn't use up a recording
            return res.status(502).json({ error: (error as Error).message });
        }
    }
    return res.status(400).json({ error: "Unknown action." });
}
