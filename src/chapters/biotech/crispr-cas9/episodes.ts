import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { CrisprStage } from './stage';

export interface CrisprActors {
  stage: CrisprStage;
}

const ep1: ChapterEpisode<CrisprActors> = {
  id: 'pam-scan',
  number: 1,
  playlistId: 'target',
  playlistTitle: '01 · Find & Target',
  title: 'PAM Scanning (5′-NGG-3′)',
  subtitle: 'How Cas9 locates the 3-letter docking tag before reading any gene',
  artCode: '5′-NGG-3′',
  async run(c) {
    c.stage.reset();
    let scanPos = 0.14;
    c.stage.setScanPosition(scanPos);

    c.shot({ target: c.V3(0, 0.12, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'pam', text: "PAM · 5'-NGG-3'", pos: c.V3(0.62, 0.56, 0), color: '#f59e0b' },
      { id: 'cas9', text: 'Cas9 Complex', pos: () => c.V3((scanPos - 0.5) * 2.6, -0.45, 0), color: '#0ea5e9' },
    ]);

    await c.caption('Inside a cell with 3 billion DNA letters, how does Cas9 find one exact target gene without reading the whole genome base by base?', 0, 4);
    await c.wait(2.2);

    await c.caption('It collides rapidly along the helix looking for a glowing 3-letter handle called a PAM (5′-NGG-3′ for SpCas9).', 1, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Why does bacterial Cas9 insist on seeing a PAM tag (5′-NGG-3′) before unzipping any DNA?',
      [
        { key: 'S', label: 'It speeds up search AND prevents Cas9 from cutting its own stored CRISPR memory array', color: '#f59e0b' },
        { key: 'G', label: 'The PAM is the exact position where Cas9 cuts, so without it there is nothing to cleave', color: '#64748b' },
      ],
      'S',
      'Spot on! Test non-PAM sites first, then dock Cas9 onto the amber PAM beacon.',
      'Good guess — bacterial CRISPR arrays lack PAM motifs so Cas9 never cuts itself. Test non-PAM vs. PAM positions below!',
    );

    await c.experiment({
      title: 'Locate and Dock onto the 5′-NGG-3′ PAM Site',
      instruction: 'Cas9 ignores most of the DNA it passes. Can you find the spot where it stops, and say what makes that spot special?',
      requireFailureExploration: true,
      commitLabel: 'Lock Cas9 onto PAM',
      sliders: [
        {
          id: 'scan',
          label: 'Cas9 Scan Position',
          min: 0.1,
          max: 0.72,
          step: 0.02,
          value: 0.14,
          onChange: (v) => {
            scanPos = v;
            c.stage.setScanPosition(v);
          },
        },
      ],
      evaluate: ({ scan }) => {
        if (scan < 0.56) {
          return {
            status: 'fail',
            zoneId: 'no-pam',
            headline: 'No PAM Detected — Instant Dissociation',
            detail: 'Without 5′-NGG-3′, Cas9 refuses to unwind the double helix — even if the adjacent 20 letters match its guide RNA perfectly!',
          };
        }
        if (scan > 0.7) {
          return {
            status: 'fail',
            zoneId: 'overshot',
            headline: 'Overshot PAM — Downstream Non-Target DNA',
            detail: 'You slid past the 5′-NGG-3′ handle. Back up slightly onto the glowing amber beacon (0.58–0.70).',
          };
        }
        return {
          status: 'pass',
          zoneId: 'pam-locked',
          headline: 'PAM 5′-NGG-3′ Recognized — Cas9 Anchored!',
          detail: 'Cas9’s PAM-interacting domain grips the two guanines and triggers local DNA melting right upstream so the guide RNA can inspect the target.',
        };
      },
    });

    await c.caption('Locked! Only after gripping 5′-NGG-3′ does Cas9 test whether its guide RNA matches the adjacent target sequence.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A genetics graduate student designs a perfect 20-nucleotide guide RNA matching a disease mutation, transfects SpCas9 into human cells, and sees ZERO cutting — even though sequencing confirms the 20-nt site is 100% identical to the guide.',
      prompt: 'What is the most likely sequence-level reason SpCas9 completely ignored this exact 20-nt match?',
      options: [
        {
          key: 'NO-PAM',
          label: 'There is no NGG PAM just after the target, so SpCas9 never begins to unwind the DNA there',
          color: '#f59e0b',
        },
        {
          key: 'NEED-AUG',
          label: 'The target is in a non-coding region, and Cas9 binds only sequences that are being transcribed',
          color: '#14b8a6',
          whyWrong: 'Cas9 can bind DNA that is not transcribed.',
        },
        {
          key: 'TOO-COLD',
          label: 'A mismatch far from the PAM is enough to stop Cas9 from binding the site at all',
          color: '#ef4444',
          whyWrong: 'The match is exact, and mismatches far from the PAM are the best tolerated.',
        },
        {
          key: 'ONLY-AAA',
          label: 'The target is on the bottom strand, and SpCas9 recognises sites only on the top strand',
          color: '#64748b',
          whyWrong: 'SpCas9 works on either strand.',
        },
      ],
      answerKey: 'NO-PAM',
      explanation: 'No PAM, no unzipping — no matter how exact the 20-nt guide match is. This is why scientists also engineered PAM-relaxed Cas9 variants (like SpRY) to reach PAM-poor genes.',
      closingFact: 'Because bacterial CRISPR memory arrays store viral spacers WITHOUT adjacent PAM motifs, Cas9 naturally distinguishes “self” from “invader.”',
    });
    c.offerNext('Next: Guide RNA & R-Loop →');
  },
};

