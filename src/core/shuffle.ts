/** Deterministic Fisher-Yates shuffle seeded by a string so tests and sessions are predictable */
export function shuffleOptions<T>(options: T[], seedStr: string): T[] {
  const arr = [...options];
  if (arr.length <= 1) return arr;
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const nextRand = () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}


/**
 * Reorders a question bank so the correct answer lands in each position about equally often.
 * Shuffling questions one by one can leave a lopsided bank, which rewards always picking one position.
 */
export function balanceAnswerPositions<O extends { key: string }, T extends { id: string; options: O[]; answerKey: string }>(
  items: T[],
): T[] {
  const rank = new Map(shuffleOptions(items, 'answer-positions').map((item, i) => [item.id, i]));
  return items.map((item) => {
    const answer = item.options.find((o) => o.key === item.answerKey)!;
    const options = shuffleOptions(
      item.options.filter((o) => o !== answer),
      item.id,
    );
    options.splice(rank.get(item.id)! % item.options.length, 0, answer);
    return { ...item, options };
  });
}
