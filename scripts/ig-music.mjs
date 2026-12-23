// Reels için telifsiz arka plan müziği üretir (tamamen kodla sentezlenir).
// Kullanım: node scripts/ig-music.mjs  -> assets/ig-music/*.m4a (ffmpeg gerekir)
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const SR = 44100
const OUT = join(process.cwd(), 'assets', 'ig-music')
mkdirSync(OUT, { recursive: true })

const midi = (n) => 440 * 2 ** ((n - 69) / 12)
// Yumuşak, iyimser akor dizileri (MIDI notaları)
const TRACKS = [
  { name: 'sabah', bpm: 84, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]] },
  { name: 'odak', bpm: 78, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60]] },
  { name: 'ferah', bpm: 90, chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]] },
  { name: 'akis', bpm: 82, chords: [[52, 59, 64, 67], [48, 55, 60, 64], [55, 62, 67, 71], [50, 57, 62, 66]] },
]
const SECONDS = 32

function synth({ bpm, chords }) {
  const n = SR * SECONDS
  const L = new Float32Array(n), R = new Float32Array(n)
  const beat = 60 / bpm, bar = beat * 4
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const ci = Math.floor(t / bar) % chords.length
    const inBar = t % bar
    const chord = chords[ci]
    // Pad: yavaş giriş/çıkışlı yumuşak akor
    const env = Math.min(1, inBar / 0.6) * Math.min(1, (bar - inBar) / 0.4)
    let pad = 0
    chord.forEach((note, k) => {
      const f = midi(note)
      pad += (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * 2 * f * t + k)) * (k === 0 ? 0.9 : 0.6)
    })
    pad *= 0.05 * env
    // Arpej: sekizlik notalar, hızlı sönen çan benzeri ton
    const step = Math.floor(inBar / (beat / 2))
    const st = inBar - step * (beat / 2)
    const an = chord[[1, 2, 3, 2, 1, 2, 3, 0][step % 8]] + 12
    const af = midi(an)
    const arp = Math.sin(2 * Math.PI * af * st) * Math.exp(-st * 6) * 0.07 * Math.min(1, st / 0.004)
    // Bas: her vuruşta yumuşak kök nota
    const bt = inBar % beat
    const bass = Math.sin(2 * Math.PI * midi(chord[0] - 12) * t) * Math.exp(-bt * 3) * 0.12
    // Hafif "shaker": filtrelenmiş gürültü, ara vuruşlarda
    const ht = (inBar + beat / 2) % beat
    const shaker = (Math.random() * 2 - 1) * Math.exp(-ht * 40) * 0.015
    L[i] = pad + arp * 0.8 + bass + shaker
    R[i] = pad + arp * 1.0 + bass + shaker * 0.8
  }
  // Basit yankı (stereo genişlik)
  const d = Math.floor(SR * 0.23)
  for (let i = d; i < n; i++) { L[i] += R[i - d] * 0.25; R[i] += L[i - d] * 0.25 }
  return [L, R]
}

function wav([L, R]) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24)
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40)
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
  const g = 0.8 / (peak || 1)
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4)
    buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4)
  }
  return buf
}

for (const tr of TRACKS) {
  const tmp = join(OUT, `${tr.name}.wav`)
  writeFileSync(tmp, wav(synth(tr)))
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-af', 'lowpass=f=6000,afade=t=in:d=1.5',
    '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', join(OUT, `${tr.name}.m4a`)])
  rmSync(tmp)
  console.log('ok', tr.name)
}
