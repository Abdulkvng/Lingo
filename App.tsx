
import React, { useState, useCallback, useEffect } from 'react';
import { Screen, AIFeedback, Recording, ProficiencyLevel } from './types';
import PromptScreen from './components/PromptScreen';
import RecordingScreen from './components/RecordingScreen';
import LoadingScreen from './components/LoadingScreen';
import FeedbackScreen from './components/FeedbackScreen';
import CompletionScreen from './components/CompletionScreen';
import DashboardScreen from './components/DashboardScreen';
import ProfileScreen from './components/ProfileScreen';
import OnboardingScreen from './components/OnboardingScreen';
import HistoryScreen from './components/HistoryScreen';
import AppShell from './components/AppShell';
import { evaluateSpeech, getChallengeWords } from './services/geminiService';
import { initDB, saveRecordingToDB, getRecordingsFromDB, clearAllRecordingsFromDB } from './services/db';

const PROMPTS = [
    "Describe your perfect weekend getaway.",
    "What is your favorite food and why? Describe how to make it.",
    "Talk about a movie you recently watched and whether you would recommend it.",
    "Describe your dream vacation.",
    "What are your career goals for the next five years?",
    "If you could have dinner with anyone, living or dead, who would it be and why?",
    "Describe a challenge you overcame and what you learned from it."
];

// Mirrors the server's daily cap in api/gemini.ts so people hear about it before recording.
const DAILY_RECORDINGS = 5;
const utcDay = () => new Date().toISOString().slice(0, 10);
const recordingsToday = () => {
    const [day, count] = (localStorage.getItem('lingo-recordings-today') || '').split(':');
    return day === utcDay() ? Number(count) || 0 : 0;
};

