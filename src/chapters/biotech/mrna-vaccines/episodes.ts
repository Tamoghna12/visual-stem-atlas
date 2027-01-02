import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { MrnaStage } from './stage';

export interface MrnaActors {
  stage: MrnaStage;
}

const ep1: ChapterEpisode<MrnaActors> = {
  id: 'mrna-armor',
  number: 1,
  playlistId: 'design',
  playlistTitle: '01 · Design & Delivery',
  title: 'Stabilizing the Message',
  subtitle: 'Add 5′ cap, m¹Ψ modification, and poly-A tail to shield mRNA',
  artCode: '5′-Cap · m¹Ψ · AAAA',
  async run(c) {
    c.stage.setImmunity(0);
    c.stage.setPH(7.4);
    c.stage.setShellOpen(0.95);
    c.stage.setShield(0.1);

    c.shot({ target: c.V3(0, 0.1, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'cap', text: '5′ Cap', pos: c.V3(-0.46, 0.42, 0), color: '#f59e0b' },
      { id: 'tail', text: 'Poly-A Tail', pos: c.V3(0.64, 0.42, 0), color: '#6366f1' },
    ]);

    await c.caption('Raw lab-synthesized mRNA triggers violent innate immune alarms (TLR7/8) and gets shredded within minutes.', 0, 4);
    await c.wait(2.2);

    await c.caption('Three chemical upgrades turn fragile RNA into a usable medicine: a 5′ cap, N1-methylpseudouridine (m¹Ψ), and a poly-A tail.', 1, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Engineer Stealth mRNA Stabilization',
      instruction: 'Naked, unmodified RNA does not last long. Can you get it to survive without setting off the alarm?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Stealth mRNA',
      sliders: [
        {
          id: 'shield',
          label: 'mRNA Stabilization (m¹Ψ)',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setShield(v / 100),
        },
      ],
      evaluate: ({ shield }) => {
        if (shield < 40) {
          return {
            status: 'fail',
            zoneId: 'unmodified',
            headline: 'Unmodified Uridine — Innate Immune Alarm Triggered!',
            detail: 'Cells mistake raw uridine-rich synthetic RNA for an invading virus, shutting down ribosomes and digesting the strand before antigen can be made.',
          };
        }
        if (shield < 85) {
          return {
            status: 'fail',
            zoneId: 'partial-armor',
            headline: 'Partial Armor — Exposed Ends Still Vulnerable',
            detail: 'Without full 5′ capping and poly-A tailing, cellular exonucleases rapidly chew the transcript from both ends.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'stealth-ready',
          headline: 'Stealth mRNA Armed (5′ Cap + m¹Ψ + Poly-A)!',
          detail: 'Innate sensors stay calm while ribosomes bind the 5′ cap and translate abundant, clean antigen protein.',
        };
      },
    });

    await c.caption('Katalin Karikó & Drew Weissman won the 2023 Nobel Prize for discovering how modified nucleosides silence that immune alarm!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'An early 1990s research team injects pure, unmodified synthetic mRNA encoding a viral antigen into mice. Instead of high antigen output, the cells trigger heavy inflammation and produce almost zero protein.',
      prompt: 'Why did replacing standard uridine (U) with N1-methylpseudouridine (m¹Ψ) unlock modern mRNA vaccines?',
      options: [
        {
          key: 'STEALTH',
          label: 'm¹Ψ avoids the cell’s innate immune alarms, so translation carries on instead of shutting down',
          color: '#14b8a6',
        },
        {
          key: 'INTEGRATE',
          label: 'm¹Ψ pairs far more strongly than U, so ribosomes translate each message many times faster',
          color: '#64748b',
          whyWrong: 'The main gain is avoiding innate immune sensing.',
        },
        {
          key: 'LIPID-REPLACE',
          label: 'm¹Ψ neutralises the RNA’s negative charge, so it can cross cell membranes more easily',
          color: '#0ea5e9',
          whyWrong: 'The charge is on the phosphates. Delivery still needs lipid nanoparticles.',
        },
        {
          key: 'NO-RIBOSOME',
          label: 'm¹Ψ lets the cell copy the mRNA back into DNA, giving a longer-lasting source of antigen',
          color: '#f59e0b',
          whyWrong: 'It is not converted into DNA. Ribosomes translate it directly.',
        },
      ],
      answerKey: 'STEALTH',
      explanation: 'Mammalian native RNAs carry chemical modifications that tell innate receptors “this is self.” Adding m¹Ψ mimics natural stealth so ribosomes keep translating at high output. The main alarms are Toll-like receptors; ribosomes still read the message.',
      closingFact: 'Now let’s solve the second great hurdle: getting that negatively charged strand across the oily cell membrane.',
    });
    c.offerNext('Next: The Lipid Nanoparticle Shell →');
  },
};

