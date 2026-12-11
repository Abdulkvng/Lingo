import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRecorder } from '../hooks/useRecorder';
import { useReducedMotion } from '../hooks/motion';
import DitherCanvas, { Field } from './DitherCanvas';
import { LogoMark } from './Logo';
import { delay } from './Header';

interface RecordingScreenProps {
  prompt: string;
  followUps: string[];
  challengeWords: string[];
  onRecordingComplete: (blob: Blob) => void;
  onCancel: () => void;
}

const BINS = 40; // low end of the spectrum, where speech lives
const VISUALIZER_COLORS: [string, string] = ['#16150F', '#FF4D1F'];

const RecordingScreen: React.FC<RecordingScreenProps> = ({ prompt, followUps, challengeWords, onRecordingComplete, onCancel }) => {
  const { isRecording, startRecording, stopRecording, cancelRecording, error, volume, analyserRef } = useRecorder({ onRecordingComplete });
  const reduced = useReducedMotion();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    startRecording();
  }, [startRecording]);

  useEffect(() => {
    if (!isRecording) return;
    const started = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(id);
  }, [isRecording]);

  const handleCancel = () => {
    cancelRecording();
    onCancel();
  };

  // Space finishes the take, Escape throws it away.
  const keyHandlers = useRef({ stop: stopRecording, cancel: handleCancel, isRecording });
  keyHandlers.current = { stop: stopRecording, cancel: handleCancel, isRecording };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && keyHandlers.current.isRecording) {
        e.preventDefault();
        keyHandlers.current.stop();
      } else if (e.key === 'Escape') {
        keyHandlers.current.cancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Mirrored spectrum: low frequencies in the middle, fading toward the tips of each bar.
  const field = useMemo<Field>(() => {
    const levels = new Float32Array(BINS);
    const raw = new Uint8Array(128);
    let lastT = -1;
    return (u, v, t) => {
      if (t !== lastT) {
        lastT = t;
        const analyser = analyserRef.current;
        if (analyser) analyser.getByteFrequencyData(raw);
        for (let i = 0; i < BINS; i++) {
          const target = analyser ? raw[i] / 255 : 0;
          levels[i] += (target - levels[i]) * 0.35;
        }
      }
      const idx = Math.min(BINS - 1, Math.floor(Math.abs(u - 0.5) * 2 * BINS));
      const idle = 0.05 + 0.03 * Math.sin(u * 26 - t * 3);
      const amp = Math.max(idle, levels[idx] * 0.95);
      const dist = Math.abs(v - 0.5) * 2;
      return dist < amp ? 1 - (dist / amp) * 0.75 : 0;
    };
  }, [analyserRef]);

  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="screen-enter h-dvh flex flex-col bg-ink text-paper overflow-hidden">
      <div className="flex items-center justify-between px-5 sm:px-8 h-16 flex-shrink-0">
        <button onClick={handleCancel} className="btn group inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-paper/60 hover:text-paper">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          Cancel
        </button>
        <LogoMark className="w-5 h-5 text-paper/30" />
        <div className="flex items-center gap-2 font-mono text-sm tabular-nums" aria-live="off">
          <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-signal caret' : 'bg-paper/30'}`} />
          {isRecording ? 'REC' : 'MIC'} {time}
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center px-5 sm:px-8">
        <div className="max-w-3xl text-center pt-4 sm:pt-10">
          <p className="rise font-display text-[26px] sm:text-[34px] lg:text-[42px] leading-[1.08] font-bold tracking-[-0.03em]">{prompt}</p>
          <p className="rise mt-4 text-paper/60 text-sm sm:text-base leading-relaxed" style={delay(1)}>
            {followUps.join(' · ')}
          </p>
          {challengeWords.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {challengeWords.map((word, i) => (
                <span key={word} className="rise rounded-full border border-paper/20 px-3.5 py-1.5 font-mono text-sm text-paper/80" style={delay(i + 1)}>
                  {word}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="w-full max-w-5xl flex-1 min-h-[120px] my-6 sm:my-10">
          <DitherCanvas field={field} colors={VISUALIZER_COLORS} cell={5} fps={30} className="w-full h-full" />
        </div>
      </div>

      <div className="flex flex-col items-center pb-10 sm:pb-14 flex-shrink-0 px-5">
        {error ? (
          <div className="text-center max-w-sm">
            <p className="text-signal">{error}</p>
            <button onClick={handleCancel} className="btn mt-5 rounded-xl border border-paper/30 px-5 py-3 font-semibold hover:border-paper">Back to practice</button>
          </div>
        ) : (
          <>
            <div className="relative w-24 h-24 grid place-items-center">
              <span
                className="absolute inset-0 rounded-full bg-signal/25 transition-transform duration-100 ease-out"
                style={{ transform: reduced ? undefined : `scale(${1 + volume * 0.9})` }}
                aria-hidden="true"
              />
              <button
                onClick={stopRecording}
                disabled={!isRecording}
                className="btn relative w-20 h-20 rounded-full bg-signal grid place-items-center hover:bg-[#FF6236] disabled:opacity-50"
                aria-label="Stop recording"
              >
                <span className="w-7 h-7 rounded-[5px] bg-ink" />
              </button>
            </div>
            <p className="mt-5 font-mono text-xs uppercase tracking-wider text-paper/50">
              {isRecording ? <>Tap to finish <span className="hidden lg:inline">· space</span></> : 'Waiting for microphone…'}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default RecordingScreen;
