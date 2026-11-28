import { JOINTS } from './mini/engine.js';

const size = 192;
const joints = [5, 6, 7, 8, 9, 10];
const modelUrl = new URL(
  './vendor/movenet-lightning-v4/model.json',
  import.meta.url
).href;

export async function createPoseDetector() {
  const tf = await import('./vendor/tf-4.22.0.mjs');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Camera frame canvas unavailable');

  // Warm up the graph before calibration. Browsers without usable WebGL can use the CPU backend.
  let model;
  for (const backend of ['webgl', 'cpu']) {
    try {
      if (!(await tf.setBackend(backend))) continue;
      model = await tf.loadGraphModel(modelUrl);
      const input = tf.zeros([1, size, size, 3], 'int32');
      try {
        const output = model.execute(input);
        try {
          await output.data();
        } finally {
          tf.dispose(output);
        }
      } finally {
        input.dispose();
      }
      break;
    } catch (error) {
      model?.dispose();
      model = null;
      if (backend === 'cpu') throw error;
    }
  }
  if (!model) throw new Error('Pose model unavailable');

  let busy = false,
    closed = false;
  return {
    async detect(video) {
      if (closed || busy) return null;
      busy = true;
      const width = video.videoWidth,
        height = video.videoHeight;
      const scale = Math.min(size / width, size / height);
      const left = (size - width * scale) / 2,
        top = (size - height * scale) / 2;
      let input, output;
      try {
        context.fillStyle = '#000';
        context.fillRect(0, 0, size, size);
        context.drawImage(video, left, top, width * scale, height * scale);
        input = tf.tidy(() => tf.browser.fromPixels(canvas).expandDims(0));
        output = model.execute(input);
        const values = await output.data();
        return Object.fromEntries(
          JOINTS.map((joint, i) => {
            const offset = joints[i] * 3;
            return [
              joint,
              {
                x: (values[offset + 1] * size - left) / scale,
                y: (values[offset] * size - top) / scale,
                score: values[offset + 2]
              }
            ];
          })
        );
      } finally {
        tf.dispose([input, output].filter(Boolean));
        busy = false;
        if (closed) model.dispose();
      }
    },
    close() {
      if (closed) return;
      closed = true;
      if (!busy) model.dispose();
    }
  };
}
