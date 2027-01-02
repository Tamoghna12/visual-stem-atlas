import type { Answers } from './choose';

export interface Example {
  id: string;
  title: string;
  yLabel: string;
  answers: Answers;
  names: string[];
  rows: string[][];
}

const base: Answers = {
  outcome: 'continuous', groups: 2, matched: false, factors: 1,
  unit: 'independent', comparison: 'all-pairs', ranksPreferred: false,
};

/** All three are made-up numbers for practice. */
export const EXAMPLES: Example[] = [
  {
    id: 'tumour',
    title: 'Tumour volume: control, low dose, high dose',
    yLabel: 'Tumour volume (mm³)',
    answers: { ...base, groups: 3, comparison: 'vs-control' },
    names: ['Control', 'Low dose', 'High dose'],
    rows: [['812', '640', '402'], ['905', '715', '455'], ['768', '598', '371'], ['850', '702', '488'], ['934', '660', '420'], ['796', '731', '395']],
  },
  {
    id: 'viability',
    title: 'Viability of three cell lines, before and after treatment',
    yLabel: 'Viability (% of starting signal)',
    answers: { ...base, matched: true },
    names: ['Untreated', 'Treated'],
    rows: [['92', '61'], ['78', '50'], ['85', '57'], ['88', '55'], ['74', '49']],
  },
  {
    id: 'score',
    title: 'Inflammation score (0 to 10) in two groups of mice',
    yLabel: 'Inflammation score',
    answers: { ...base, ranksPreferred: true },
    names: ['Vehicle', 'Drug'],
    rows: [['7', '3'], ['8', '4'], ['6', '2'], ['9', '5'], ['7', '3'], ['8', '6']],
  },
];
