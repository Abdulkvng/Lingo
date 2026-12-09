import { useState, useRef, useCallback, useEffect } from 'react';

type UseRecorderProps = {
    onRecordingComplete: (blob: Blob) => void;
};

export const useRecorder = ({ onRecordingComplete }: UseRecorderProps) => {
    const [isRecording, setIsRecording] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [volume, setVolume] = useState(0);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameIdRef = useRef<number | null>(null);
    // Set when the take should be thrown away (cancel or unmount) instead of sent for feedback.
    const discardRef = useRef(false);
    // Bumped by every stop/cancel so a start that is still waiting on the mic knows it is stale.
    const sessionRef = useRef(0);
    const onCompleteRef = useRef(onRecordingComplete);
    onCompleteRef.current = onRecordingComplete;

    const releaseResources = useCallback(() => {
        if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close();
        audioContextRef.current = null;
        analyserRef.current = null;
        streamRef.current?.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }, []);

    const startRecording = useCallback(async () => {
        if (mediaRecorderRef.current) return;
        const session = sessionRef.current;
        setError(null);
        discardRef.current = false;

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (session !== sessionRef.current) {
                // Cancelled or unmounted while the permission prompt was open.
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            streamRef.current = stream;

            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;
            audioChunksRef.current = [];

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };

            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
                audioChunksRef.current = [];
                mediaRecorderRef.current = null;
                releaseResources();
                if (!discardRef.current) onCompleteRef.current(audioBlob);
            };

            const context = new (window.AudioContext || (window as any).webkitAudioContext)();
            audioContextRef.current = context;
            const source = context.createMediaStreamSource(stream);
            const analyser = context.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.75;
            analyserRef.current = analyser;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            source.connect(analyser);

            const updateVolume = () => {
                if (context.state === 'closed') return;
                analyser.getByteTimeDomainData(dataArray);
                let sumSquares = 0.0;
                for (let i = 0; i < dataArray.length; i++) {
                    const v = (dataArray[i] / 128.0) - 1.0; // Normalize to -1.0 to 1.0
                    sumSquares += v * v;
                }
                const rms = Math.sqrt(sumSquares / dataArray.length);
                setVolume(Math.min(1, rms * 2.5)); // Clamp and amplify for better visualization
                animationFrameIdRef.current = requestAnimationFrame(updateVolume);
            };

            recorder.start();
            setIsRecording(true);
            updateVolume();
        } catch (err) {
            console.error("Error starting recording:", err);
            setError("Microphone access was denied. Please allow microphone access in your browser settings.");
            setIsRecording(false);
        }
    }, [releaseResources]);

    const finish = useCallback((discard: boolean) => {
        discardRef.current = discard;
        sessionRef.current++;
        const recorder = mediaRecorderRef.current;
        if (recorder && recorder.state === 'recording') {
            recorder.stop(); // onstop releases the mic and hands off the blob
        } else {
            releaseResources();
        }
        setIsRecording(false);
        setVolume(0);
    }, [releaseResources]);

    const stopRecording = useCallback(() => finish(false), [finish]);
    const cancelRecording = useCallback(() => finish(true), [finish]);

    // Leaving the screen mid-take must not keep the mic open or submit a half recording.
    useEffect(() => () => finish(true), [finish]);

    return { isRecording, startRecording, stopRecording, cancelRecording, error, volume, analyserRef };
};
