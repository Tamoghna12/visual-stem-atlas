import { anova, kruskalWallis, welchAnova } from './manyGroups';
import { mannWhitney, pairedT, welchT, wilcoxonSignedRank } from './twoGroups';
import type { Group, Outcome, TestId } from './types';

export interface Answers {
  outcome: 'continuous' | 'count' | 'proportion' | 'category' | 'time-to-event';
  groups: number;
  matched: boolean;
  factors: 1 | 2;
  /** What one value in a column is. */
  unit: 'independent' | 'same-sample';
  comparison: 'all-pairs' | 'vs-control';
  /** Ordinal scores, or the student asked for ranks. */
  ranksPreferred: boolean;
}

export interface NotThis { test: string; reason: string }
export type Choice =
  | { ok: true; test: TestId; why: string[]; notOthers: NotThis[]; warnings: string[] }
  | { ok: false; reason: string };

export const TEST_NAMES: Record<TestId, string> = {
  welch: 'Welch’s t test',
  'paired-t': 'Paired t test',
  'mann-whitney': 'Mann-Whitney test',
  wilcoxon: 'Wilcoxon signed-rank test',
  'anova-tukey': 'One-way ANOVA with Tukey’s comparisons',
  'anova-dunnett': 'One-way ANOVA with Dunnett’s comparisons',
  'welch-anova': 'Welch’s ANOVA with Games-Howell comparisons',
  kruskal: 'Kruskal-Wallis test with Dunn’s comparisons',
};

const REFUSALS: Record<Exclude<Answers['outcome'], 'continuous'>, string> = {
  count: 'Your outcome is a count, such as colonies or cells per field. Counts often need a transform or a count model, which this tool does not cover yet. If the counts are large and you have already turned them into one measurement per experiment, choose “a measurement”.',
  proportion: 'Your outcome is a percentage of cells or samples. Percentages near 0 or 100 need special handling, which this tool does not cover yet. If each experiment gives one percentage and they sit between about 20 and 80, choose “a measurement”.',
  category: 'Your outcome is a category, such as responder or non-responder. That needs a chi-square or Fisher’s exact test, which this tool does not cover yet.',
  'time-to-event': 'Your outcome is the time until something happens. That needs survival analysis: use the Kaplan-Meier tab on this page.',
};

