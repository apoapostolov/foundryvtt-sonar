export async function runParallel<T>(items: readonly T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  if (!items.length) return;
  const workers = Math.max(1, Math.min(Math.trunc(limit) || 1, items.length));
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const item = items[cursor];
      cursor += 1;
      await task(item);
    }
  };
  await Promise.all(Array.from({ length: workers }, worker));
}