const App: React.FC = () => {
    const [screen, setScreen] = useState<Screen>(Screen.Loading); // Start loading to check DB/Localstorage
    const [currentPrompt] = useState<string>(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
    const [feedback, setFeedback] = useState<AIFeedback | null>(null);
    const [transcription, setTranscription] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [booting, setBooting] = useState(true);
    const [historySelection, setHistorySelection] = useState<Recording | null>(null);
    
    const [userName, setUserName] = useState<string | null>(null);
    
    // Initialize with empty array, load from DB on mount
    const [pastRecordings, setPastRecordings] = useState<Recording[]>([]);
    const [proficiencyLevel, setProficiencyLevel] = useState<ProficiencyLevel>(() => {
        return (localStorage.getItem('lingo-proficiency') as ProficiencyLevel) || 'Beginner';
    });
    
    const [targetLanguage, setTargetLanguage] = useState<string>(() => {
        return localStorage.getItem('lingo-language') || 'English';
    });
    
    const [challengeWords, setChallengeWords] = useState<string[]>([]);
    const [isLoadingWords, setIsLoadingWords] = useState<boolean>(false);

    // Initialization Effect
    useEffect(() => {
        const init = async () => {
            try {
                // Load Name
                const storedName = localStorage.getItem('lingo-username');
                setUserName(storedName);

                // Load DB
                await initDB();
                const recordings = await getRecordingsFromDB();
                const sorted = recordings.sort((a, b) => new Date(b.id).getTime() - new Date(a.id).getTime());
                setPastRecordings(sorted);

                // Decide initial screen
                if (!storedName) {
                    setScreen(Screen.Onboarding);
                } else {
                    setScreen(Screen.Prompt);
                }
            } catch (err) {
                console.error("Initialization error", err);
                // Fallback
                setScreen(Screen.Prompt);
            } finally {
                setBooting(false);
            }
        };
        init();
    }, []);

    useEffect(() => {
        localStorage.setItem('lingo-proficiency', proficiencyLevel);
        localStorage.setItem('lingo-language', targetLanguage);
    }, [proficiencyLevel, targetLanguage]);

    const handleOnboardingComplete = (name: string, language: string) => {
        localStorage.setItem('lingo-username', name);
        localStorage.setItem('lingo-language', language);
        setUserName(name);
        setTargetLanguage(language);
        setScreen(Screen.Prompt);
    };

    const fetchWords = useCallback(async () => {
        setIsLoadingWords(true);
        setError(null);
        try {
            const words = await getChallengeWords(currentPrompt, targetLanguage, proficiencyLevel);
            setChallengeWords(words);
        } catch (err) {
            console.error(err);
            setError("Could not load challenge words. Please try again.");
            setChallengeWords([]);
        } finally {
            setIsLoadingWords(false);
        }
    }, [currentPrompt, targetLanguage, proficiencyLevel]);

    // Fetch once onboarding is done, then again only when the prompt, language or level changes,
    // so the words stay put while moving between screens or recording.
    useEffect(() => {
        if (userName) {
            fetchWords();
        }
    }, [userName, fetchWords]);

    const handleStartRecording = () => {
        if (recordingsToday() >= DAILY_RECORDINGS) {
            setError(`You've used today's ${DAILY_RECORDINGS} recordings. Come back tomorrow.`);
            return;
        }
        setError(null);
        setScreen(Screen.Recording);
    };

    const handleCancelRecording = () => {
        setScreen(Screen.Prompt);
    };

    const handleRecordingComplete = useCallback(async (audioBlob: Blob) => {
        setScreen(Screen.Loading);
        try {
            const result = await evaluateSpeech(audioBlob, targetLanguage, proficiencyLevel, currentPrompt, challengeWords, userName || 'User');
            if (result.transcription && result.feedback) {
                localStorage.setItem('lingo-recordings-today', `${utcDay()}:${recordingsToday() + 1}`);
                setFeedback(result.feedback);
                setTranscription(result.transcription);
                
                const newRecording: Recording = {
                    id: new Date().toISOString(),
                    prompt: currentPrompt,
                    transcription: result.transcription,
                    feedback: result.feedback,
                    date: new Date().toLocaleString(),
                    targetLanguage: targetLanguage,
                    challengeWords: challengeWords,
                    proficiencyLevel: proficiencyLevel,
                };
                
                // Save to DB
                await saveRecordingToDB(newRecording);
                setPastRecordings(prev => [newRecording, ...prev]);

                setScreen(Screen.Feedback);
            } else {
                throw new Error("AI evaluation returned an incomplete format.");
            }
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(errorMessage);
            setScreen(Screen.Prompt);
        }
    }, [currentPrompt, targetLanguage, proficiencyLevel, challengeWords, userName]);
    
    const handleNavigation = (targetScreen: Screen) => {
        setError(null);
        if (targetScreen === Screen.Prompt) {
            setFeedback(null);
            setTranscription('');
        }
        if (targetScreen === Screen.History) {
            setHistorySelection(null);
        }
        setScreen(targetScreen);
    };

    const openRecording = (rec: Recording) => {
        setHistorySelection(rec);
        setScreen(Screen.History);
    };

    if (booting) {
        return <LoadingScreen variant="boot" />;
    }

    // Focused, full-screen steps: no navigation while onboarding, recording or waiting on feedback.
    switch (screen) {
        case Screen.Onboarding:
            return <OnboardingScreen onComplete={handleOnboardingComplete} />;
        case Screen.Recording:
            return <RecordingScreen prompt={currentPrompt} onRecordingComplete={handleRecordingComplete} onCancel={handleCancelRecording} challengeWords={challengeWords} />;
        case Screen.Loading:
            return <LoadingScreen />;
    }

    const renderScreen = () => {
        switch (screen) {
            case Screen.Feedback:
                return feedback && <FeedbackScreen feedback={feedback} transcription={transcription} prompt={currentPrompt} onContinue={() => handleNavigation(Screen.Complete)} onRetry={() => handleNavigation(Screen.Prompt)} />;
            case Screen.Complete:
                return feedback && <CompletionScreen feedback={feedback} onContinue={() => handleNavigation(Screen.Prompt)} />;
            case Screen.Dashboard:
                return <DashboardScreen recordings={pastRecordings} onNavigate={handleNavigation} onOpenRecording={openRecording} />;
            case Screen.History:
                return <HistoryScreen recordings={pastRecordings} selected={historySelection} onSelect={setHistorySelection} onNavigate={handleNavigation} />;
            case Screen.Profile:
                return <ProfileScreen
                            proficiency={proficiencyLevel}
                            setProficiency={setProficiencyLevel}
                            targetLanguage={targetLanguage}
                            onLanguageChange={setTargetLanguage}
                            recordings={pastRecordings}
                            setRecordings={setPastRecordings}
                            userName={userName || 'Guest'}
                        />;
            case Screen.Prompt:
            default:
                return <PromptScreen
                            prompt={currentPrompt}
                            onStartRecording={handleStartRecording}
                            onNavigate={handleNavigation}
                            error={error}
                            targetLanguage={targetLanguage}
                            onLanguageChange={setTargetLanguage}
                            challengeWords={challengeWords}
                            isLoadingWords={isLoadingWords}
                            proficiencyLevel={proficiencyLevel}
                            userName={userName || 'Guest'}
                            lastRecording={pastRecordings[0]}
                        />;
        }
    };

    return (
        <AppShell
            screen={screen}
            onNavigate={handleNavigation}
            userName={userName || 'Guest'}
            targetLanguage={targetLanguage}
            proficiency={proficiencyLevel}
            recordings={pastRecordings}
        >
            {renderScreen()}
        </AppShell>
    );
};

export default App;
