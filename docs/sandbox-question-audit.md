# Sandbox question audit

Each lesson's closing question, checked against the controls its sandbox shows (the episode's first lab).
A question is answerable only if moving a control produces visible evidence bearing on the answer.

Method: read from each lab's sliders, change handlers, result messages and formulas in the source, then every sandbox was driven in the browser.
Known limit: some labs report fixed illustrative numbers (for example the Simpson slopes, −0.42 and +0.55) rather than computing them.
Result: 8 kept, 102 rewritten.

| Lesson | Verdict | Control moved → what changes | Published question |
|---|---|---|---|
| action-potentials/resting-battery | rewritten | pump slider → voltage readout and graph move toward 0 mV; message changes at 80% and 45% | How much pump activity can you lose before the resting voltage is called unstable? |
| action-potentials/threshold-spike | kept | Free play: stimulus strength with sodium channels at 100% then 50% → the weakest pulse that fires rises from 7 to 14 µA/cm² | What would happen to the threshold if half the sodium channels were blocked? |
| action-potentials/repolarization | kept | Free play: second pulse slider → a pulse soon after a spike fails to fire, a later one succeeds | Why might it be useful that the voltage overshoots below rest before settling? |
| action-potentials/myelin-leap | rewritten | myelin on/off → pulse on the upper axon switches between jumping and sliding | Switch the myelin off and watch both signals. What changes besides the speed? |
| atp-synthase/electron-chain | rewritten | oxygen slider → electron traffic and proton build-up fall together | As you cut the oxygen, what happens to the electron traffic and the proton build-up? |
| atp-synthase/proton-dam | rewritten | proton gradient slider → 3D gradient fills; message changes at 35 and 80 | How full must the proton reservoir be before it can push the turbine properly? |
| atp-synthase/rotary-turbine | rewritten | proton flow slider → rotor speed and ATP per second readouts | If you double the proton flow, does the ATP output double? |
| atp-synthase/uncouplers-heat | rewritten | uncoupler slider → ATP per second and heat percentage readouts | Can you make more heat without giving up any ATP? |
| central-dogma/blueprint | rewritten | unzipping slider → helix opens and untwists; message reports exposed bases | How far must the helix open before the bases are exposed, and what stays joined even then? |
| central-dogma/transcription | rewritten | bubble and base sliders → message names what still blocks a valid transcript | Two things must be right before a valid message appears. What are they? |
| central-dogma/splicing | kept | splice target slider → three outcomes: retained intron, joined exons, skipped exon | How could one gene make two different proteins just by changing what gets cut out? |
| central-dogma/codons | rewritten | frame offset slider → highlighted codon moves; message reports scrambled or in-frame | Is a slip of two bases any kinder to the message than a slip of one? |
| central-dogma/translation | rewritten | matched pairs slider → tRNA moves in; message accepts or rejects it | Do two matching pairs out of three get a tRNA any further than none? |
| central-dogma/folding | rewritten | protein state slider → linear, mutant and native shapes | Which state leaves a usable pocket, and how small is the change that breaks it? |
| epigenetics/chromatin-switch | rewritten | acetylation slider → chromatin opens; three message bands | Is the gene simply on or off, or can you leave it somewhere in between? |
| epigenetics/methylation | rewritten | methylation slider → methyl marks accumulate; three message bands | How much methylation does it take to silence the gene, and is there a halfway state? |
| epigenetics/toggle-switch | rewritten | signal slider → gene levels shift; message names the fate or tipping point | What happens to the two genes halfway between the fates, and can the switch rest there? |
| epigenetics/repressilator | rewritten | clock speed slider → oscillation stalls, runs or is outpaced | Which keeps the rhythm going best: very slow turnover, very fast, or something between? |
| calculus-gradient/derivative-tangent | rewritten | step and position sliders → secant and tangent lines in 3D | How small must h be before the secant looks like the tangent, and does that depend on where you are? |
| calculus-gradient/riemann-integral | rewritten | slice count slider → bars and their gaps under the curve | Each time you double the slices, how much of the stair-step gap seems to remain? |
| calculus-gradient/fundamental-theorem | rewritten | upper limit slider → accumulated area tower grows then shrinks | Where is the accumulated total largest, and what is the rate doing at exactly that point? |
| calculus-gradient/gradient-descent | rewritten | learning rate slider → descent path and final loss readout | Which rate ends lowest: the smallest, the largest that stays stable, or one in between? |
| eigenvalues/span-lock | kept | Free play: rotation preset → no direction stays on its own line and the readout says so | Could a transformation have no such direction at all? |
| eigenvalues/eigenvalue | kept | Free play: reflection preset and angle of v → Av points exactly opposite v along one line | What would an eigenvalue of −1 look like on screen? |
| eigenvalues/powers | kept | Free play: set all entries small, then raise n → Av and the ellipse shrink toward the origin | What would happen over many steps if every eigenvalue were smaller than 1 in size? |
| eigenvalues/stability | rewritten | test angle slider → output stays at a right angle to the input | Is there any angle where the output lines up with the input? What motion would explain that? |
| fourier-transforms/winding-machine | rewritten | winding frequency slider → wound curve shifts off centre near 2 Hz | What changes about the wound-up curve just as you reach 2 Hz? |
| fourier-transforms/harmonics | rewritten | harmonic count slider → summed wave approaches a square pulse | As you add harmonics, does the bump beside the jump get shorter, narrower, or both? |
| fourier-transforms/spectrum | rewritten | cutoff slider → peaks kept or lost; message bands | How wide is the range of cutoffs that keeps the real peaks and still blocks the hiss? |
| fourier-transforms/filtering | rewritten | cutoff slider → signal muffles or hiss returns | How far can you open or close the filter before the signal is spoiled? |
| vectors-transforms/vectors | rewritten | x and y sliders → arrow sum moves; negative values reverse it | Which places can you only reach with a negative amount of one arrow? |
| vectors-transforms/basis | rewritten | two weight sliders → output point and coordinates readout | Is there more than one pair of weights that lands on (4, 9)? |
| vectors-transforms/matrices | rewritten | shear and rotation sliders → grid deforms | Move one slider at a time, then both. Is the combined picture just the two changes added? |
| vectors-transforms/determinant | rewritten | two column sliders → parallelogram area, sign and collapse; determinant readout | Find several different settings that flatten the plane. What do they have in common? |
| ml-leakage-overfitting/donor-cell-leakage | rewritten | split mode and donor signature sliders → apparent versus real accuracy and the gap | Does a stronger donor signature make the cell-level score more trustworthy, or less? |
| ml-leakage-overfitting/sequence-homology-leakage | rewritten | identity cutoff slider → apparent versus novel-family accuracy | How strict must the identity cutoff be before the score reflects truly new families? |
| ml-leakage-overfitting/p-greater-than-n-overfitting | rewritten | gene count and regularisation sliders → training and test accuracy readouts | Can regularisation close the gap between training and test accuracy when you use thousands of genes? |
| ml-leakage-overfitting/shortcut-batch-artifacts | rewritten | confounding and hospital sliders → internal and new-hospital accuracy | Can internal accuracy alone tell you that a model is using a shortcut? |
| ml-metrics-calibration/auroc-vs-auprc | kept | prevalence and separation sliders → AUROC, AUPRC and precision readouts as disease gets rarer | Which score would you show a clinic screening thousands of healthy people? |
| ml-metrics-calibration/asymmetric-threshold-cost | rewritten | threshold and miss-cost sliders → current cost against the minimum cost | When a miss gets more costly, which way should the cutoff move, and how far? |
| ml-metrics-calibration/softmax-calibration-temp | kept | temperature slider → confidence changes while the accuracy readout stays | Does changing the temperature ever change which answer the model picks? |
| ml-metrics-calibration/label-noise-bayes-ceiling | rewritten | label noise and capacity sliders → ceiling, training and test accuracy | Can a bigger model get past the ceiling once the labels are noisy? |
| bioinformatics-fundamentals/sam-flags-mapq | rewritten | MAPQ and flag filter sliders → leak, error and noise percentages | Which kind of bad read does the flag filter remove, and which needs the MAPQ threshold? |
| bioinformatics-fundamentals/hic-pair-filtering | rewritten | filter order and MAPQ sliders → percentage of intact pairs | What does more damage to read pairs: the order of the two filters, or a strict cutoff? |
| bioinformatics-fundamentals/seq-tech-depth | rewritten | technology and depth sliders → N50 and L50 readouts | Can more depth make up for reads that are too short? |
| bioinformatics-fundamentals/agp-bed-coordinates | rewritten | BED start and AGP end sliders → span and length mismatch readouts | If one coordinate is off by one, which length changes, and by how much? |
| high-dim-fdr-pca/multiple-testing-wall | rewritten | gene count and cutoff sliders → expected false positives | Does testing fewer genes protect you as well as tightening the cutoff? |
| high-dim-fdr-pca/fdr-volcano-plot | rewritten | FDR and fold change sliders → true and false hits and the false discovery proportion | What do you lose if you demand a large fold change before calling a gene? |
| high-dim-fdr-pca/pca-cloud-rotation | rewritten | scaling and axis angle sliders → point cloud shape and variance explained | Does the best direction for the first axis change once the genes are on the same scale? |
| high-dim-fdr-pca/bayes-base-rate | rewritten | prevalence and specificity sliders → positive predictive value | When the condition is rare, what helps a positive result more: a few more points of specificity, or a higher prevalence? |
| linear-models-design/linear-model-springs | rewritten | slope and intercept sliders → springs and squared error readout | Can a wrong slope be rescued by moving the intercept alone? |
| linear-models-design/anova-f-ratio | rewritten | separation and noise sliders → F ratio readout | Which raises F more: doubling the separation between groups, or halving the noise? |
| linear-models-design/pseudoreplication-mixed | rewritten | mouse variation and model sliders → false positive rate readout | How alike must cells from one mouse be before ignoring that becomes a serious problem? |
| linear-models-design/confounding-simpson | rewritten | batch adjustment switch → pooled slope is negative, adjusted slope positive | Does the trend you see after pooling the batches agree with the trend inside each one? |
| sampling-pvalues/clt-sampling | rewritten | sample size slider → sampling distribution shape and standard error | How many more samples does it take to halve the spread of the average? |
| sampling-pvalues/pvalues-phacking | rewritten | peek count and z sliders → false positive rate and p-value readouts | How many peeks does it take before a useless drug "works" more than one time in five? |
| sampling-pvalues/sd-sem-ci | rewritten | replicate count and spread sliders → SD and SEM readouts | As you add replicates, which error bar shrinks and which stays put? |
| sampling-pvalues/power-winners-curse | rewritten | group size and effect size sliders → power and inflation readouts | How much is a significant result inflated when power is low, and what makes that fade? |
| survival-causal-bio/kaplan-meier-censoring | rewritten | censor rate and method sliders → curve shape and median bias | Does throwing away censored mice hurt more when more of them are censored? |
| survival-causal-bio/logistic-glm-curve | rewritten | model and slope sliders → line or sigmoid against the 0 to 1 bounds | As the slope gets steeper, what happens to the range of inputs where the outcome is uncertain? |
| survival-causal-bio/bootstrap-permutation | rewritten | resample count slider → distribution smoothness and stability readout | What do more resamples improve, and how can you tell when you have enough? |
| survival-causal-bio/causal-dags-collider | rewritten | graph type and conditioning sliders → which path opens and whether the estimate is biased | In which kind of diagram does controlling for the third variable help, and in which does it harm? |
| crispr-cas9/pam-scan | rewritten | scan position slider → Cas9 releases or anchors along the DNA | Cas9 slides past most of the DNA. What is different about the one place where it holds on? |
| crispr-cas9/r-loop | rewritten | pairing slider → R-loop grows; message names the checkpoint | How much of the guide has to pair before cutting is allowed? |
| crispr-cas9/cleavage | rewritten | cleavage progress slider → intact, nicked and double-cut states | Are both strands cut at the same moment, or is there a state in between? |
| crispr-cas9/repair | rewritten | pathway and progress sliders → random indel or exact sequence outcome | Which repair route gives a predictable edit, and which does not? |
| dna-sequencing/gel-sieving | rewritten | voltage and run time sliders → band positions, smearing and lost bands | What do you give up if you raise the voltage to run the gel faster? |
| dna-sequencing/band-sizing | rewritten | estimated size slider → marker on the log calibration plot | On this scale, does an error of 100 bp look the same for a small band as for a large one? |
| dna-sequencing/sanger-ddntp | rewritten | terminator amount slider → fragment ladder fills or breaks | What goes missing from the ladder with too little terminator, and with too much? |
| dna-sequencing/next-gen-illumina | rewritten | blocker and cycle sliders → cluster signals stay in step or blur | Switch the blocker off. Why can the camera no longer read the sequence? |
| mrna-vaccines/mrna-armor | rewritten | stabilisation slider → immune alarm and exposed ends | Which problem is still left when the mRNA is only partly protected? |
| mrna-vaccines/lnp-shell | rewritten | encapsulation slider → shell closes around the cargo | How much of the shell must be sealed before the cargo is safe in the blood? |
| mrna-vaccines/ph-escape | rewritten | endosome pH slider → lipid charge and escape | At what pH do the lipids start to change charge, and how sharp is the switch? |
| mrna-vaccines/immune-memory | rewritten | antibody binding slider → spike coverage; three message bands | Is partial antibody coverage worth anything, or does it have to block nearly everything? |
| pcr-amplification/denaturation | rewritten | block temperature slider → strands stay, part or are stressed | How narrow is the temperature window that melts DNA without stressing it? |
| pcr-amplification/annealing | kept | annealing temperature slider → primers mis-bind, lock or detach | What would happen to the products if you annealed well below the ideal temperature? |
| pcr-amplification/extension | rewritten | extension temperature slider → enzyme stalls, works or is damaged | Why does the enzyme have a best temperature, instead of simply working faster when hotter? |
| pcr-amplification/amplification | rewritten | cycle count slider → copy number and curve | How many cycles before there is enough DNA to detect, and how much does each extra cycle add? |
| bonding-orbitals/valence | rewritten | outer electron slider → atom model and reactivity message | How many outer electrons does it take before an atom stops looking for more? |
| bonding-orbitals/ionic | rewritten | transfer progress slider → atoms approach and the electron moves across | What has to happen between the atoms before they count as ions? |
| bonding-orbitals/covalent | rewritten | orbital overlap slider → atoms approach and the orbitals merge | What changes as the orbitals go from barely touching to properly overlapping? |
| bonding-orbitals/polarity | rewritten | oxygen pull slider → charge separation and hydrogen bonds | How unequal must the sharing be before water molecules hold on to each other? |
| chemical-equilibrium/dynamic-rates | rewritten | product share slider → forward and reverse rate plot | Away from equilibrium, which reaction is faster, and what happens to that gap as you approach it? |
| chemical-equilibrium/le-chatelier | rewritten | pressure and feed sliders → piston and shift message | Which pushes the reaction further towards ammonia: squeezing, or feeding in more gas? |
| chemical-equilibrium/reaction-quotient | rewritten | quotient slider → position on the free energy curve | Does the system head to the same place whichever side of K you start on? |
| chemical-equilibrium/haber-bosch | rewritten | temperature and pressure sliders → speed, yield and output readouts | Why not simply run the reactor as cold as possible? |
| enzyme-catalysis/energy-hill | rewritten | catalysis slider → barrier height and reaction speed | As you lower the barrier, does the energy of the products change? |
| enzyme-catalysis/induced-fit | rewritten | docking slider → substrate enters and the bond breaks | How far into the active site must the substrate sit before the bond breaks? |
| enzyme-catalysis/michaelis | rewritten | substrate slider → rate plot and percentage of top speed | Compared with reaching half speed, how much more substrate does it take to get close to full speed? |
| enzyme-catalysis/inhibition | rewritten | inhibitor dose slider → active sites blocked; three message bands | Is there a dose of inhibitor low enough to make no practical difference? |
| orbitals-chirality/sigma-bonding | rewritten | orbital phase slider → electron cloud splits and a node appears | As the two orbitals go out of phase, what happens to the electrons between the nuclei? |
| orbitals-chirality/pi-overlap | rewritten | twist angle slider → p orbitals tilt; overlap readout | How far can the bond twist before the π overlap is effectively gone? |
| orbitals-chirality/enantiomers | rewritten | mirror twin rotation slider → twin turns against the original | Is there any rotation at all that makes the mirror twin match? |
| orbitals-chirality/receptor-lock | rewritten | twin and docking sliders → fit or clash in the pocket | Can the wrong twin fit if you push it all the way in? |
| em-induction/flux-loop | rewritten | coil tilt slider → field lines through the coil and flux plot | As you tilt the coil, does the flux fall evenly, or mostly near the end? |
| em-induction/faraday-coil | rewritten | magnet position slider → flux and voltage as the magnet moves | With the magnet held still inside the coil, what voltage do you get, and what has to change to get one? |
| em-induction/lenz-law | rewritten | magnet speed slider → opposing field strength | What happens to the braking as the magnet moves faster, and when it does not move at all? |
| em-induction/em-wave | rewritten | phase offset and speed sliders → E and B waves drift apart | What happens to the wave when the electric and magnetic parts fall out of step? |
| quantum-duality/double-slit | rewritten | electron count slider → dots build into fringes | How many electrons must arrive before you would trust that there is a pattern? |
| quantum-duality/which-path | rewritten | detector on/off → fringes disappear | What changes on the screen when the detector is on, although nothing blocks the electrons? |
| quantum-duality/wavepacket | rewritten | position width slider → wavepacket and momentum plot | What happens to the spread of momentum as you squeeze the position? |
| quantum-duality/tunneling | rewritten | barrier width slider → transmission percentage | Does each equal step in barrier width cut the tunneling by the same factor? |
| thermodynamics-entropy/microstate-entropy | rewritten | partition slider → particles spread into the space | Do the particles spread out all at once, or as fast as you open the way? |
| thermodynamics-entropy/pv-heat-engine | rewritten | compression and heat sliders → PV loop area | Which makes the loop enclose more area: more compression, or more heat? |
| thermodynamics-entropy/carnot-limit | kept | hot and cold temperature sliders → Carnot efficiency readout | Is it better to raise the hot side by 100 K or lower the cold side by 100 K? |
| thermodynamics-entropy/heat-pump-cop | kept | outdoor and indoor temperature sliders → performance readout | What would happen to the advantage in an Arctic winter? |
| waves-optics/wave-types | kept | rigidity liquid/solid → which wave types travel | What would seismometers on the far side record if the whole core were solid? |
| waves-optics/wave-params | kept | amplitude and frequency sliders → wave plot | If the wave speed is fixed by the medium, what must happen to wavelength when you raise the frequency? |
| waves-optics/superposition | rewritten | phase shift slider → summed wave plot | How far out of step must the second wave be for silence, and how forgiving is that? |
| waves-optics/refraction | rewritten | refractive index slider → bend of the ray | As the second material gets denser, which way does the ray bend, and does it bend evenly? |
