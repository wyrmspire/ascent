export const Haptic = {
  LightTick: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  },
  HeavyThud: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([40, 30, 40]);
    }
  },
  Trill: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      // Rapid-fire short bursts — satisfying approval dopamine hit
      navigator.vibrate([10, 8, 10, 8, 10, 8, 10]);
    }
  }
};
