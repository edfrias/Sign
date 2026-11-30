/**
 * Almacenamiento persistente: pide al navegador que no borre los datos de Sign para liberar espacio.
 * Sin esto, una web no instalada puede perder el progreso (Safari lo borra tras ~7 días sin visitas;
 * Chrome y otros, si falta espacio). Chrome lo concede sin preguntar según el uso; Firefox muestra
 * un aviso de permiso. Por eso se pide solo tras una acción de la persona (completar una lección,
 * responder, calibrar, importar una copia), nunca desde un temporizador.
 */
let requested = false;

function storageManager(): StorageManager | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.storage;
}

/** Una vez por sesión; si el navegador no lo admite o lo rechaza, no pasa nada. */
export function requestPersistentStorage(): void {
  if (requested) return;
  requested = true;
  const storage = storageManager();
  if (!storage?.persist || !storage.persisted) return;
  storage
    .persisted()
    .then((already) => already || storage.persist())
    .catch(() => {
      /* no disponible: queda la copia de seguridad manual */
    });
}

/** true/false según el navegador; null si no lo sabe decir. */
export async function isStoragePersisted(): Promise<boolean | null> {
  const storage = storageManager();
  if (!storage?.persisted) return null;
  try {
    return await storage.persisted();
  } catch {
    return null;
  }
}
