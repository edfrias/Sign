import { afterEach, describe, expect, it, vi } from 'vitest';

/** Módulo nuevo en cada prueba: la petición se hace una vez por sesión. */
async function load(storage: Partial<StorageManager> | undefined) {
  vi.resetModules();
  vi.stubGlobal('navigator', { storage });
  return import('./persist');
}

afterEach(() => vi.unstubAllGlobals());

describe('almacenamiento persistente', () => {
  it('lo pide una sola vez por sesión', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    const { requestPersistentStorage } = await load({ persisted: vi.fn().mockResolvedValue(false), persist });
    requestPersistentStorage();
    requestPersistentStorage();
    await vi.waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
  });

  it('no lo vuelve a pedir si ya es persistente (Firefox preguntaría otra vez)', async () => {
    const persist = vi.fn();
    const { requestPersistentStorage } = await load({ persisted: vi.fn().mockResolvedValue(true), persist });
    requestPersistentStorage();
    await new Promise((r) => setTimeout(r, 0));
    expect(persist).not.toHaveBeenCalled();
  });

  it('sin la API no falla, y el estado es «no se sabe»', async () => {
    const { requestPersistentStorage, isStoragePersisted } = await load(undefined);
    expect(() => requestPersistentStorage()).not.toThrow();
    expect(await isStoragePersisted()).toBeNull();
  });
});
