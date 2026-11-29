export function createAudio(seed) {
  let context;
  let noise;
  let rumble;
  let muted = false;

  function unlock() {
    if (!context) {
      context = new AudioContext();
      const samples = context.sampleRate;
      noise = context.createBuffer(1, samples, samples);
      const data = noise.getChannelData(0);
      let state = seed >>> 0;
      for (let i = 0; i < samples; i++) {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        data[i] = state / 2147483648 - 1;
      }
    }
    if (context.state === 'suspended') void context.resume().catch(() => {});
  }

  function tone(frequency, end, duration, delay = 0) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const time = context.currentTime + delay;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(end, time + duration);
    gain.gain.setValueAtTime(0.073, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  function noisy(frequency, volume, duration) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    source.loop = !duration;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    if (duration) {
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
      source.stop(context.currentTime + duration);
    }
    return source;
  }

  return {
    unlock,
    setMuted(value) { muted = value; },
    setThrust(active) {
      if (!context) return;
      if (active && !muted && !rumble) rumble = noisy(168, 0.26);
      if ((!active || muted) && rumble) {
        rumble.stop();
        rumble = null;
      }
    },
    play(event) {
      if (!context || muted) return;
      if (event === 'snap') noisy(2400, 0.27, 0.14);
      else if (event === 'success') {
        [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => tone(note, note, 0.28, 0.075 * i));
      } else if (event === 'place') tone(350, 190, 0.095);
      else tone(520, 450, 0.055);
    },
  };
}
