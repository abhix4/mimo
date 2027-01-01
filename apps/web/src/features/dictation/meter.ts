// Each 16 kHz microphone packet is 100 ms. Keep only the level of each
// 50 ms window for the display. Quiet rooms should look quiet.
export function voiceLevels(samples: Float32Array) {
  const levels: number[] = [];
  for (let start = 0; start < samples.length; start += 800) {
    const end = Math.min(start + 800, samples.length);
    let power = 0;
    for (let i = start; i < end; i++) power += samples[i] ** 2;
    const db = 10 * Math.log10(power / (end - start));
    levels.push(Math.max(0, Math.min(1, (db + 54) / 52)) ** 1.4);
  }
  return levels;
}

export function elapsedTime(samples: number) {
  const seconds = Math.floor(samples / 16000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