const ep2: ChapterEpisode<MrnaActors> = {
  id: 'lnp-shell',
  number: 2,
  playlistId: 'design',
  playlistTitle: '01 · Design & Delivery',
  title: 'The Lipid Nanoparticle Shell',
  subtitle: 'Wrap the mRNA inside an ~80 nm protective fat sphere',
  artCode: 'LNP · ~80 nm',
  async run(c) {
    c.stage.setImmunity(0);
    c.stage.setPH(7.4);
    c.stage.setShield(1);
    c.stage.setShellOpen(0.9);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'lnp', text: 'Ionizable Lipid Shell', pos: c.V3(0, 0.85, 0), color: '#0ea5e9' },
    ]);

    await c.caption('Even stealth mRNA is huge and negatively charged — it bounces right off oily cell membranes and gets eaten by blood RNases.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Encapsulate mRNA Inside an ~80 nm LNP',
      instruction: 'Blood is full of enzymes that shred RNA. How complete must the shell be before the cargo is safe?',
      requireFailureExploration: true,
      commitLabel: 'Seal Protective LNP',
      sliders: [
        {
          id: 'encap',
          label: 'LNP Encapsulation',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setShellOpen(1 - v / 100),
        },
      ],
      evaluate: ({ encap }) => {
        if (encap < 45) {
          return {
            status: 'fail',
            zoneId: 'naked-mrna',
            headline: 'Exposed Cargo — Blood RNases Digest mRNA in Seconds',
            detail: 'Without lipid encapsulation, ubiquitous RNase enzymes chop the strand apart before it ever reaches a cell.',
          };
        }
        if (encap < 90) {
          return {
            status: 'fail',
            zoneId: 'leaky-shell',
            headline: 'Leaky Nanoparticle — Unstable Formulation',
            detail: 'Gaps in the lipid shell let enzymes slip in and cause particles to fuse into oversized clumps during storage.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'sealed-lnp',
          headline: 'Uniform ~80 nm LNP Sealed!',
          detail: 'Ionizable lipids bind the negative RNA core, cholesterol stabilizes rigidity, helper phospholipids aid fusion, and PEG-lipids stop clumping.',
        };
      },
    });

    await c.caption('Sealed! Four distinct lipids cooperate to keep the nanoparticle stable in the vial and gentle in the bloodstream.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'During formulation testing, a chemist omits PEG-lipid from a batch of mRNA lipid nanoparticles. Within hours the crisp 80 nm droplets coalesce into massive 2,000 nm fat globs that cells cannot engulf.',
      prompt: 'What essential function does PEG-lipid provide on the outer surface of an LNP?',
      options: [
        {
          key: 'STERIC',
          label: 'It forms a water-loving outer coat that keeps the particles from clumping',
          color: '#0ea5e9',
        },
        {
          key: 'COPY-RNA',
          label: 'Binds the negatively charged mRNA tightly and holds it inside the particle',
          color: '#64748b',
          whyWrong: 'That is the job of the ionizable lipid.',
        },
        {
          key: 'ACID-PUMP',
          label: 'Becomes positively charged in the endosome and disrupts its membrane',
          color: '#f59e0b',
          whyWrong: 'That also describes the ionizable lipid.',
        },
        {
          key: 'ANTIGEN',
          label: 'Targets the particle to immune cells by binding receptors on their surface',
          color: '#ef4444',
          whyWrong: 'PEG reduces protein binding. It does not target receptors.',
        },
      ],
      answerKey: 'STERIC',
      explanation: 'Polyethylene glycol (PEG) chains create a hydrated brush around each ~80 nm sphere, preventing aggregation in the vial and controlling particle size during microfluidic mixing. It also slows their clearance.',
      closingFact: 'Once in the bloodstream, PEG-lipids gradually shed so serum proteins can guide the LNP into target cells by endocytosis.',
    });
    c.offerNext('Next: pH-Triggered Endosomal Escape →');
  },
};

