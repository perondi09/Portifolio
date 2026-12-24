/** localStorage em memória; `broken` simula navegador que bloqueia o armazenamento. */
export function fakeStorage(initial: Record<string, unknown> = {}, { broken = false } = {}) {
  const data = new Map(Object.entries(initial));
  const guard = () => {
    if (broken) throw new Error('bloqueado');
  };
  return {
    data,
    getItem(key: string) {
      guard();
      return data.get(key) ?? null;
    },
    setItem(key: string, value: unknown) {
      guard();
      data.set(key, String(value));
    },
  };
}
