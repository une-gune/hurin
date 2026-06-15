let audioCtx: AudioContext | null = null;

/**
 * Initializes and resumes the AudioContext if needed.
 * This should be triggered by a user action to comply with browser autoplay policies.
 */
export function initAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  return audioCtx;
}

/**
 * Synthesizes a beautiful glass wind chime (Furin) sound.
 * 
 * @param intensity - Swing or strike intensity between 0.0 and 1.0
 * @param pitchMultiplier - Adjusts the overall pitch (e.g. 0.8 for deep chime, 1.2 for tiny chime)
 */
export function playChime(intensity: number = 0.5, pitchMultiplier: number = 1.0) {
  // Silenced as requested by user
}
