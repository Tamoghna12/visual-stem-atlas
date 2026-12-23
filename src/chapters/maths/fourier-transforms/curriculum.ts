import type { ChapterGuide } from '../../types';

export const FOURIER_GUIDE: ChapterGuide = {
  audience: 'AP Calculus, engineering mathematics, signal processing, physics, and ML learners',
  totalMinutes: 32,
  prerequisites: 'Sine waves, superposition, and complex/vector coordinates.',
  standards: 'Precalculus / Engineering Math · Signal Processing & Physics Foundations',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'winding-machine',
      minutes: 8,
      objectives: [
        'Explain how wrapping a signal f(t) around the complex circle at frequency ω tests for resonance.',
        'Recognize why the winding curve’s center of mass spikes sharply when ω matches a true hidden frequency.',
      ],
      terms: ['Fourier Transform', 'winding frequency', 'center of mass'],
    },
    {
      episodeId: 'harmonics',
      minutes: 8,
      objectives: [
        'Construct a square wave by adding odd sine harmonics (1f, 3f, 5f, 7f…).',
        'Observe Gibbs-like corner sharpening as higher-frequency terms are added.',
      ],
      terms: ['Fourier series', 'harmonics', 'square wave'],
    },
    {
      episodeId: 'spectrum',
      minutes: 8,
      objectives: [
        'Translate between the time domain f(t) and frequency spectrum |F(ω)|.',
        'Identify pure tone peaks and broadband high-frequency noise on a spectrum chart.',
      ],
      terms: ['time domain', 'frequency domain', 'magnitude spectrum'],
    },
    {
      episodeId: 'filtering',
      minutes: 8,
      objectives: [
        'Apply a low-pass cutoff filter in frequency space to remove high-frequency hiss.',
        'Connect Fourier compression to MP3 audio, JPEG images, MRI scans, and Wi-Fi.',
      ],
      terms: ['low-pass filter', 'denoising', 'compression'],
    },
  ],
  glossary: [
    { term: 'Fourier Transform', def: 'Mathematical prism F(ω) = ∫ f(t)e⁻ⁱωᵗ dt decomposing any signal into pure sine frequencies.' },
    { term: 'Center of Mass', def: 'Average coordinate of the wrapped signal loop; spikes away from zero at constituent frequencies.' },
    { term: 'Fourier Series', def: 'Representing periodic shapes (like square or sawtooth waves) as weighted sums of sine harmonics.' },
    { term: 'Spectrum', def: 'Plot of amplitude |F(ω)| versus frequency showing how much of each pure tone lives inside a signal.' },
    { term: 'Low-Pass Filter', def: 'Zeroing out frequencies above a cutoff threshold to smooth noise while preserving low-frequency structure.' },
  ],
  classroomUse: [
    { when: 'Intuition magic', what: 'Let students sweep Winding Frequency f in Episode 1 before writing a single integral sign.' },
    { when: 'CS & Audio bridge', what: 'Use Episode 4 to explain how MP3s drop imperceptible frequencies and shrink audio 10×.' },
  ],
  misconceptions: [
    { myth: 'Sharp corners cannot be built out of smooth sine curves.', fact: 'Summing higher and higher odd sine harmonics converges directly to sharp square edges.' },
    { myth: 'The Fourier Transform discards information.', fact: 'It is completely invertible — given both magnitude and phase, you reconstruct f(t) exactly.' },
  ],
  simplifications: [
    'Signals are evaluated over a finite 2-second sampling window with discrete points.',
    'The test chord uses a clean 2 Hz fundamental tone for instant visual resonance.',
  ],
};