const ep2: ChapterEpisode<CrisprActors> = {
  id: 'r-loop',
  number: 2,
  playlistId: 'target',
  playlistTitle: '01 · Find & Target',
  title: 'Guide RNA & R-Loop',
  subtitle: 'A 20-nt sgRNA zips onto the target strand and displaces the twin',
  artCode: 'sgRNA · R-LOOP',
  async run(c) {
    c.stage.reset();
    c.stage.setScanPosition(0.61);
    c.stage.setRLoop(0.12);

    c.shot({ target: c.V3(0.05, 0.14, 0), dir: c.V3(0.08, 0.24, 0.97), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    c.showLabels([
      { id: 'sgrna', text: 'sgRNA (20 nt)', pos: c.V3(-0.08, 0.56, 0.22), color: '#14b8a6' },
      { id: 'pam', text: 'PAM Anchor', pos: c.V3(0.62, -0.35, 0), color: '#f59e0b' },
    ]);

    await c.caption('Once anchored on PAM, Cas9 wedges the DNA strands apart so the 20-nt single-guide RNA (sgRNA) can base-pair from the PAM end outward.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Zip the 20-nt RNA–DNA R-Loop',
      instruction: 'Finding the PAM is not enough. How much of the guide must pair before Cas9 commits?',
      requireFailureExploration: true,
      commitLabel: 'Confirm Full R-Loop Lock',
      sliders: [
        {
          id: 'rloop',
          label: 'R-Loop Pairing',
          min: 0,
          max: 100,
          step: 2,
          value: 12,
          unit: '%',
          onChange: (v) => c.stage.setRLoop(v / 100),
        },
      ],
      evaluate: ({ rloop }) => {
        if (rloop < 40) {
          return {
            status: 'fail',
            zoneId: 'seed-abort',
            headline: 'Seed-Region Mismatch — R-Loop Aborted!',
            detail: 'If bases 1–10 next to PAM don’t match, the R-loop collapses immediately and Cas9 releases the DNA unharmed.',
          };
        }
        if (rloop < 88) {
          return {
            status: 'fail',
            zoneId: 'half-zipped',
            headline: 'Incomplete Hybridization — Scissors Stay Safetied',
            detail: 'Only part of the 20-nt spacer is paired; Cas9’s nuclease domains remain locked in their inactive checkpoint state.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'full-rloop',
          headline: '20/20 R-Loop Complete — Cutting Checkpoint Cleared!',
          detail: 'Full RNA–DNA base pairing clicks Cas9’s HNH domain into its active cutting conformation.',
        };
      },
    });

    await c.caption('Full match! The completed 3-strand R-loop flips Cas9’s conformational safety switch to armed.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A biotech lab wants to switch from editing a sickle-cell mutation on Chromosome 11 to knocking out a cholesterol gene (PCSK9) on Chromosome 1 by tomorrow afternoon.',
      prompt: 'What is the ONLY component they need to redesign and synthesize to redirect CRISPR-Cas9 to the brand-new gene?',
      options: [
        {
          key: 'SGRNA-20',
          label: 'Only the 20-nt spacer in the guide RNA; the Cas9 protein stays the same',
          color: '#14b8a6',
        },
        {
          key: 'NEW-PROTEIN',
          label: 'The Cas9 cutting domains, re-engineered to fit the shape of the new sequence',
          color: '#64748b',
          whyWrong: 'The same protein is reused for any target.',
        },
        {
          key: 'NEW-PAM',
          label: 'Both the guide and a matching DNA template, since Cas9 cannot find a site without one',
          color: '#f59e0b',
          whyWrong: 'Templates are used for precise repair, not for targeting.',
        },
        {
          key: 'THERMAL',
          label: 'The Cas9 domain that reads the PAM, so that it recognises a sequence in the new gene',
          color: '#ef4444',
          whyWrong: 'PAM recognition stays the same. The guide sets the target.',
        },
      ],
      answerKey: 'SGRNA-20',
      explanation: 'Separating recognition (easily synthesized 20-nt RNA) from catalysis (one reusable Cas9 enzyme) is what made CRISPR a universal gene-editing platform.',
      closingFact: 'Because mismatches in the PAM-proximal “seed region” collapse the R-loop, guide-design software prioritizes targets with unique seed sequences to minimize off-target cuts.',
    });
    c.offerNext('Next: Double-Strand Break →');
  },
};

const ep3: ChapterEpisode<CrisprActors> = {
  id: 'cleavage',
  number: 3,
  playlistId: 'edit',
  playlistTitle: '02 · Cut & Repair',
  title: 'Double-Strand Break',
  subtitle: 'HNH and RuvC scissors snip both DNA strands 3 bp upstream of PAM',
  artCode: 'HNH ✂ RuvC',
  async run(c) {
    c.stage.reset();
    c.stage.setScanPosition(0.61);
    c.stage.setRLoop(1);
    c.stage.setCut(0.1);

    c.shot({ target: c.V3(0.24, 0.14, 0), dir: c.V3(0.06, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    c.showLabels([
      { id: 'hnh', text: 'HNH Nuclease', pos: c.V3(0.28, 0.68, 0.08), color: '#ef4444' },
      { id: 'ruvc', text: 'RuvC Nuclease', pos: c.V3(0.28, -0.46, -0.08), color: '#8b5cf6' },
      { id: 'pam', text: '3 bp ← PAM', pos: c.V3(0.7, 0.45, 0), color: '#f59e0b' },
    ]);

    await c.caption('With the R-loop locked, two distinct scissor domains swing in: HNH (red) targets the RNA-paired strand; RuvC (violet) targets the displaced strand.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Execute a Blunt Double-Strand Break (DSB)',
      instruction: 'Can you get a clean double-strand break? Notice what a half-finished cut looks like.',
      requireFailureExploration: true,
      commitLabel: 'Commit Double-Strand Cut',
      sliders: [
        {
          id: 'cut',
          label: 'Cleavage Progress',
          min: 0,
          max: 100,
          step: 2,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setCut(v / 100),
        },
      ],
      evaluate: ({ cut }) => {
        if (cut < 40) {
          return {
            status: 'fail',
            zoneId: 'uncut',
            headline: 'Catalytic Domains Poised — DNA Still Intact',
            detail: 'Both phosphodiester backbones remain unbroken. Advance cleavage to engage HNH and RuvC.',
          };
        }
        if (cut < 88) {
          return {
            status: 'fail',
            zoneId: 'nick-only',
            headline: 'Partial / Single-Strand Nick State',
            detail: 'Breaking only one strand leaves the complementary backbone intact — cells seal single-strand nicks almost error-free without triggering DSB repair.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'dsb-complete',
          headline: 'Blunt Double-Strand Break Made (3 bp Upstream of PAM)!',
          detail: 'HNH snips the target strand and RuvC snips the non-target strand simultaneously, creating an urgent DSB signal for cellular repair.',
        };
      },
    });

    c.audio.snip();
    await c.caption('Snip! Both DNA backbones sever cleanly 3 base pairs upstream of the PAM.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Scientists want to build a safer “Base Editor” that converts a single C·G pair into a T·A pair WITHOUT causing dangerous chromosome breaks or random insertions/deletions.',
      prompt: 'How do they modify Cas9’s HNH and RuvC domains to create a single-strand “nickase” (nCas9) for base and prime editing?',
      options: [
        {
          key: 'DISABLE-ONE',
          label: 'Inactivate just one of the HNH or RuvC domains, so that only a single DNA strand is cut',
          color: '#8b5cf6',
        },
        {
          key: 'DELETE-SGRNA',
          label: 'Shorten the guide to 10 nt, so that only one of the two domains can reach its strand',
          color: '#64748b',
          whyWrong: 'A guide that short does not license cleavage.',
        },
        {
          key: 'ADD-LIGASE',
          label: 'Attach a DNA ligase that reseals one strand immediately after both have been cut',
          color: '#ef4444',
          whyWrong: 'Nickases are made by disabling one domain, not by rejoining a break.',
        },
        {
          key: 'DISABLE-BOTH-CUT',
          label: 'Inactivate both HNH and RuvC, and rely on the guide to cut only the strand it pairs with',
          color: '#f59e0b',
          whyWrong: 'With both inactivated (dCas9), neither strand is cut.',
        },
      ],
      answerKey: 'DISABLE-ONE',
      explanation: 'Because HNH cuts the target strand and RuvC cuts the non-target strand independently, disabling one turns Cas9 into a precision nickase that nudges cellular repair without shattering the chromosome. For example, the D10A mutation disables RuvC and leaves HNH active.',
      closingFact: 'Disabling BOTH domains yields dCas9 — a programmable GPS shuttle used for CRISPRi (silencing) and CRISPRa (activation) without altering DNA sequence.',
    });
    c.offerNext('Next: Repair: NHEJ vs. HDR →');
  },
};

const ep4: ChapterEpisode<CrisprActors> = {
  id: 'repair',
  number: 4,
  playlistId: 'edit',
  playlistTitle: '02 · Cut & Repair',
  title: 'Repair: NHEJ vs. HDR',
  subtitle: 'How the cell finishes the edit: quick knockout or precise insertion',
  artCode: 'NHEJ | HDR',
  async run(c) {
    c.stage.reset();
    c.stage.setScanPosition(0.61);
    c.stage.setRLoop(0.8);
    c.stage.setCut(1);
    c.stage.setCas9Visible(false);

    c.shot({ target: c.V3(0.24, 0.08, 0), dir: c.V3(0.06, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'dsb', text: 'Double-Strand Break', pos: c.V3(0.28, 0.54, 0), color: '#ef4444' },
    ]);

    await c.caption('The biggest misconception about CRISPR: Cas9 does NOT write new DNA — it only makes the cut!', 0, 4);
    await c.wait(2.2);

    await c.caption('The cell’s own emergency repair machinery finishes the edit via either quick error-prone NHEJ or template-guided HDR.', 1, 4);
    await c.wait(2.1);

    await c.experiment({
      title: 'Engineer a Precise Gene Correction (HDR vs. NHEJ)',
      instruction: 'The cut is only half the edit. Can you get the cell to write your chosen sequence rather than a scar?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Precise HDR Edit',
      sliders: [
        {
          id: 'pathway',
          label: 'Repair Pathway (0=NHEJ, 1=HDR)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => {
            const m = v >= 0.5 ? 'hdr' : 'nhej';
            c.stage.setRepair(m, 0.25);
          },
        },
        {
          id: 'progress',
          label: 'Repair Progress',
          min: 0,
          max: 100,
          step: 5,
          value: 25,
          unit: '%',
          onChange: () => {},
        },
      ],
      evaluate: ({ pathway, progress }) => {
        const mode = pathway >= 0.5 ? 'hdr' : 'nhej';
        c.stage.setRepair(mode, progress / 100);
        c.showLabels([
          mode === 'hdr'
            ? { id: 'hdr', text: 'HDR · Golden Donor Template', pos: c.V3(0.28, -0.58, 0), color: '#eab308' }
            : { id: 'nhej', text: 'NHEJ · Fast Indel Patch', pos: c.V3(0.28, 0.54, 0), color: '#f97316' },
        ]);

        if (progress < 85) {
          return {
            status: 'fail',
            zoneId: 'unsealed',
            headline: 'Unsealed Double-Strand Break — Chromosome at Risk',
            detail: 'An unrepaired DSB halts cell division or triggers cell death. Advance repair progress to watch the chosen pathway seal the gap.',
          };
        }
        if (mode === 'nhej') {
          return {
            status: 'fail',
            zoneId: 'nhej-knockout',
            headline: 'NHEJ Complete — Gene Knocked Out (Random Indel)!',
            detail: 'Great for disabling a broken or harmful gene, but NHEJ drops or inserts random bases — it CANNOT install a specific corrected sequence. Switch to HDR (1)!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'hdr-precise',
          headline: 'HDR Complete — Exact Donor Sequence Installed!',
          detail: 'Homology arms align the golden donor DNA across the break so the cell copies your exact corrected sequence letter-for-letter.',
        };
      },
    });

    await c.caption('Exact edit sealed! Scientists pick NHEJ when they want a knockout, and supply a donor template for HDR when they need a precise rewrite.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'The first FDA-approved CRISPR medicine (Casgevy for sickle-cell disease) does NOT fix the mutated β-globin gene directly — instead, it cuts the erythroid-specific enhancer of the BCL11A silencer gene so red blood cells turn fetal hemoglobin back ON, using NO donor DNA template.',
      prompt: 'Which cellular repair pathway powers Casgevy’s silencer knockout, and why didn’t it require a donor template?',
      options: [
        {
          key: 'NHEJ-KO',
          label: 'NHEJ: its quick, error-prone repair disrupts the switch and needs no donor DNA template',
          color: '#f97316',
        },
        {
          key: 'HDR-NO-DONOR',
          label: 'HDR — the sister chromatid acts as a built-in template that writes in the disabling change',
          color: '#eab308',
          whyWrong: 'Copying an intact sister chromatid restores the original sequence.',
        },
        {
          key: 'CAS9-REWRITE',
          label: 'Base editing — Cas9 changes single letters in the BCL11A switch without ever making a break',
          color: '#64748b',
          whyWrong: 'Casgevy uses Cas9 to make a break, which is then repaired by NHEJ.',
        },
        {
          key: 'SPLICING',
          label: 'NHEJ — it copies a working haemoglobin gene from the other chromosome into the break',
          color: '#0ea5e9',
          whyWrong: 'NHEJ joins broken ends without copying a template.',
        },
      ],
      answerKey: 'NHEJ-KO',
      explanation: 'Because NHEJ is active in almost every cell phase and far more efficient than HDR, clever clinical therapies often achieve a cure by knocking out a repressor via NHEJ rather than fighting low HDR efficiency.',
      closingFact: 'Casgevy (exagamglogene autotemcel) became the world’s first approved CRISPR gene therapy in late 2023.',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-nhej',
          label: 'Test NHEJ Knockout',
          min: 0,
          max: 100,
          step: 2,
          value: 0,
          unit: '%',
          onChange: (v) => c.stage.setRepair('nhej', v / 100),
        },
        {
          id: 'sb-hdr',
          label: 'Test HDR Donor Insert',
          min: 0,
          max: 100,
          step: 2,
          value: 100,
          unit: '%',
          onChange: (v) => c.stage.setRepair('hdr', v / 100),
        },
      ],
      'Free Explore — Compare NHEJ knockout vs. HDR golden template',
    );
    c.offerNext('Restart CRISPR Chapter ↺');
  },
};

export const CRISPR_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'target', code: 'Playlist 01', title: 'Find & Target', color: '#0ea5e9', episodeIds: ['pam-scan', 'r-loop'] },
  { id: 'edit', code: 'Playlist 02', title: 'Cut & Repair', color: '#ef4444', episodeIds: ['cleavage', 'repair'] },
];

export const CRISPR_EPISODES: Array<ChapterEpisode<CrisprActors>> = [ep1, ep2, ep3, ep4];
