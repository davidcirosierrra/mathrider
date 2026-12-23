/** Lee JSON de localStorage; null si no hay, está roto o no se puede usar. */
export function readStored(key: string): unknown {
  try {
    const raw = globalThis.localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    globalThis.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Cuota agotada o modo privado: se juega igual, sin guardar
  }
}
