import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OPEN_QUESTIONS } from '../../registry/openQuestions';

const rows = () =>
  readFileSync(new URL('../../../docs/sandbox-question-audit.md', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => /^\| [a-z0-9-]+\/[a-z0-9-]+ \|/.test(line))
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));

describe('sandbox question audit', () => {
  it('has one row per open question, with evidence and the question as published', () => {
    const table = rows();
    expect(table.map((r) => r[0]).sort()).toEqual(Object.keys(OPEN_QUESTIONS).sort());
    for (const [key, verdict, evidence, question] of table) {
      expect(['kept', 'rewritten'], key).toContain(verdict);
      expect(evidence.length, key).toBeGreaterThan(0);
      expect(question, key).toBe(OPEN_QUESTIONS[key]);
    }
  });
});
