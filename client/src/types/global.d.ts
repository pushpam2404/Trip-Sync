import type { MapplsSDK, SpeechRecognitionConstructor } from './sdk';

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
    mappls?: MapplsSDK;
  }

  // Scroll-driven animations, not in TypeScript's DOM library yet.
  class ScrollTimeline extends AnimationTimeline {
    constructor(options?: { source?: Element | null; axis?: 'block' | 'inline' });
  }
  interface KeyframeAnimationOptions {
    rangeStart?: string;
    rangeEnd?: string;
  }
}
