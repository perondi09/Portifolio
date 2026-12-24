/** localStorage em memória; `broken` simula navegador que bloqueia o armazenamento. */
export function fakeStorage(initial = {}, { broken = false } = {}) {
  const data = new Map(Object.entries(initial));
  const guard = () => {
    if (broken) throw new Error('bloqueado');
  };
  return {
    data,
    getItem(key) {
      guard();
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      guard();
      data.set(key, String(value));
    },
  };
}
