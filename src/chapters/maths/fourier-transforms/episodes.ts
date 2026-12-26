import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { FourierStage } from './stage';

export interface FourierActors {
  stage: FourierStage;
}

const ep1: ChapterEpisode<FourierActors> = {
  id: 'winding-machine',
  number: 1,
  playlistId: 'core',
  playlistTitle: '01 · Winding & Harmonics',
  title: 'Winding Signals on a Circle',
  subtitle: 'Sweep winding speed until center of mass spikes off zero at the hidden frequency',
  artCode: 'F(ω) = ∫ f(t)e⁻ⁱωᵗdt',
  async run(c) {
    c.stage.setMode('winding');
    let freq = 1.05;
    c.stage.setWindFreq(freq);

    c.shot({ target: c.V3(0, 0.06, 0), dir: c.V3(0.04, 0.12, 0.99), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'wf', text: () => `Winding f = ${freq.toFixed(2)} Hz`, pos: c.V3(0, 0.92, 0), color: '#6366f1' },
      { id: 'com', text: () => (Math.abs(freq - 2.0) < 0.14 ? 'RESONANCE SPIKE!' : 'Center of Mass ≈ 0'), pos: c.V3(0, -0.78, 0), color: '#10b981' },
    ]);

    await c.predict(
      'Prediction: When a hidden 2.0 Hz signal winds around a circle, when does its center-of-mass bead jump far off center?',
      [
        { key: '2', label: 'Only when winding frequency matches the hidden tone (2.0 Hz)', color: '#10b981' },
        { key: '0', label: 'At every frequency equally', color: '#64748b' },
      ],
      '2',
      'Test off-resonance winding speeds first to watch peaks cancel symmetrically, then catch 2.0 Hz!',
      'Compare off-resonance symmetry around zero against the exact resonance spike at 2.0 Hz!',
    );

    await c.experiment({
      sliders: [
        {
          id: 'wind',
          label: 'Winding Frequency (f)',
          min: 0.5,
          max: 3.5,
          step: 0.05,
          value: 1.05,
          unit: ' Hz',
          onChange: (v) => {
            freq = v;
            c.stage.setWindFreq(v);
          },
        },
      ],
      evaluate: ({ wind }) => {
        if (wind < 1.85) {
          return {
            status: 'fail',
            zoneId: 'wind-low',
            headline: 'Off-Resonance (Too Slow)',
            detail: 'Wave crests wrap evenly around all angles so their average cancels near zero.',
          };
        }
        if (wind > 2.15) {
          return {
            status: 'fail',
            zoneId: 'wind-high',
            headline: 'Off-Resonance (Too Fast)',
            detail: 'Overshot the hidden frequency — peaks smear symmetrically around the circle again.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'wind-resonance',
          headline: 'Resonance Spike Caught (2.0 Hz)!',
          detail: 'Every peak lands on the exact same side of the circle, throwing center of mass sharply off zero.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Hidden Frequency',
    });

    await c.transferChallenge({
      scenario: 'Guitar Tuner App Engineering',
      prompt: 'A musician plucks an A4 guitar string (440 Hz) plus slight room hum (60 Hz) at the same time. What does the Fourier winding integral produce?',
      options: [
        {
          key: 'T',
          label: 'Two distinct center-of-mass spikes — one at 60 Hz and one at 440 Hz — while other frequencies average near zero',
          color: '#10b981',
        },
        {
          key: 'S',
          label: 'One single combined spike strictly at 500 Hz (440 + 60)',
          color: '#64748b',
          whyWrong: 'Linearity of the Fourier Transform preserves each constituent frequency separately rather than adding their Hz.',
        },
        {
          key: 'A',
          label: 'One spike at the average 250 Hz',
          color: '#f59e0b',
          whyWrong: 'At 250 Hz neither 60 Hz nor 440 Hz aligns in phase, so center of mass stays near zero.',
        },
        {
          key: 'Z',
          label: 'Zero everywhere because two waves cannot both be transformed',
          color: '#ef4444',
          whyWrong: 'Separating overlapping tones is the exact purpose of the Fourier Transform.',
        },
      ],
      answerKey: 'T',
      explanation: 'Linearity lets the Fourier Transform unmix an entire orchestra chord back into individual notes simultaneously!',
      closingFact: 'Next, reverse the trick to build sharp corners from pure sine waves.',
    });
    c.offerNext('Next: Square Wave Harmonics →');
  },
};

const ep2: ChapterEpisode<FourierActors> = {
  id: 'harmonics',
  number: 2,
  playlistId: 'core',
  playlistTitle: '01 · Winding & Harmonics',
  title: 'Building a Square Wave',
  subtitle: 'Stack odd sine harmonics (1, 3, 5, 7, 9) to sculpt sharp corners',
  artCode: '(4/π) Σ_(odd n) (1/n) sin(nωt)',
  async run(c) {
    c.stage.setMode('harmonics');
    let hCount = 1;
    c.stage.setHarmonics(hCount);

    c.shot({ target: c.V3(0, 0.04, -0.2), dir: c.V3(0.28, 0.24, 0.93), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'sum', text: () => `${hCount} odd harmonic${hCount === 1 ? '' : 's'} stacked`, pos: c.V3(0, 0.72, 0.18), color: '#ef4444' },
    ]);

    await c.caption('Experiment: Watch how 1 pure sine looks round, then stack odd harmonics up to 5 to carve crisp square corners!', 0, 3);

    await c.experiment({
      sliders: [
        {
          id: 'harm',
          label: 'Odd Harmonics Stacked',
          min: 1,
          max: 5,
          step: 1,
          value: 1,
          onChange: (v) => {
            hCount = v;
            c.stage.setHarmonics(v);
          },
        },
      ],
      evaluate: ({ harm }) => {
        if (harm <= 2) {
          return {
            status: 'fail',
            zoneId: 'harm-round',
            headline: 'Still Smooth / Rounded',
            detail: 'Without higher-frequency odd harmonics (5f, 7f, 9f), corners cannot bend sharply.',
          };
        }
        if (harm < 5) {
          return {
            status: 'fail',
            zoneId: 'harm-partial',
            headline: 'Flattening Top — Add More Harmonics',
            detail: 'Notice the plateau taking shape! Stack all 5 odd harmonics to sharpen the edge.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'harm-square',
          headline: 'Crisp Square Pulse Synthesized',
          detail: 'High odd harmonics carve sharp edges while smaller 1/n weights flatten the top.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Square Wave',
    });

    await c.transferChallenge({
      scenario: 'High-Speed Digital Circuit Design',
      prompt: 'A 100 MHz computer clock outputs a sharp square wave. Why does the motherboard circuit trace still need bandwidth up to 500–900 MHz to avoid rounded, unreadable pulses?',
      options: [
        {
          key: 'H',
          label: 'Sharp square corners depend on high odd harmonics (5×, 7×, 9× the clock rate); cutting them rounds the pulse back into a sine wave',
          color: '#ef4444',
        },
        {
          key: 'F',
          label: 'Electrons speed up 9× inside square wires',
          color: '#64748b',
          whyWrong: 'Signal bandwidth is governed by the harmonic spectrum of sharp transitions, not faster electrons.',
        },
        {
          key: 'O',
          label: 'Only 100 MHz is present in a 100 MHz square wave',
          color: '#f59e0b',
          whyWrong: 'Only a pure sine wave contains a single frequency; square edges require odd multiples.',
        },
        {
          key: 'Z',
          label: 'Harmonics only apply to audio, not electrical voltages',
          color: '#6366f1',
          whyWrong: 'Fourier series applies identically to every time-varying voltage signal.',
        },
      ],
      answerKey: 'H',
      explanation: 'Hardware engineers size PCB traces for at least the 5th–7th harmonic so digital 0→1 edges stay crisp!',
      closingFact: 'Musical timbre works the same way: a violin and flute playing the same note differ by their harmonic recipe.',
    });
    c.offerNext('Next: Frequency Spectrum →');
  },
};

const ep3: ChapterEpisode<FourierActors> = {
  id: 'spectrum',
  number: 3,
  playlistId: 'apps',
  playlistTitle: '02 · Spectrum & Filtering',
  title: 'Reading the Frequency Spectrum',
  subtitle: 'Switch from messy time ripples to separated amplitude peaks',
  artCode: '|F(ω)| Spectrum',
  async run(c) {
    c.stage.setMode('filter');
    c.stage.setCutoff(1.0);

    c.shot({ target: c.V3(0, -0.05, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'sig', text: 'Clean Signal Peaks', pos: c.V3(-0.75, 0.65, 0), color: '#14b8a6' },
      { id: 'noi', text: 'High-Freq Hiss', pos: c.V3(0.65, 0.35, 0), color: '#ef4444' },
    ]);

    await c.caption('In the frequency domain, the real voice or melody (teal) sits neatly separated from high-frequency hiss (red).', 0, 3);
    await c.wait(2.2);

    await c.experiment({
      title: 'Isolate Signal Peaks in the Spectrum',
      instruction: 'Slide the low-pass cutoff too low (clipping real melody peaks) or too wide (admitting hiss), then isolate the signal band cleanly.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Clean Spectrum',
      sliders: [
        {
          id: 'cutoff',
          label: 'Frequency Cutoff Fraction',
          min: 10,
          max: 100,
          step: 5,
          value: 95,
          unit: '%',
          onChange: (v) => c.stage.setCutoff(v / 100),
        },
      ],
      evaluate: ({ cutoff }) => {
        if (cutoff < 30) {
          return {
            status: 'fail',
            zoneId: 'signal-clipped',
            headline: 'Cutoff Too Low — Signal Peaks Lost',
            detail: 'Muffling the spectrum below 30% removes dominant teal signal frequencies along with the noise.',
          };
        }
        if (cutoff > 60) {
          return {
            status: 'fail',
            zoneId: 'noise-admitted',
            headline: 'Cutoff Too High — Hiss Leaks Through',
            detail: 'Keeping high-frequency bins above 60% admits unwanted broadband noise that obscures the melody.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'spectrum-clean',
          headline: `Clean Bandpass (${cutoff}%) — Peaks Isolated!`,
          detail: 'All dominant teal signal peaks remain intact while high-frequency red hiss is cleanly suppressed.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Shazam Song Fingerprinting',
      prompt: 'How does Shazam recognize a song in a loud, noisy café from a 4-second phone recording?',
      options: [
        {
          key: 'P',
          label: 'It converts audio to a frequency spectrum and matches the unique constellation of strongest peak frequencies, ignoring weak background clutter',
          color: '#14b8a6',
        },
        {
          key: 'W',
          label: 'It compares raw millisecond-by-millisecond air pressure waveforms identically',
          color: '#64748b',
          whyWrong: 'Café chatter and tiny timing offsets completely scramble raw time-domain waveforms.',
        },
        {
          key: 'T',
          label: 'It only measures total average volume in decibels',
          color: '#f59e0b',
          whyWrong: 'Loudness alone cannot distinguish two songs playing at the same volume.',
        },
        {
          key: 'R',
          label: 'It removes all teal low frequencies and matches only café hiss',
          color: '#ef4444',
          whyWrong: 'Song fingerprints lock onto the dominant melodic/harmonic energy peaks.',
        },
      ],
      answerKey: 'P',
      explanation: 'Sparse spectral peak pairs survive background chatter and phone microphone distortion cleanly!',
      closingFact: 'Next: slice off the red noise bars with a low-pass cutoff wall.',
    });
    c.offerNext('Next: Low-Pass Noise Filter →');
  },
};

const ep4: ChapterEpisode<FourierActors> = {
  id: 'filtering',
  number: 4,
  playlistId: 'apps',
  playlistTitle: '02 · Spectrum & Filtering',
  title: 'Low-Pass Filtering & MP3',
  subtitle: 'Find the cutoff that strips red hiss without muffling teal signal',
  artCode: 'Clean Audio + 10× Smaller',
  async run(c) {
    c.stage.setMode('filter');
    let cut = 1.0;
    c.stage.setCutoff(cut);

    c.shot({ target: c.V3(0, -0.05, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'cut', text: () => `Cutoff: ${Math.round(cut * 100)}%`, pos: c.V3(0, 0.72, 0), color: '#f59e0b' },
    ]);

    await c.caption('Experiment: Test cutting too little (hiss remains) AND cutting too aggressively (muffling the teal signal!) before locking the clean window.', 0, 3);

    await c.experiment({
      sliders: [
        {
          id: 'cut',
          label: 'Low-Pass Cutoff',
          min: 15,
          max: 100,
          step: 2,
          value: 100,
          unit: '%',
          onChange: (v) => {
            cut = v / 100;
            c.stage.setCutoff(cut);
          },
        },
      ],
      evaluate: ({ cut: cVal }) => {
        if (cVal > 63) {
          return {
            status: 'fail',
            zoneId: 'filt-noisy',
            headline: 'High-Frequency Hiss Leaking (>63%)',
            detail: 'Red static bars still pass into the output audio.',
          };
        }
        if (cVal < 55) {
          return {
            status: 'fail',
            zoneId: 'filt-muffled',
            headline: 'Over-Filtered / Muffled (<55%)',
            detail: 'Cutoff sliced away essential teal signal bars! Slide back right between 55% and 63%.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'filt-clean',
          headline: 'Clean Signal Isolated (55–63%)',
          detail: 'All high-frequency red hiss is silenced while the entire teal signal spectrum stays intact.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Clean Cutoff',
    });

    await c.transferChallenge({
      scenario: 'JPEG & MP3 Compression Tradeoff',
      prompt: 'When you crank JPEG photo compression too aggressively, fine hair textures turn blurry while smooth sky gradients look normal. Why?',
      options: [
        {
          key: 'H',
          label: 'Sharp edges and fine textures live in high spatial frequencies, which aggressive frequency-domain compression zeros out first',
          color: '#f59e0b',
        },
        {
          key: 'B',
          label: 'JPEG deletes blue pixels before red pixels',
          color: '#64748b',
          whyWrong: 'Blurring is a spatial frequency cutoff effect (2D DCT/Fourier), not deleting blue.',
        },
        {
          key: 'R',
          label: 'Low frequencies carry fine sharp edges while high frequencies carry flat skies',
          color: '#ef4444',
          whyWrong: 'It is the exact opposite: flat regions are low-frequency, while sharp details are high-frequency.',
        },
        {
          key: 'M',
          label: 'Compression randomly scrambles every pixel on screen',
          color: '#6366f1',
          whyWrong: 'Lossy codecs systematically discard weak or high-frequency transform coefficients.',
        },
      ],
      answerKey: 'H',
      explanation: 'Both MP3 audio and JPEG images transform signals into frequency space, preserving dominant low/mid peaks while pruning minor high frequencies!',
      closingFact: 'You completed Maths Tier 3: Fourier Transforms & Signal Waves.',
    });

    c.sandboxSliders(
      [
        { id: 'sb-cut', label: 'Low-Pass Cutoff', min: 15, max: 100, step: 2, value: Math.round(cut * 100), unit: '%', onChange: (v) => c.stage.setCutoff(v / 100) },
      ],
      'Free Explore — Slice noise bars in frequency space',
    );
    c.offerNext('Restart Fourier Chapter ↺');
  },
};

export const FOURIER_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'core', code: 'Playlist 01', title: 'Winding & Harmonics', color: '#6366f1', episodeIds: ['winding-machine', 'harmonics'] },
  { id: 'apps', code: 'Playlist 02', title: 'Spectrum & Filtering', color: '#14b8a6', episodeIds: ['spectrum', 'filtering'] },
];

export const FOURIER_EPISODES: Array<ChapterEpisode<FourierActors>> = [ep1, ep2, ep3, ep4];
