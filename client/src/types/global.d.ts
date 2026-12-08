import type { MapplsSDK, SpeechRecognitionConstructor } from './sdk';

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
    mappls?: MapplsSDK;
  }
}
