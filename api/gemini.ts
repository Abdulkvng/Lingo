
import { GoogleGenAI } from "@google/genai";
import { AIFeedback, ProficiencyLevel } from '../types';
import { logEvent } from './_events.js';

// Runs as a Vercel function so the API keys stay on the server.
// Every request tries the free providers first: each Gemini key (it hears the audio directly),
// then Groq (free Whisper transcription plus a free open model to score the transcript), and
// only then OpenAI, which is paid. Gemini is tried first every time, so it takes over again as
// soon as its daily quota resets.
const GEMINI_MODEL = "gemini-3.1-flash-lite"; // cheapest free-tier model new keys can call

const geminiClients = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2]
    .filter((key): key is string => !!key)
    .map(apiKey => new GoogleGenAI({ apiKey }));

// Providers with OpenAI-style chat and transcription endpoints, tried in this order.
type TextProvider = { name: string; base: string; key: string; chatModel: string; transcribeModel: string; temperature?: number };
const textProviders: TextProvider[] = [
    { name: "groq", base: "https://api.groq.com/openai/v1", key: process.env.GROQ_API_KEY ?? "", chatModel: "openai/gpt-oss-120b", transcribeModel: "whisper-large-v3", temperature: 0 },
    { name: "openai", base: "https://api.openai.com/v1", key: process.env.OPENAI_API_KEY ?? "", chatModel: "gpt-5.4-mini", transcribeModel: "gpt-4o-mini-transcribe" },
].filter(provider => provider.key);

type Json = Record<string, unknown>;
// Which provider answered a request, for the usage log. `only` limits a request to one
// provider, which the owner uses to evaluate each one separately.
type Trace = { provider?: string; only?: string };
const allowed = (trace: Trace, name: string) => !trace.only || name.startsWith(trace.only);

// Returns Gemini's JSON text, or null when no Gemini key could answer.
const askGemini = async (system: string, parts: Json[], schema: Json, trace: Trace): Promise<string | null> => {
    for (const [index, client] of geminiClients.entries()) {
        if (!allowed(trace, "gemini")) break;
        try {
            const response = await client.models.generateContent({
                model: GEMINI_MODEL,
                contents: { parts },
                config: { systemInstruction: system, responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0 },
            });
            const text = response.text?.trim();
            if (text) {
                trace.provider = `gemini-${index + 1}`;
                return text;
            }
        } catch (error) {
            console.warn("Gemini key failed, trying the next provider:", (error as Error).message);
        }
    }
    return null;
};

const call = async (provider: TextProvider, path: string, body: BodyInit, json: boolean) => {
    const response = await fetch(`${provider.base}/${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${provider.key}`, ...(json ? { "Content-Type": "application/json" } : {}) },
        body,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message ?? `${provider.name} request failed (${response.status})`);
    return data;
};

const chat = async (provider: TextProvider, system: string, user: string, schema: Json): Promise<string> => {
    const data = await call(provider, "chat/completions", JSON.stringify({
        model: provider.chatModel,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        response_format: { type: "json_schema", json_schema: { name: "result", strict: true, schema } },
        ...(provider.temperature === undefined ? {} : { temperature: provider.temperature }),
    }), true);
    return data.choices[0].message.content;
};

const transcribe = async (provider: TextProvider, audio: string, mimeType: string): Promise<string> => {
    const form = new FormData();
    const extension = mimeType.split("/")[1].split(";")[0].replace("mpeg", "mp3").replace("x-m4a", "m4a");
    form.append("file", new Blob([Buffer.from(audio, "base64")], { type: mimeType }), `answer.${extension}`);
    form.append("model", provider.transcribeModel);
    const data = await call(provider, "audio/transcriptions", form, false);
    return data.text;
};

// Returns the first text provider's JSON answer, or null when none could answer.
const askText = async (system: string, user: string, schema: Json, trace: Trace): Promise<string | null> => {
    for (const provider of textProviders) {
        if (!allowed(trace, provider.name)) continue;
        try {
            const text = await chat(provider, system, user, schema);
            trace.provider = provider.name;
            return text;
        } catch (error) {
            console.warn(`${provider.name} failed, trying the next provider:`, (error as Error).message);
        }
    }
    return null;
};

const NO_PROVIDER = "Lingo's AI is out of free requests for today. Try again tomorrow.";

const challengeWordsSchema = {
    type: "object",
    properties: { words: { type: "array", items: { type: "string" } } },
    required: ["words"],
    additionalProperties: false,
};

