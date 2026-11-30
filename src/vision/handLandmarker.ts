import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

// Todo autoalojado, sin servicios externos: el WASM lo sirve Vite desde node_modules (vite.config.ts)
// y el modelo está en public/mediapipe (origen y licencia en docs/04-sources.md).
export const WASM_URL = '/mediapipe/wasm';
export const MODEL_URL = '/mediapipe/hand_landmarker.task';

type Mode = 'VIDEO' | 'IMAGE';

let fileset: ReturnType<typeof FilesetResolver.forVisionTasks> | null = null;
const instances = new Map<Mode, Promise<HandLandmarker>>();

/**
 * Carga perezosa y única del detector (~8 MB la primera vez; luego sale de caché).
 * VIDEO para la cámara; IMAGE para analizar las fotos de referencia.
 */
export function getHandLandmarker(mode: Mode = 'VIDEO'): Promise<HandLandmarker> {
  let instance = instances.get(mode);
  if (!instance) {
    instance = (async () => {
      fileset ??= FilesetResolver.forVisionTasks(WASM_URL);
      const files = await fileset;
      const create = (delegate: 'GPU' | 'CPU') =>
        HandLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: mode,
          numHands: 1,
          minHandDetectionConfidence: mode === 'IMAGE' ? 0.3 : 0.5,
        });
      // Las fotos de referencia se analizan una sola vez: la CPU basta y no depende de WebGL.
      if (mode === 'IMAGE') return create('CPU');
      try {
        return await create('GPU');
      } catch {
        return await create('CPU');
      }
    })().catch((err) => {
      instances.delete(mode); // permitir reintentar
      fileset = null;
      throw err;
    });
    instances.set(mode, instance);
  }
  return instance;
}
