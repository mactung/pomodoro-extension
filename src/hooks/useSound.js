/**
 * useSound — Web Audio API sound effects for Pomodoro extension.
 * No external audio files needed, compatible with Chrome Extension CSP.
 */
export function useSound() {
  /**
   * Play a short, pleasant "start" chime.
   * Two ascending tones (pentatonic feel).
   */
  const playStart = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();

      const playTone = (freq, startTime, duration, gainVal = 0.3) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.01, startTime + duration);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(gainVal, startTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = ctx.currentTime;
      // Two short rising tones
      playTone(523.25, now, 0.12, 0.25);       // C5
      playTone(659.25, now + 0.13, 0.18, 0.3); // E5

      setTimeout(() => ctx.close(), 1000);
    } catch (e) {
      // Silently fail if audio isn't available
    }
  };

  /**
   * Play a gentle bell-like "finish" sound.
   * Three descending tones, slightly longer.
   */
  const playFinish = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();

      const playBell = (freq, startTime, duration, gainVal = 0.35) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        // Add a subtle harmonic overtone for bell-like quality
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2.76, startTime); // inharmonic partial
        gain2.gain.setValueAtTime(0, startTime);
        gain2.gain.linearRampToValueAtTime(gainVal * 0.3, startTime + 0.01);
        gain2.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.6);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(startTime);
        osc2.stop(startTime + duration);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(gainVal, startTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = ctx.currentTime;
      // Three descending bell tones
      playBell(880, now, 0.8, 0.35);         // A5
      playBell(783.99, now + 0.45, 0.8, 0.3); // G5
      playBell(659.25, now + 0.9, 1.0, 0.28); // E5

      setTimeout(() => ctx.close(), 3000);
    } catch (e) {
      // Silently fail if audio isn't available
    }
  };

  return { playStart, playFinish };
}