const ep3: ChapterEpisode<MrnaActors> = {
  id: 'ph-escape',
  number: 3,
  playlistId: 'immune',
  playlistTitle: '02 · Escape & Immunity',
  title: 'pH-Triggered Endosomal Escape',
  subtitle: 'Lower pH from 7.4 to 5.5 to flip lipids cationic (+) and release mRNA',
  artCode: 'pH 7.4 → 5.5 (+)',
  async run(c) {
    c.stage.setImmunity(0);
    c.stage.setShellOpen(0);
    let ph = 7.4;
    c.stage.setPH(ph);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'ph', text: () => `pH ${ph.toFixed(1)} · ${ph < 6.2 ? 'Cationic (+) ESCAPE!' : 'Neutral Blood'}`, pos: c.V3(0, 0.85, 0), color: '#f59e0b' },
    ]);

    await c.caption('After a cell swallows the LNP into an endosome bubble, proton pumps acidify the bubble from pH 7.4 down toward pH 5.5.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Why did chemists engineer LNP lipids with pKₐ ≈ 6.3 so they turn positively charged (+) ONLY inside acidic endosomes?',
      [
        { key: 'E', label: 'So they stay neutral and non-toxic in blood (pH 7.4), yet turn cationic (+) at pH 5.5 to pop open the endosome', color: '#f59e0b' },
        { key: 'H', label: 'So they are positive in blood and stick to cells, then turn neutral in the endosome to let go', color: '#64748b' },
      ],
      'E',
      'Brilliant! Compare neutral blood pH 7.4 against acidic endosome pH ≤ 5.7 below.',
      'Not quite — permanently cationic lipids are toxic in blood! Test neutral pH 7.4 vs. acidic pH 5.5 below.',
    );

    await c.experiment({
      title: 'Trigger pH-Dependent Endosomal Escape',
      instruction: 'The particle must stay shut in blood and open inside a cell. What signal could tell it which is which?',
      requireFailureExploration: true,
      commitLabel: 'Release mRNA into Cytoplasm',
      sliders: [
        {
          id: 'ph',
          label: 'Endosome pH',
          min: 5.0,
          max: 7.4,
          step: 0.1,
          value: 7.4,
          onChange: (v) => {
            ph = v;
            c.stage.setPH(v);
          },
        },
      ],
      evaluate: ({ ph: val }) => {
        if (val > 6.6) {
          return {
            status: 'fail',
            zoneId: 'blood-neutral',
            headline: `pH ${val.toFixed(1)} — Lipids Neutral (Trapped Inside Bubble)`,
            detail: 'Great for safety in the bloodstream, but if the endosome never acidifies, the LNP stays locked inside and gets sent to the lysosome incinerator.',
          };
        }
        if (val > 5.7) {
          return {
            status: 'fail',
            zoneId: 'near-pka',
            headline: `pH ${val.toFixed(1)} — Crossing pKₐ, Partial Protonation`,
            detail: 'Ionizable heads are beginning to pick up H⁺ ions, but positive charge density isn’t yet strong enough to disrupt the endosomal membrane.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'escaped',
          headline: `pH ${val.toFixed(1)} — Cationic (+) Flip & Endosomal Escape!`,
          detail: 'Protonated (+) LNP lipids pull against negatively charged (−) endosomal membrane lipids, fusing open a pore that dumps intact mRNA into the cytoplasm.',
        };
      },
    });

    await c.caption('Released! Positive LNP heads pair with negative endosomal lipids to destabilize the membrane and free the mRNA.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A lab tests an alternative ionizable lipid whose pKₐ is 4.0 (meaning it only turns positively charged below pH 4.0). In cell cultures, the nanoparticles enter endosomes smoothly (pH ~5.5) yet produce almost ZERO antigen protein.',
      prompt: 'Why did an ionizable lipid with pKₐ = 4.0 fail to deliver mRNA to cytoplasmic ribosomes?',
      options: [
        {
          key: 'STAYS-NEUTRAL',
          label: 'It stayed uncharged at pH 5.5, so it never broke out of the endosome',
          color: '#f59e0b',
        },
        {
          key: 'NUCLEUS-BLOCK',
          label: 'It was so strongly charged at pH 5.5 that it held the mRNA too tightly to release it',
          color: '#64748b',
          whyWrong: 'With a pKₐ of 4.0 it is barely charged at pH 5.5.',
        },
        {
          key: 'EXPLODED-BLOOD',
          label: 'It was positively charged at blood pH 7.4, so it was cleared before reaching cells',
          color: '#ef4444',
          whyWrong: 'A pKₐ of 4.0 means almost no charge at pH 7.4.',
        },
        {
          key: 'DESTROYED-RIBO',
          label: 'It released the mRNA early, while still in the blood, where RNases destroyed it',
          color: '#0ea5e9',
          whyWrong: 'It stays neutral in blood, and the particle stays intact.',
        },
      ],
      answerKey: 'STAYS-NEUTRAL',
      explanation: 'Optimal ionizable lipids sit in the Goldilocks pKₐ window (~6.2–6.5): neutral at blood pH 7.4 for low toxicity, yet strongly cationic (+) at endosomal pH 5.5 for escape. The mRNA was then destroyed in lysosomes.',
      closingFact: 'This pH-switchable chemistry is why decades of lipid engineering were just as critical as the mRNA modification itself.',
    });
    c.offerNext('Next: Training Immune Memory →');
  },
};

