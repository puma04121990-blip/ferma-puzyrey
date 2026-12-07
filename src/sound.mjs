export const SOUND_KEY = 'babyl-farms:muted:v1';

const tones = {
  shot: [[0,360,0.12,'triangle']],
  pop: [[0,540,0.10,'sine'], [0.035,710,0.11,'triangle']],
  drop: [[0,510,0.13,'sine'], [0.065,310,0.14,'sine']],
  glass: [[0,820,0.07,'sine'], [0.025,660,0.085,'triangle']],
  won: [[0,392,0.13,'triangle'], [0.08,523,0.14,'triangle'], [0.16,659,0.24,'sine']],
  lost: [[0,350,0.14,'sine'], [0.12,270,0.17,'sine']],
  purchase: [[0,545,0.13,'sine'], [0.065,700,0.16,'triangle']],
};

export function createFarmSound({ storage, Context } = {}) {
  let audio, muted = false, output;
  const live = new Set();
  try { muted = storage?.getItem(SOUND_KEY) === '1'; } catch {}

  function silence() {
    for (const note of live) {
      try { note.stop(); } catch {}
    }
    live.clear();
  }

  return {
    get muted() { return muted; },
    setMuted(value) {
      muted = Boolean(value);
      if (muted) silence();
      try { storage?.setItem(SOUND_KEY, muted ? '1' : '0'); } catch {}
    },
    async unlock() {
      if (!Context || muted) return false;
      try {
        if (!audio) {
          audio = new Context();
          output = audio.createGain();
          output.gain.value = 0.18;
          output.connect(audio.destination);
        }
        if (audio.state === 'suspended') await audio.resume();
        return audio.state === 'running';
      } catch {
        return false;
      }
    },
    silence,
    play(cue) {
      if (muted || audio?.state !== 'running' || !output || !tones[cue]) return false;
      const now = audio.currentTime;
      for (const [offset, hz, duration, type] of tones[cue]) {
        const at = now + offset, end = at + duration;
        const note = audio.createOscillator(), envelope = audio.createGain();
        note.type = type;
        note.frequency.setValueAtTime(hz, at);
        envelope.gain.setValueAtTime(0.001, at);
        envelope.gain.exponentialRampToValueAtTime(0.15, at+0.015);
        envelope.gain.exponentialRampToValueAtTime(0.001, end);
        note.connect(envelope);
        envelope.connect(output);
        note.onended = () => { live.delete(note); note.disconnect(); envelope.disconnect(); };
        live.add(note);
        note.start(at);
        note.stop(end+0.01);
      }
      return true;
    }
  };
}