const getChallengeWords = async (prompt: string, targetLanguage: string, proficiency: ProficiencyLevel, trace: Trace): Promise<string[]> => {
    try {
        // Strictly enforce proficiency level appropriateness
        const system = `You are an expert language curriculum designer. Generate exactly 4 challenging but appropriate vocabulary words or short idioms for a user learning ${targetLanguage} at a **${proficiency}** level.

Rules:
1. **Beginner**: Use ONLY high-frequency, daily survival words (A1/A2). NO abstract concepts or rare idioms.
2. **Intermediate**: Use conversational connectors, B1/B2 nouns/verbs.
3. **Expert**: Use C1/C2 nuanced vocabulary, formal terms, or native idioms.
4. The words must be relevant to the topic: "${prompt}".
5. Return them as the "words" array.`;
        const user = `Generate words for: "${prompt}"`;
        const json = (await askGemini(system, [{ text: user }], challengeWordsSchema, trace))
            ?? (await askText(system, user, challengeWordsSchema, trace));
        if (!json) throw new Error(NO_PROVIDER);
        return JSON.parse(json).words;
    } catch (error) {
        console.error("Error getting challenge words:", error);
        // Return a safe fallback if API fails
        trace.provider = "fallback-words";
        return ["hello", "thank you", "goodbye", "please"];
    }
};

const feedbackItemSchema = {
    type: "object",
    properties: {
        score: { type: "number", description: "Strict score from 1 to 100." },
        feedback: { type: "string", description: "1-2 short, constructive bullet points." }
    },
    required: ["score", "feedback"],
    additionalProperties: false,
};

const feedbackSchema = {
    type: "object",
    properties: {
        grammar: { ...feedbackItemSchema, description: "Evaluation of syntax, verb conjugation, and sentence logic." },
        pronunciation: feedbackItemSchema,
        fluency: feedbackItemSchema,
        vocabulary: feedbackItemSchema,
        clarity: { ...feedbackItemSchema, description: "Evaluation of how clear the speech was AND IF IT DIRECTLY ANSWERED THE PROMPT." },
        overallScore: { type: "number", description: "The mathematical average of the 5 sub-scores." },
        spokenLanguage: { type: "string", description: "The main language the learner actually spoke, in English (e.g. \"English\")." },
        targetLanguageShare: { type: "number", description: "Percent (0-100) of the spoken answer that was in the target language." },
        challengeWordsUsed: {
            type: "array",
            items: {
                type: "object",
                properties: { word: { type: "string" }, used: { type: "boolean" }, feedback: { type: "string" } },
                required: ["word", "used", "feedback"],
                additionalProperties: false,
            }
        }
    },
    required: ["grammar", "pronunciation", "fluency", "vocabulary", "clarity", "overallScore", "spokenLanguage", "targetLanguageShare", "challengeWordsUsed"],
    additionalProperties: false,
};

const evaluationSchema = {
    type: "object",
    properties: { transcription: { type: "string", description: "The verbatim transcription." }, feedback: feedbackSchema },
    required: ["transcription", "feedback"],
    additionalProperties: false,
};

const evaluateSpeech = async (
    audioData: string,
    mimeType: string,
    targetLanguage: string,
    proficiency: ProficiencyLevel,
    dailyPrompt: string,
    challengeWords: string[],
    userName: string,
    trace: Trace
): Promise<{ transcription: string; feedback: AIFeedback }> => {
    const system = `You are 'Lingo', a strict but helpful language examiner. You are evaluating ${userName}, a ${proficiency} level learner of ${targetLanguage}.

**SCORING RUBRIC (STRICT):**

0. **LANGUAGE (CRITICAL):**
   - The answer MUST be spoken in ${targetLanguage}. Report the language actually spoken as spokenLanguage and the percent of the answer in ${targetLanguage} as targetLanguageShare.
   - Score grammar, pronunciation, fluency and vocabulary ONLY on what was said in ${targetLanguage}. Speech in any other language earns nothing, however good it is.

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

    const gemini = await askGemini(system, [
        { inlineData: { mimeType, data: audioData } },
        { text: `Evaluate this audio response to the prompt: "${dailyPrompt}".` },
    ], evaluationSchema, trace);
    if (gemini) return JSON.parse(gemini);

    // The text providers can't hear audio, so they transcribe it first and score the transcript.
    for (const provider of textProviders) {
        if (!allowed(trace, provider.name)) continue;
        try {
            const transcription = await transcribe(provider, audioData, mimeType);
            const json = await chat(
                provider,
                `${system}\n\nYou only have an automatic transcript, not the audio. Judge pronunciation from it: misheard, garbled or wrong-language words usually mean unclear pronunciation.`,
                `Evaluate this response to the prompt: "${dailyPrompt}".\n\nTranscript:\n${transcription}`,
                feedbackSchema,
            );
            trace.provider = provider.name;
            return { transcription, feedback: JSON.parse(json) };
        } catch (error) {
            console.warn(`${provider.name} failed, trying the next provider:`, (error as Error).message);
        }
    }
    throw new Error(NO_PROVIDER);
};

// The models don't reliably follow the rubric's math, so the scores are enforced here.
// Every skill is scaled by the share of the answer spoken in the target language, so an
// answer given entirely in another language scores 1 however fluent it was. The overall
// score is the average of the five skills, capped below 50 when the answer is off-topic.
const scoreOverall = (feedback: AIFeedback, targetLanguage: string) => {
    const share = Math.min(Math.max(Number(feedback.targetLanguageShare) || 0, 0), 100);
    feedback.targetLanguageShare = share;
    if (share < 100) {
        for (const skill of [feedback.grammar, feedback.pronunciation, feedback.fluency, feedback.vocabulary, feedback.clarity]) {
            skill.score = Math.max(1, Math.round((skill.score * share) / 100));
        }
    }
    if (share < 50) {
        const spoken = feedback.spokenLanguage && feedback.spokenLanguage !== targetLanguage ? feedback.spokenLanguage : "another language";
        feedback.clarity.feedback = `Most of this answer was in ${spoken}, not ${targetLanguage}, so it can't score well. Try answering in ${targetLanguage}, even with simple words. ${feedback.clarity.feedback}`;
    }
    const { grammar, pronunciation, fluency, vocabulary, clarity } = feedback;
    const average = Math.round((grammar.score + pronunciation.score + fluency.score + vocabulary.score + clarity.score) / 5);
    feedback.overallScore = clarity.score < 40 ? Math.min(average, 49) : average;
};