export function chooseTest(a: Answers, sizes: number[] = [], sdRatio = 1): Choice {
  const no = (reason: string): Choice => ({ ok: false, reason });
  if (a.outcome !== 'continuous') return no(REFUSALS[a.outcome]);
  if (a.factors === 2) return no('You are changing two things at once, such as drug and time. That needs a two-way ANOVA, which this tool does not cover yet. Running separate one-way tests would miss how the two act together.');
  if (a.unit === 'same-sample') return no('Each value must be one independent experiment. Wells from one dish or readings from one mouse are technical replicates: average them into one value, then answer that each value is one independent experiment.');
  if (a.groups < 2) return no('A comparison needs at least two groups.');
  if (a.matched && a.groups > 2) return no('The same subjects are measured in three or more groups. That is a repeated measures design, which this tool does not cover yet. Ordinary ANOVA would give a wrong answer here.');

  const warnings: string[] = [];
  const least = sizes.length ? Math.min(...sizes) : 0;
  if (least > 0 && least < 3) warnings.push('With fewer than three independent values in a group, treat any result as a first look.');
  const done = (test: TestId, why: string[], notOthers: NotThis[]): Choice => ({ ok: true, test, why, notOthers, warnings });

  if (a.groups === 2 && a.matched) {
    const pairCount = sizes[0] ?? 0;
    if (a.ranksPreferred) {
      if (pairCount > 0 && pairCount < 6) {
        warnings.push(`With ${pairCount} pairs this test cannot give a p-value below ${2 / 2 ** pairCount}, so it cannot reach 0.05.`);
      }
      return done('wilcoxon',
        ['You have two measurements on the same subjects, and you are comparing them by rank rather than by size.'],
        [
          { test: 'Paired t test', reason: 'It assumes the differences are roughly normally distributed. It is the better choice if they are.' },
          { test: 'Mann-Whitney test', reason: 'It treats the two groups as different subjects and throws away the pairing.' },
        ]);
    }
    return done('paired-t',
      ['You measured the same subjects twice, so what matters is how much each one changed.'],
      [
        { test: 'Welch’s t test', reason: 'It treats the two columns as different subjects. Differences between subjects would hide the change.' },
        { test: 'Wilcoxon signed-rank test', reason: 'It uses only ranks, so it detects less when the differences are roughly normal.' },
      ]);
  }

  if (a.groups === 2) {
    if (a.ranksPreferred) {
      if (sizes.length === 2) {
        const [n, m] = sizes;
        let combos = 1;
        for (let i = 1; i <= n; i++) combos = (combos * (m + i)) / i;
        const smallest = 2 / combos;
        if (n > 0 && m > 0 && smallest > 0.05) {
          warnings.push(`With ${n} and ${m} values this test cannot give a p-value below ${Number(smallest.toFixed(3))}, so it cannot reach 0.05.`);
        }
      }
      return done('mann-whitney',
        ['You have two separate groups and are comparing them by rank, which suits scores and does not assume a normal distribution.'],
        [
          { test: 'Welch’s t test', reason: 'It compares averages and assumes roughly normal values. It is the better choice for ordinary measurements.' },
          { test: 'Wilcoxon signed-rank test', reason: 'It is for the same subjects measured twice.' },
        ]);
    }
    return done('welch',
      ['You have two separate groups and one measurement each.', 'Welch’s version does not assume both groups spread equally, and loses very little when they do.'],
      [
        { test: 'Student’s t test', reason: 'It assumes equal spread. If that is wrong, its p-value is wrong too.' },
        { test: 'Paired t test', reason: 'It is only for the same subjects measured twice.' },
        { test: 'Mann-Whitney test', reason: 'It detects less when values are roughly normal, especially with few of them.' },
      ]);
  }

  const notSeveralT = { test: 'Several t tests', reason: 'Every extra test adds another chance of a false positive. With three groups that chance is already well above 5%.' };
  if (a.ranksPreferred) {
    return done('kruskal',
      ['You have three or more separate groups and are comparing them by rank.'],
      [notSeveralT, { test: 'One-way ANOVA', reason: 'It assumes roughly normal values. It is the better choice for ordinary measurements.' }]);
  }
  if (sdRatio > 2) {
    return done('welch-anova',
      ['You have three or more separate groups, and their spread differs a lot.', 'Welch’s ANOVA and Games-Howell do not assume equal spread.'],
      [notSeveralT, { test: 'Ordinary one-way ANOVA', reason: 'It assumes the groups spread about equally, and yours do not.' }]);
  }
  if (a.comparison === 'vs-control') {
    return done('anova-dunnett',
      ['You have three or more separate groups and one of them is the control.', 'Dunnett’s method only compares each group with the control, so it detects more than comparing every pair.'],
      [notSeveralT, { test: 'Tukey’s comparisons', reason: 'They compare every pair, including ones you did not ask about, and detect less.' }]);
  }
  return done('anova-tukey',
    ['You have three or more separate groups and want to compare every pair.', 'Tukey’s method keeps the chance of any false positive across all the pairs at 5%.'],
    [notSeveralT, { test: 'Dunnett’s comparisons', reason: 'They only compare each group with a control.' }]);
}

export function runTest(test: TestId, groups: Group[], control = 0): Outcome {
  const two = test === 'welch' || test === 'paired-t' || test === 'mann-whitney' || test === 'wilcoxon';
  if (two && groups.length !== 2) return { ok: false, reason: 'This test compares exactly two groups.' };
  switch (test) {
    case 'welch': return welchT(groups[0], groups[1]);
    case 'paired-t': return pairedT(groups[0], groups[1]);
    case 'mann-whitney': return mannWhitney(groups[0], groups[1]);
    case 'wilcoxon': return wilcoxonSignedRank(groups[0], groups[1]);
    case 'anova-tukey': return anova(groups, 'tukey');
    case 'anova-dunnett': return anova(groups, 'dunnett', control);
    case 'welch-anova': return welchAnova(groups);
    case 'kruskal': return kruskalWallis(groups);
  }
}
