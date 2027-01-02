/**
 * Further reading per chapter: an accessible text and, where there is one, the original paper.
 * Each link and title was looked up at openstax.org, crossref.org or the publisher when added.
 */
export interface Source {
  label: string;
  url: string;
}

export const CHAPTER_SOURCES: Readonly<Record<string, readonly Source[]>> = {
  'central-dogma': [
    { label: '15.1 The Genetic Code, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/15-1-the-genetic-code' },
    { label: 'Crick (1970). Central Dogma of Molecular Biology. Nature.', url: 'https://doi.org/10.1038/227561a0' },
  ],
  'action-potentials': [
    { label: '35.2 How Neurons Communicate, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/35-2-how-neurons-communicate' },
    { label: 'Hodgkin et al. (1952). A quantitative description of membrane current and its application to conduction and excitation in nerve. The Journal of Physiology.', url: 'https://doi.org/10.1113/jphysiol.1952.sp004764' },
  ],
  'epigenetics': [
    { label: '16.3 Eukaryotic Epigenetic Gene Regulation, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/16-3-eukaryotic-epigenetic-gene-regulation' },
    { label: 'Elowitz et al. (2000). A synthetic oscillatory network of transcriptional regulators. Nature.', url: 'https://doi.org/10.1038/35002125' },
  ],
  'atp-synthase': [
    { label: '7.4 Oxidative Phosphorylation, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/7-4-oxidative-phosphorylation' },
    { label: 'Mitchell (1961). Coupling of Phosphorylation to Electron and Hydrogen Transfer by a Chemi-Osmotic type of Mechanism. Nature.', url: 'https://doi.org/10.1038/191144a0' },
  ],
  'pcr-amplification': [
    { label: '17.1 Biotechnology, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/17-1-biotechnology' },
    { label: 'Saiki et al. (1988). Primer-directed enzymatic amplification of DNA with a thermostable DNA polymerase. Science.', url: 'https://doi.org/10.1126/science.239.4839.487' },
  ],
  'crispr-cas9': [
    { label: 'Jinek et al. (2012). A Programmable Dual-RNA–Guided DNA Endonuclease in Adaptive Bacterial Immunity. Science.', url: 'https://doi.org/10.1126/science.1225829' },
  ],
  'mrna-vaccines': [
    { label: '42.2 Adaptive Immune Response, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/42-2-adaptive-immune-response' },
    { label: 'Karikó et al. (2005). Suppression of RNA Recognition by Toll-like Receptors: The Impact of Nucleoside Modification and the Evolutionary Origin of RNA. Immunity.', url: 'https://doi.org/10.1016/j.immuni.2005.06.008' },
  ],
  'dna-sequencing': [
    { label: '17.3 Whole-Genome Sequencing, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/17-3-whole-genome-sequencing' },
    { label: 'Sanger et al. (1977). DNA sequencing with chain-terminating inhibitors. Proceedings of the National Academy of Sciences.', url: 'https://doi.org/10.1073/pnas.74.12.5463' },
  ],
  'bonding-orbitals': [
    { label: '7.6 Molecular Structure and Polarity, OpenStax Chemistry 2e', url: 'https://openstax.org/books/chemistry-2e/pages/7-6-molecular-structure-and-polarity' },
    { label: 'Lewis (1916). The atom and the molecule. Journal of the American Chemical Society.', url: 'https://doi.org/10.1021/ja02261a002' },
  ],
  'enzyme-catalysis': [
    { label: '6.5 Enzymes, OpenStax Biology 2e', url: 'https://openstax.org/books/biology-2e/pages/6-5-enzymes' },
    { label: 'Johnson et al. (2011). The Original Michaelis Constant: Translation of the 1913 Michaelis–Menten Paper. Biochemistry.', url: 'https://doi.org/10.1021/bi201284u' },
  ],
  'orbitals-chirality': [
    { label: '8.2 Hybrid Atomic Orbitals, OpenStax Chemistry 2e', url: 'https://openstax.org/books/chemistry-2e/pages/8-2-hybrid-atomic-orbitals' },
    { label: 'Cahn et al. (1966). Specification of Molecular Chirality. Angewandte Chemie International Edition in English.', url: 'https://doi.org/10.1002/anie.196603851' },
  ],
  'chemical-equilibrium': [
    { label: '13.3 Shifting Equilibria: Le Châtelier’s Principle, OpenStax Chemistry 2e', url: 'https://openstax.org/books/chemistry-2e/pages/13-3-shifting-equilibria-le-chateliers-principle' },
  ],
  'waves-optics': [
    { label: '1.3 Refraction, OpenStax University Physics Volume 3', url: 'https://openstax.org/books/university-physics-volume-3/pages/1-3-refraction' },
  ],
  'quantum-duality': [
    { label: '6.6 Wave-Particle Duality, OpenStax University Physics Volume 3', url: 'https://openstax.org/books/university-physics-volume-3/pages/6-6-wave-particle-duality' },
    { label: 'Tonomura et al. (1989). Demonstration of single-electron buildup of an interference pattern. American Journal of Physics.', url: 'https://doi.org/10.1119/1.16104' },
  ],
  'em-induction': [
    { label: '13.1 Faraday’s Law, OpenStax University Physics Volume 2', url: 'https://openstax.org/books/university-physics-volume-2/pages/13-1-faradays-law' },
    { label: 'Maxwell (1865). A dynamical theory of the electromagnetic field. Philosophical Transactions of the Royal Society of London.', url: 'https://doi.org/10.1098/rstl.1865.0008' },
  ],
  'thermodynamics-entropy': [
    { label: '4.5 The Carnot Cycle, OpenStax University Physics Volume 2', url: 'https://openstax.org/books/university-physics-volume-2/pages/4-5-the-carnot-cycle' },
  ],
  'vectors-transforms': [
    { label: 'MIT OpenCourseWare: Linear Algebra', url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/' },
  ],
  'eigenvalues': [
    { label: 'MIT OpenCourseWare: Linear Algebra', url: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/' },
  ],
  'fourier-transforms': [
    { label: 'MIT OpenCourseWare: Signals and Systems', url: 'https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/' },
    { label: 'Cooley et al. (1965). An algorithm for the machine calculation of complex Fourier series. Mathematics of Computation.', url: 'https://doi.org/10.1090/S0025-5718-1965-0178586-1' },
  ],
  'calculus-gradient': [
    { label: '5.3 The Fundamental Theorem of Calculus, OpenStax Calculus Volume 1', url: 'https://openstax.org/books/calculus-volume-1/pages/5-3-the-fundamental-theorem-of-calculus' },
    { label: 'Robbins et al. (1951). A Stochastic Approximation Method. The Annals of Mathematical Statistics.', url: 'https://doi.org/10.1214/aoms/1177729586' },
  ],
  'sampling-pvalues': [
    { label: '7.1 The Central Limit Theorem for Sample Means (Averages), OpenStax Introductory Statistics 2e', url: 'https://openstax.org/books/introductory-statistics-2e/pages/7-1-the-central-limit-theorem-for-sample-means-averages' },
    { label: 'Button et al. (2013). Power failure: why small sample size undermines the reliability of neuroscience. Nature Reviews Neuroscience.', url: 'https://doi.org/10.1038/nrn3475' },
  ],
  'linear-models-design': [
    { label: '13.2 The F Distribution and the F-Ratio, OpenStax Introductory Statistics 2e', url: 'https://openstax.org/books/introductory-statistics-2e/pages/13-2-the-f-distribution-and-the-f-ratio' },
    { label: 'Hurlbert (1984). Pseudoreplication and the Design of Ecological Field Experiments. Ecological Monographs.', url: 'https://doi.org/10.2307/1942661' },
  ],
  'high-dim-fdr-pca': [
    { label: '9.2 Outcomes and the Type I and Type II Errors, OpenStax Introductory Statistics 2e', url: 'https://openstax.org/books/introductory-statistics-2e/pages/9-2-outcomes-and-the-type-i-and-type-ii-errors' },
    { label: 'Benjamini et al. (1995). Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing. Journal of the Royal Statistical Society Series B: Statistical Methodology.', url: 'https://doi.org/10.1111/j.2517-6161.1995.tb02031.x' },
  ],
  'survival-causal-bio': [
    { label: 'Kaplan et al. (1958). Nonparametric Estimation from Incomplete Observations. Journal of the American Statistical Association.', url: 'https://doi.org/10.1080/01621459.1958.10501452' },
    { label: 'Efron (1979). Bootstrap Methods: Another Look at the Jackknife. The Annals of Statistics.', url: 'https://doi.org/10.1214/aos/1176344552' },
  ],
  'ml-leakage-overfitting': [
    { label: 'scikit-learn guide: Common pitfalls and recommended practices', url: 'https://scikit-learn.org/stable/common_pitfalls.html' },
    { label: 'Whalen et al. (2021). Navigating the pitfalls of applying machine learning in genomics. Nature Reviews Genetics.', url: 'https://doi.org/10.1038/s41576-021-00434-9' },
  ],
  'ml-metrics-calibration': [
    { label: 'scikit-learn guide: Probability calibration', url: 'https://scikit-learn.org/stable/modules/calibration.html' },
    { label: 'Saito et al. (2015). The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets. PLOS ONE.', url: 'https://doi.org/10.1371/journal.pone.0118432' },
  ],
  'bioinformatics-fundamentals': [
    { label: 'Sequence Alignment/Map format specification (SAM/BAM)', url: 'https://samtools.github.io/hts-specs/SAMv1.pdf' },
    { label: 'Li et al. (2009). The Sequence Alignment/Map format and SAMtools. Bioinformatics.', url: 'https://doi.org/10.1093/bioinformatics/btp352' },
  ],
};
