// Leise Geraeusche, im Browser selbst erzeugt (keine Dateien), und kurzes Vibrieren
let ctx, bus, ruhe; const on = { sound: true, buzz: true }
export const setSound = o => Object.assign(on, o)
// Browser erlauben Ton erst nach dem ersten Tipp
export function wakeSound() {
  if (!on.sound) return
  try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); bus = ctx.createGain(); bus.gain.value = .5; bus.connect(ctx.destination) } if (ctx.state !== 'running') ctx.resume().catch(() => {}); still() } catch (e) { ctx = null }
}
// Eine offene Tonausgabe kostet Akku, auch wenn nichts zu hoeren ist: nach ein paar stillen Sekunden schliessen
const still = () => { clearTimeout(ruhe); ruhe = setTimeout(hushSound, 5000) }
export const hushSound = () => { clearTimeout(ruhe); try { ctx?.suspend() } catch (e) { /* egal */ } }
function noise(at, len, freq, vol) {
  const n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol; s.connect(f).connect(g).connect(bus); s.start(ctx.currentTime + at)
}
function tone(at, freq, len, vol, type = 'triangle', to = freq) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02)
}
const PLAY = {
  karte: () => { noise(0, .07, 2400 + Math.random() * 700, .5); tone(0, 170, .06, .16, 'sine', 90) },
  stich: () => { for (let i = 0; i < 3; i++) noise(i * .045, .06, 1500 + i * 300, .3) },
  geben: () => { for (let i = 0; i < 10; i++) noise(i * .075, .05, 2600 + Math.random() * 900, .28) },
  chips: () => { for (let i = 0; i < 3; i++) { tone(i * .05, 3100 + Math.random() * 900, .05, .09, 'sine'); noise(i * .05, .03, 4200, .2) } },
  klopf: () => { tone(0, 210, .08, .3, 'sine', 110); noise(0, .03, 700, .25) },
  gewonnen: () => [523, 659, 784].forEach((f, i) => tone(i * .11, f, .32, .16)),
  verloren: () => [330, 262].forEach((f, i) => tone(i * .16, f, .34, .13)),
  kontra: () => { tone(0, 150, .16, .4, 'sine', 70); tone(.14, 150, .2, .4, 'sine', 65); noise(0, .05, 500, .4) }
}
export function play(name) {
  if (!on.sound || !ctx || document.visibilityState !== 'visible') return; const los = () => { still(); try { PLAY[name]() } catch (e) { /* dann still */ } }
  if (ctx.state === 'running') return los(); const seit = performance.now(); try { ctx.resume().then(() => performance.now() - seit < 400 && los(), () => {}) } catch (e) { /* dann still */ }
}
export function buzz(ms) { if (on.buzz) try { navigator.vibrate?.(ms) } catch (e) { /* kann nicht jedes Geraet */ } }
