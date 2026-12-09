import { AIFeedback, ProficiencyLevel } from '../types';

// Gemini runs in api/gemini.ts so the API key never ships to the browser.
const callGemini = async (body: Record<string, unknown>) => {
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
            const base64data = reader.result as string;
            resolve(base64data.substr(base64data.indexOf(',') + 1));
        };
        reader.onerror = (error) => reject(error);
    });
};

export const getChallengeWords = async (prompt: string, targetLanguage: string, proficiency: ProficiencyLevel): Promise<string[]> => {
    try {
        const { words } = await callGemini({ action: 'words', prompt, targetLanguage, proficiency });
        return words;
    } catch (error) {
        console.error("Error getting challenge words:", error);
        return ["hello", "thank you", "goodbye", "please"];
    }
};

export const evaluateSpeech = async (
    audioBlob: Blob,
    targetLanguage: string,
    proficiency: ProficiencyLevel,
    dailyPrompt: string,
    challengeWords: string[],
    userName: string
): Promise<{ transcription: string; feedback: AIFeedback }> => {
    try {
        return await callGemini({
            action: 'evaluate',
            audio: await blobToBase64(audioBlob),
            mimeType: (audioBlob.type || 'audio/webm').split(';')[0],
            targetLanguage,
            proficiency,
            prompt: dailyPrompt,
            challengeWords,
            userName,
        });
    } catch (error) {
        console.error("Error evaluating speech:", error);
        throw new Error("Failed to process audio. Please try again.");
    }
};
