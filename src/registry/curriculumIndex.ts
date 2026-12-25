import type { ChapterGuide, SubjectId } from '../chapters/types';
import { ACTION_POTENTIAL_GUIDE } from '../chapters/biology/action-potentials/curriculum';
import { ATP_SYNTHASE_GUIDE } from '../chapters/biology/atp-synthase/curriculum';
import { CENTRAL_DOGMA_GUIDE } from '../chapters/biology/central-dogma/curriculum';
import { EPIGENETICS_GUIDE } from '../chapters/biology/epigenetics/curriculum';
import { CRISPR_GUIDE } from '../chapters/biotech/crispr-cas9/curriculum';
import { DNA_SEQUENCING_GUIDE } from '../chapters/biotech/dna-sequencing/curriculum';
import { MRNA_GUIDE } from '../chapters/biotech/mrna-vaccines/curriculum';
import { PCR_GUIDE } from '../chapters/biotech/pcr-amplification/curriculum';
import { CHEM_GUIDE } from '../chapters/chemistry/bonding-orbitals/curriculum';
import { EQUILIBRIUM_GUIDE } from '../chapters/chemistry/chemical-equilibrium/curriculum';
import { ENZYME_GUIDE } from '../chapters/chemistry/enzyme-catalysis/curriculum';
import { ORBITALS_GUIDE } from '../chapters/chemistry/orbitals-chirality/curriculum';
import { CALCULUS_GUIDE } from '../chapters/maths/calculus-gradient/curriculum';
import { EIGENVALUES_GUIDE } from '../chapters/maths/eigenvalues/curriculum';
import { FOURIER_GUIDE } from '../chapters/maths/fourier-transforms/curriculum';
import { MATHS_GUIDE } from '../chapters/maths/vectors-transforms/curriculum';
import { SAMPLING_PVALUES_GUIDE } from '../chapters/biostats/sampling-pvalues/curriculum';
import { LINEAR_MODELS_GUIDE } from '../chapters/biostats/linear-models-design/curriculum';
import { HIGH_DIM_GUIDE } from '../chapters/biostats/high-dim-fdr-pca/curriculum';
import { SURVIVAL_CAUSAL_GUIDE } from '../chapters/biostats/survival-causal-bio/curriculum';
import { ML_LEAKAGE_GUIDE } from '../chapters/bio-ai/ml-leakage-overfitting/curriculum';
import { ML_METRICS_GUIDE } from '../chapters/bio-ai/ml-metrics-calibration/curriculum';
import { BIOINFO_FUNDAMENTALS_GUIDE } from '../chapters/bioinformatics/bioinformatics-fundamentals/curriculum';
import { EM_GUIDE } from '../chapters/physics/em-induction/curriculum';
import { QUANTUM_GUIDE } from '../chapters/physics/quantum-duality/curriculum';
import { THERMO_GUIDE } from '../chapters/physics/thermodynamics-entropy/curriculum';
import { PHYSICS_GUIDE } from '../chapters/physics/waves-optics/curriculum';
import { CHAPTER_CATALOG, SUBJECT_MAP } from './subjects';

export const CHAPTER_GUIDES: Record<string, ChapterGuide> = {
  'central-dogma': CENTRAL_DOGMA_GUIDE,
  'action-potentials': ACTION_POTENTIAL_GUIDE,
  'epigenetics': EPIGENETICS_GUIDE,
  'atp-synthase': ATP_SYNTHASE_GUIDE,
  'pcr-amplification': PCR_GUIDE,
  'crispr-cas9': CRISPR_GUIDE,
  'mrna-vaccines': MRNA_GUIDE,
  'dna-sequencing': DNA_SEQUENCING_GUIDE,
  'bonding-orbitals': CHEM_GUIDE,
  'enzyme-catalysis': ENZYME_GUIDE,
  'orbitals-chirality': ORBITALS_GUIDE,
  'chemical-equilibrium': EQUILIBRIUM_GUIDE,
  'waves-optics': PHYSICS_GUIDE,
  'quantum-duality': QUANTUM_GUIDE,
  'em-induction': EM_GUIDE,
  'thermodynamics-entropy': THERMO_GUIDE,
  'vectors-transforms': MATHS_GUIDE,
  'eigenvalues': EIGENVALUES_GUIDE,
  'fourier-transforms': FOURIER_GUIDE,
  'calculus-gradient': CALCULUS_GUIDE,
  'sampling-pvalues': SAMPLING_PVALUES_GUIDE,
  'linear-models-design': LINEAR_MODELS_GUIDE,
  'high-dim-fdr-pca': HIGH_DIM_GUIDE,
  'survival-causal-bio': SURVIVAL_CAUSAL_GUIDE,
  'ml-leakage-overfitting': ML_LEAKAGE_GUIDE,
  'ml-metrics-calibration': ML_METRICS_GUIDE,
  'bioinformatics-fundamentals': BIOINFO_FUNDAMENTALS_GUIDE,
};

export interface GlobalGlossaryEntry {
  term: string;
  def: string;
  subject: SubjectId;
  subjectName: string;
  subjectColor: string;
  chapterId: string;
  chapterTitle: string;
}

export interface GlobalObjectiveEntry {
  chapterId: string;
  chapterTitle: string;
  subject: SubjectId;
  subjectName: string;
  subjectColor: string;
  episodeIndex: number;
  episodeNumber: number;
  episodeId: string;
  minutes: number;
  objectives: string[];
  terms: string[];
}

export const ALL_GLOSSARY_TERMS: GlobalGlossaryEntry[] = CHAPTER_CATALOG.flatMap((ch) => {
  const guide = CHAPTER_GUIDES[ch.id];
  if (!guide) return [];
  const subj = SUBJECT_MAP[ch.subject];
  return guide.glossary.map((g) => ({
    term: g.term,
    def: g.def,
    subject: ch.subject,
    subjectName: subj.name,
    subjectColor: subj.color,
    chapterId: ch.id,
    chapterTitle: ch.title,
  }));
});

export const ALL_LEARNING_OBJECTIVES: GlobalObjectiveEntry[] = CHAPTER_CATALOG.flatMap((ch) => {
  const guide = CHAPTER_GUIDES[ch.id];
  if (!guide) return [];
  const subj = SUBJECT_MAP[ch.subject];
  return guide.episodes.map((ep, idx) => ({
    chapterId: ch.id,
    chapterTitle: ch.title,
    subject: ch.subject,
    subjectName: subj.name,
    subjectColor: subj.color,
    episodeIndex: idx,
    episodeNumber: idx + 1,
    episodeId: ep.episodeId,
    minutes: ep.minutes,
    objectives: ep.objectives,
    terms: ep.terms,
  }));
});

export const TOTAL_EPISODES_COUNT = CHAPTER_CATALOG.reduce((sum, ch) => sum + ch.episodeCount, 0);