const ep4: ChapterEpisode<MrnaActors> = {
  id: 'immune-memory',
  number: 4,
  playlistId: 'immune',
  playlistTitle: '02 · Escape & Immunity',
  title: 'Training Immune Memory',
  subtitle: 'Temporary antigen spikes prime green Y-shaped B-cell antibodies',
  artCode: 'Ag + Ab → Memory',
  async run(c) {
    c.stage.setImmunity(0.1);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.06, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'ag', text: 'Spike Antigen', pos: c.V3(-0.52, 0.62, 0), color: '#ef4444' },
      { id: 'ab', text: 'B-Cell Antibodies', pos: c.V3(0.45, 0.62, 0), color: '#10b981' },
    ]);

    await c.caption('Cytoplasmic ribosomes translate the transient mRNA into harmless viral spike antigens, which cells display on their surface — then enzymes recycle the mRNA.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Drive Neutralizing Antibody & Memory Priming',
      instruction: 'Can you build enough protection that the pathogen cannot get through? See what a partial response leaves open.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Immune Memory',
      sliders: [
        {
          id: 'imm',
          label: 'Antibody Binding',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setImmunity(v / 100),
        },
      ],
      evaluate: ({ imm }) => {
        if (imm < 40) {
          return {
            status: 'fail',
            zoneId: 'naive',
            headline: 'Naive Immune System — Spike Unblocked',
            detail: 'Without prior training, matching B cells take 1–2 weeks to find the target and multiply, giving a real pathogen a dangerous head start.',
          };
        }
        if (imm < 88) {
          return {
            status: 'fail',
            zoneId: 'low-titer',
            headline: 'Partial Coverage — Sub-Neutralizing Titer',
            detail: 'Some antibodies are latching on, but open binding sites remain on the spike. Continue clonal expansion and affinity maturation!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'memory-locked',
          headline: 'Neutralizing Antibodies & Memory Cells Established!',
          detail: 'Y-shaped antibodies coat every receptor-binding surface while long-lived memory B and T cells stay on patrol for future exposure.',
        };
      },
    });

    await c.caption('Memory locked! Even after the mRNA blueprint disappears within days, memory B and T cells remember the target for months or years.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A patient asks a clinic nurse: “If the vaccine mRNA gets broken down and cleared by my cells within a few days, how can the vaccine still protect me 6 months later?”',
      prompt: 'What is the scientifically accurate explanation?',
      options: [
        {
          key: 'MEMORY-CELLS',
          label: 'The brief exposure leaves long-lived memory B and T cells behind',
          color: '#10b981',
        },
        {
          key: 'MRNA-FOREVER',
          label: 'The mRNA keeps being translated at a low level for months, repeatedly re-stimulating antibodies',
          color: '#64748b',
          whyWrong: 'The mRNA is broken down within days.',
        },
        {
          key: 'LNP-SHIELD',
          label: 'The antibodies from the first response persist at the same level, so no new cells are needed',
          color: '#0ea5e9',
          whyWrong: 'Antibody levels wane, and memory cells restore them.',
        },
        {
          key: 'DNA-EDIT',
          label: 'The spike protein made from the vaccine stays in the body and keeps antibody levels high',
          color: '#ef4444',
          whyWrong: 'The protein is cleared. Lasting protection rests on memory cells.',
        },
      ],
      answerKey: 'MEMORY-CELLS',
      explanation: 'Just like a wanted poster gets thrown away after police memorize the suspect’s face, transient mRNA trains durable memory B and T cells that mount a rapid recall response.',
      closingFact: 'You just completed Biotechnology Tier 3: mRNA Vaccines & Lipid Nanoparticles!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-ph',
          label: 'Endosome pH',
          min: 5.0,
          max: 7.4,
          step: 0.1,
          value: 6.2,
          onChange: (v) => {
            c.stage.setImmunity(0);
            c.stage.setPH(v);
          },
        },
      ],
      'Free Explore — Watch pH open and close the lipid nanoparticle',
    );
    c.offerNext('Restart mRNA Chapter ↺');
  },
};

export const MRNA_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'design', code: 'Playlist 01', title: 'Design & Delivery', color: '#0ea5e9', episodeIds: ['mrna-armor', 'lnp-shell'] },
  { id: 'immune', code: 'Playlist 02', title: 'Escape & Immunity', color: '#10b981', episodeIds: ['ph-escape', 'immune-memory'] },
];

export const MRNA_EPISODES: Array<ChapterEpisode<MrnaActors>> = [ep1, ep2, ep3, ep4];
