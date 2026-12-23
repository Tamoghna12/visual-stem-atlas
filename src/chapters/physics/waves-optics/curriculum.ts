import type { ChapterGuide } from '../../types';

export const PHYSICS_GUIDE: ChapterGuide = {
  audience: 'High school (grades 9–12), AP Physics 1, GCSE/IGCSE and intro mechanics',
  totalMinutes: 26,
  prerequisites: 'Basic trigonometry (sine curves) is helpful but not required.',
  standards: 'NGSS HS-PS4-1, HS-PS4-3 · AP Physics 1 Mechanical Waves & Optics',
  requirements: 'A modern browser. No install required.',
  episodes: [
    {
      episodeId: 'wave-types',
      minutes: 6,
      objectives: [
        'Distinguish transverse waves (perpendicular motion) from longitudinal waves (parallel compression).',
        'Explain why waves transfer energy without transporting the medium across the room.',
      ],
      terms: ['transverse wave', 'longitudinal wave', 'medium'],
    },
    {
      episodeId: 'wave-params',
      minutes: 7,
      objectives: [
        'Relate amplitude to wave energy and frequency to oscillation rate.',
        'Apply v = f · λ to connect speed, frequency, and wavelength.',
      ],
      terms: ['amplitude', 'frequency', 'wavelength'],
    },
    {
      episodeId: 'superposition',
      minutes: 7,
      objectives: [
        'Predict constructive interference (in phase) vs. destructive interference (π out of phase).',
        'Explain noise-canceling headphones using destructive superposition.',
      ],
      terms: ['superposition', 'constructive', 'destructive', 'phase'],
    },
    {
      episodeId: 'refraction',
      minutes: 6,
      objectives: [
        'Explain why light bends toward the normal when entering a higher-index medium.',
        'Apply Snell’s Law qualitatively as n₂ increases.',
      ],
      terms: ['refraction', 'refractive index', 'Snell’s Law', 'normal'],
    },
  ],
  glossary: [
    { term: 'Amplitude', def: 'Maximum displacement of a wave particle from its resting equilibrium position.' },
    { term: 'Constructive interference', def: 'Two waves in phase adding together to form a larger wave.' },
    { term: 'Destructive interference', def: 'Two waves out of phase canceling each other out.' },
    { term: 'Frequency (f)', def: 'Number of complete wave cycles passing a point per second (Hertz).' },
    { term: 'Longitudinal wave', def: 'A wave whose particles oscillate parallel to the direction of travel (like sound).' },
    { term: 'Refraction', def: 'Bending of a wave when its speed changes across a boundary between two media.' },
    { term: 'Transverse wave', def: 'A wave whose particles oscillate perpendicular to the direction of travel (like light).' },
  ],
  classroomUse: [
    { when: 'In class', what: 'Follow the amber particle in Episode 1 to dispel the misconception that particles travel with the wave.' },
    { when: 'Lab prep', what: 'Use Episode 3’s phase slider to demonstrate constructive vs. destructive interference live.' },
  ],
  misconceptions: [
    { myth: 'A wave carries matter from source to receiver.', fact: 'Particles oscillate locally around equilibrium; energy travels, not the medium.' },
    { myth: 'Higher frequency means higher wave speed.', fact: 'In a given medium, wave speed is fixed — higher frequency means shorter wavelength (λ = v/f).' },
  ],
  simplifications: [
    'Dispersion (different colors bending by slightly different angles) is omitted in Episode 4.',
    'Reflected partial rays at the glass boundary are hidden to keep focus on the refracted ray.',
  ],
};
