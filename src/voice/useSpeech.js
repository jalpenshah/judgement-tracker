import { useCallback, useEffect, useRef, useState } from 'react';

export const getRecognitionClass = () => (typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);
export const isVoiceSupported = () => Boolean(getRecognitionClass());

const fatalErrors = {
    'not-allowed': 'Microphone access was blocked. Allow it in the browser settings and try again.',
    'service-not-allowed': 'Speech recognition is not available in this browser.',
    'audio-capture': 'No microphone was found.',
};

/**
 * Continuous speech recognition plus spoken prompts.
 * The microphone is paused while the app is talking so it never hears (and acts on) its own prompts.
 * `start` must be called from a tap, as browsers only allow the microphone and speech after a user gesture.
 */
const useSpeech = ({ lang, speakPrompts, onTranscript }) => {
    const [status, setStatus] = useState('off'); // off | listening | speaking | paused
    const [error, setError] = useState(null);
    const recognitionRef = useRef(null);
    const activeRef = useRef(false);
    const speakingRef = useRef(false);
    const speechIdRef = useRef(0);
    const wakeLockRef = useRef(null);
    const restartTimerRef = useRef(null);
    const audioRef = useRef(null);
    const onTranscriptRef = useRef(onTranscript);
    onTranscriptRef.current = onTranscript;

    const requestWakeLock = useCallback(async () => {
        try {
            if (navigator.wakeLock && !wakeLockRef.current) {
                wakeLockRef.current = await navigator.wakeLock.request('screen');
                wakeLockRef.current.addEventListener('release', () => {
                    wakeLockRef.current = null;
                });
            }
        } catch (e) {
            // Keeping the screen on is a nice-to-have; carry on without it
        }
    }, []);

    const listen = useCallback(() => {
        clearTimeout(restartTimerRef.current);
        if (!activeRef.current || speakingRef.current || !recognitionRef.current) {
            return;
        }
        try {
            recognitionRef.current.start();
        } catch (e) {
            // Already running; `onend` restarts it if it stops
        }
        setStatus('listening');
    }, []);

    const stop = useCallback(() => {
        activeRef.current = false;
        speakingRef.current = false;
        clearTimeout(restartTimerRef.current);
        try {
            recognitionRef.current?.abort();
        } catch (e) {
            // ignore
        }
        window.speechSynthesis?.cancel();
        wakeLockRef.current?.release().catch(() => {});
        wakeLockRef.current = null;
        setStatus('off');
    }, []);

    const start = useCallback(() => {
        const Recognition = getRecognitionClass();
        if (!Recognition) {
            setError('Voice control is not supported in this browser.');
            return false;
        }
        setError(null);
        if (!recognitionRef.current) {
            const recognition = new Recognition();
            recognition.continuous = true;
            recognition.interimResults = false;
            recognition.maxAlternatives = 3;
            recognition.onresult = (event) => {
                if (speakingRef.current) {
                    return;
                }
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const result = event.results[i];
                    if (result.isFinal) {
                        onTranscriptRef.current(Array.from(result, (alternative) => alternative.transcript));
                    }
                }
            };
            recognition.onerror = (event) => {
                if (fatalErrors[event.error]) {
                    setError(fatalErrors[event.error]);
                    stop();
                }
            };
            recognition.onend = () => {
                if (activeRef.current && !speakingRef.current) {
                    // Browsers end continuous sessions after silence; quietly pick up again
                    restartTimerRef.current = setTimeout(listen, 250);
                }
            };
            recognitionRef.current = recognition;
        }
        recognitionRef.current.lang = lang;
        activeRef.current = true;
        // iOS only allows speech after it has been started from a tap, so prime it here
        if (speakPrompts && window.speechSynthesis) {
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(new SpeechSynthesisUtterance(''));
        }
        // Audio must also be unlocked from the tap for the wake-word chime to play later
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            try {
                audioRef.current = audioRef.current || new AudioContextClass();
                audioRef.current.resume?.();
            } catch (e) {
                audioRef.current = null;
            }
        }
        requestWakeLock();
        listen();
        return true;
    }, [lang, speakPrompts, listen, stop, requestWakeLock]);

    const speak = useCallback(
        (text) =>
            new Promise((resolve) => {
                if (!activeRef.current || !text || !speakPrompts || !window.speechSynthesis) {
                    resolve();
                    return;
                }
                const id = ++speechIdRef.current;
                speakingRef.current = true;
                setStatus('speaking');
                try {
                    recognitionRef.current?.abort();
                } catch (e) {
                    // ignore
                }
                let finished = false;
                const done = () => {
                    if (finished) {
                        return;
                    }
                    finished = true;
                    if (id !== speechIdRef.current) {
                        resolve();
                        return;
                    }
                    // Small gap so the tail of the prompt isn't picked up by the microphone
                    setTimeout(() => {
                        if (id === speechIdRef.current) {
                            speakingRef.current = false;
                            listen();
                        }
                        resolve();
                    }, 350);
                };
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = lang;
                utterance.rate = 1.05;
                utterance.onend = done;
                utterance.onerror = done;
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(utterance);
                // Some browsers occasionally never fire `onend`
                setTimeout(done, 2500 + text.length * 90);
            }),
        [lang, speakPrompts, listen]
    );

    // A short rising blip that says "I'm listening" without pausing the microphone like speech would
    const chime = useCallback(() => {
        const context = audioRef.current;
        if (!activeRef.current || !context) {
            return;
        }
        try {
            const now = context.currentTime;
            const gain = context.createGain();
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
            gain.connect(context.destination);
            const oscillator = context.createOscillator();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(660, now);
            oscillator.frequency.setValueAtTime(990, now + 0.09);
            oscillator.connect(gain);
            oscillator.start(now);
            oscillator.stop(now + 0.24);
        } catch (e) {
            // The visual cue is enough if audio isn't available
        }
    }, []);

    useEffect(() => {
        const onVisibility = () => {
            if (document.visibilityState === 'visible' && activeRef.current) {
                requestWakeLock();
                listen();
            }
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, [requestWakeLock, listen]);

    useEffect(() => stop, [stop]);

    return { status, error, active: status !== 'off', start, stop, speak, chime, resume: listen };
};

export default useSpeech;
