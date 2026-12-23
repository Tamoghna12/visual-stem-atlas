export type DnaBase = 'A' | 'T' | 'C' | 'G';
export type RnaBase = 'A' | 'U' | 'C' | 'G';
export type BaseLetter = DnaBase | RnaBase;

export const BASE_COLORS: Record<BaseLetter, string> = {
  A: '#f59e0b',
  T: '#ef4444',
  U: '#f97316',
  C: '#14b8a6',
  G: '#6366f1',
};

export interface CodonInfo {
  name: string;
  short: string;
  color: string;
  isStop?: boolean;
  isStart?: boolean;
}

export const CODON_TABLE: Record<string, CodonInfo> = {
  AUG: { name: 'Methionine (START)', short: 'Met', color: '#f59e0b', isStart: true },
  GAU: { name: 'Aspartate', short: 'Asp', color: '#06b6d4' },
  GAC: { name: 'Aspartate', short: 'Asp', color: '#06b6d4' },
  GAA: { name: 'Glutamate', short: 'Glu', color: '#6366f1' },
  GAG: { name: 'Glutamate', short: 'Glu', color: '#6366f1' },
  GUA: { name: 'Valine', short: 'Val', color: '#f43f5e' },
  GUG: { name: 'Valine', short: 'Val', color: '#f43f5e' },
  UGU: { name: 'Cysteine', short: 'Cys', color: '#10b981' },
  UGC: { name: 'Cysteine', short: 'Cys', color: '#10b981' },
  CCA: { name: 'Proline', short: 'Pro', color: '#ec4899' },
  CCU: { name: 'Proline', short: 'Pro', color: '#ec4899' },
  UAA: { name: 'STOP', short: 'STOP', color: '#dc2626', isStop: true },
  UAG: { name: 'STOP', short: 'STOP', color: '#dc2626', isStop: true },
  UGA: { name: 'STOP', short: 'STOP', color: '#dc2626', isStop: true },
};

export function decodeCodon(codon: string): CodonInfo {
  return (
    CODON_TABLE[codon] ?? {
      name: 'Amino acid',
      short: 'AA',
      color: '#94a3b8',
    }
  );
}
