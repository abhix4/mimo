// Downmixing is handled by the node. Average the device samples down to
// 16 kHz mono, then transfer 100 ms at a time without retaining a recording.
class DictationPCM extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(1600);
    this.index = this.phase = this.count = this.sum = 0;
    this.finished = false;
    this.paused = false;
    this.port.onmessage = ({ data }) => {
      if (data === 'pause' || data === 'resume') {
        this.paused = data === 'pause';
        return;
      }
      if (data !== 'flush') return;
      this.finished = true;
      if (this.index) this.port.postMessage(this.samples.slice(0, this.index));
      this.port.postMessage('finish');
    };
  }

  process(inputs) {
    if (this.finished) return false;
    if (this.paused) return true;
    const channel = inputs[0][0];
    if (!channel) return true;
    for (const sample of channel) {
      this.sum += sample;
      this.count++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      this.samples[this.index++] = this.sum / this.count;
      this.sum = this.count = 0;
      if (this.index === this.samples.length) {
        this.port.postMessage(this.samples, [this.samples.buffer]);
        this.samples = new Float32Array(1600);
        this.index = 0;
      }
    }
    return true;
  }
}
registerProcessor('dictation-pcm', DictationPCM);