const MAX_AUDIO_BASE64 = 4_000_000; // Vercel caps request bodies at 4.5 MB
const LEVELS = ["Beginner", "Intermediate", "Expert"];
// Each visitor (by IP) gets 5 scored recordings per UTC day. Counts live in this function
// instance's memory, so a cold start or a second instance resets them.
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
    const started = Date.now();
    const body = req.body ?? {};
    const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "unknown";
    const trace: Trace = {};
    // The owner can run evaluations: no daily cap, and optionally one provider only.
    const owner = !!process.env.ADMIN_TOKEN && req.headers.authorization === `Bearer ${process.env.ADMIN_TOKEN}`;
    if (owner && typeof body.only === "string") trace.only = body.only;
    // Every response goes through here so it is logged with how long it took and who answered.
    const reply = async (status: number, payload: Json, extra: Partial<Parameters<typeof logEvent>[0]> = {}) => {
        await logEvent({
            ip,
            action: (owner ? "eval-" : "") + (typeof body.action === "string" ? body.action.slice(0, 20) : "unknown"),
            status,
            ms: Date.now() - started,
            targetLanguage: typeof body.targetLanguage === "string" ? body.targetLanguage.slice(0, 40) : undefined,
            proficiency: typeof body.proficiency === "string" ? body.proficiency.slice(0, 20) : undefined,
            provider: trace.provider,
            error: typeof payload.error === "string" ? payload.error : undefined,
            ...extra,
        });
        return res.status(status).json(payload);
    };

    if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
    if (!geminiClients.length && !textProviders.length) return reply(500, { error: "The server has no AI keys." });
    if (!text(body.targetLanguage, 40) || !LEVELS.includes(body.proficiency) || !text(body.prompt, 500)) {
        return reply(400, { error: "Missing or invalid prompt, language or level." });
    }
    if (body.action === "words") {
        return reply(200, { words: await getChallengeWords(body.prompt, body.targetLanguage, body.proficiency, trace) });
    }
    if (body.action === "evaluate") {
        const words = Array.isArray(body.challengeWords) ? body.challengeWords.filter((w: unknown) => text(w, 60)).slice(0, 10) : [];
        if (!text(body.audio, MAX_AUDIO_BASE64) || !text(body.mimeType, 60) || !body.mimeType.startsWith("audio/")) {
            return reply(400, { error: "The recording is missing or too long." });
        }
        const audioKb = Math.round((body.audio.length * 3) / 4 / 1024);
        if (!owner && !takeRecording(ip)) {
            return reply(429, { error: `You've used today's ${DAILY_RECORDINGS} recordings. Come back tomorrow.` }, { audioKb });
        }
        try {
            const result = await evaluateSpeech(body.audio, body.mimeType, body.targetLanguage, body.proficiency, body.prompt, words, text(body.userName, 60) ? body.userName : "User", trace);
            scoreOverall(result.feedback, body.targetLanguage);
            return reply(200, result as unknown as Json, {
                audioKb,
                overall: Math.round(result.feedback.overallScore),
                targetShare: result.feedback.targetLanguageShare,
                spokenLanguage: result.feedback.spokenLanguage?.slice(0, 40),
            });
        } catch (error) {
            if (!owner) usage.set(ip, Math.max(0, (usage.get(ip) ?? 1) - 1)); // a failed call shouldn't use up a recording
            return reply(502, { error: (error as Error).message }, { audioKb });
        }
    }
    return reply(400, { error: "Unknown action." });
}
