// Original quiet plucked loop, synthesized once on demand; no download or timer.
const melody = [67,72,76,null,74,71,67,null,69,72,76,null,77,74,72,null];
const bass = [48,43,45,41];
const freq = midi => 440 * 2 ** ((midi-69)/12);

export function createFarmTheme(audio) {
  const rate = audio.sampleRate, beat = .53;
  const buffer = audio.createBuffer(1,Math.ceil(rate*beat*melody.length),rate);
  const channel = buffer.getChannelData(0);
  function pluck(note, start, duration, volume) {
    const from = Math.round(start*rate);
    const length = Math.min(channel.length-from,Math.round(duration*rate));
    const omega = 2*Math.PI*freq(note);
    for(let i=0;i<length;i++){
      const t = i/rate, edge = Math.min(1,t/.012,(length-i-1)/(.045*rate));
      const tone = Math.sin(omega*t) + .21*Math.sin(2*omega*t) + .08*Math.sin(3*omega*t);
      channel[from+i] += volume * Math.max(0,edge) * Math.exp(-4.3*t) * tone;
    }
  }
  melody.forEach((note,i) => { if (note) pluck(note,i*beat,.48,.14); });
  bass.forEach((note,i) => { pluck(note,i*4*beat,.85,.10); pluck(note+7,(i*4+2)*beat,.52,.06); });
  return buffer;
}
