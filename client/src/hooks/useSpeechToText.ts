import { useState, useRef, useCallback } from 'react';
import type { SpeechRecognitionInstance, SpeechRecognitionResultEvent } from '../types/sdk';

/** Browser speech recognition for filling a text field by voice. */
export function useSpeechToText(onResult: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const startListening = useCallback(async () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    setError(null);
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setError('Voice input doesn’t work in this browser.');
      return;
    }

    try {
      // Ask for the microphone first so a denial gives a clear message.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      setError('The microphone is blocked. Allow it in your browser’s site settings.');
      return;
    }

    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event: SpeechRecognitionResultEvent) => onResult(event.results[0][0].transcript);
    recognition.start();
  }, [onResult]);

  return { isListening, error, startListening, setError };
}
