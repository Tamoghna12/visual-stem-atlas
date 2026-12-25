import * as THREE from 'three';
import { BASE_COLORS, type BaseLetter, type DnaBase, type RnaBase } from './biology';

const badgeCache = new Map<string, THREE.CanvasTexture>();

function getBadgeTexture(letter: BaseLetter, alert = false): THREE.CanvasTexture {
  const key = `${letter}_${alert ? 'a' : 'n'}`;
  const cached = badgeCache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
    ) as unknown as THREE.CanvasTexture;
    badgeCache.set(key, tex);
    return tex;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.fillStyle = alert ? '#dc2626' : BASE_COLORS[letter];
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 132px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  badgeCache.set(key, tex);
  return tex;
}

function makeLetterSprite(letter: BaseLetter, scale = 0.11, alert = false): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: getBadgeTexture(letter, alert),
    transparent: true,
    depthTest: true,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, scale, 1);
  return s;
}

function isPurine(b: BaseLetter): boolean {
  return b === 'A' || b === 'G';
}

interface HelixRung {
  group: THREE.Group;
  leftBar: THREE.Mesh;
  rightBar: THREE.Mesh | null;
  leftSprite: THREE.Sprite;
  rightSprite: THREE.Sprite | null;
  hBonds: THREE.Group;
  index: number;
  base: DnaBase;
  partner: DnaBase | null;
}

export class DnaHelixActor {
  public readonly group = new THREE.Group();
  private rungs: HelixRung[] = [];
  private leftBackbone: THREE.Mesh | null = null;
  private rightBackbone: THREE.Mesh | null = null;
  private polymerase: THREE.Group;
  private unzip = 0;
  private unzipTo = 0;
  private twist = 0.54;
  private twistTo = 0.54;
  private spin = 0;
  private autoSpin = true;
  private clock = 0;
  private lastCurveSignature = '';

  private backboneMat = new THREE.MeshPhysicalMaterial({
    color: '#e2e8f0',
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  constructor(scene: THREE.Object3D) {
    this.group.name = 'DnaHelixActor';
    this.group.position.set(-1.18, 0.18, 0);
    this.group.visible = false;

    // Translucent Organic RNA Polymerase Enzyme Complex (wraps transcription bubble)
    this.polymerase = new THREE.Group();
    const polyMat = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      roughness: 0.22,
      metalness: 0.02,
      transmission: 0.68,
      thickness: 0.6,
      transparent: true,
      opacity: 0.45,
      clearcoat: 0.8,
    });
    const lobeA = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 32), polyMat);
    lobeA.scale.set(1.15, 0.9, 0.85);
    lobeA.position.set(0.12, 0.08, 0);
    const lobeB = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), polyMat);
    lobeB.position.set(-0.08, -0.14, 0.08);
    this.polymerase.add(lobeA, lobeB);
    this.polymerase.visible = false;
    this.group.add(this.polymerase);

    scene.add(this.group);
  }

  public clear(): void {
    for (const r of this.rungs) this.group.remove(r.group);
    this.rungs = [];
    if (this.leftBackbone) {
      this.group.remove(this.leftBackbone);
      this.leftBackbone.geometry.dispose();
      this.leftBackbone = null;
    }
    if (this.rightBackbone) {
      this.group.remove(this.rightBackbone);
      this.rightBackbone.geometry.dispose();
      this.rightBackbone = null;
    }
    this.lastCurveSignature = '';
  }

  public setSequence(seq: DnaBase[], partners: Array<DnaBase | null>): void {
    this.clear();
    const spacing = 0.19;
    const totalH = (seq.length - 1) * spacing;

    const hBondMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#bae6fd',
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });

    seq.forEach((base, i) => {
      const rungGroup = new THREE.Group();
      rungGroup.position.y = i * spacing - totalH * 0.5;

      // Purines (A, G) are double-ring (longer); Pyrimidines (T, C) are single-ring (shorter)
      const leftLen = isPurine(base) ? 0.17 : 0.125;
      const leftBar = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.032, leftLen, 8, 16),
        new THREE.MeshPhysicalMaterial({
          color: BASE_COLORS[base],
          roughness: 0.22,
          clearcoat: 0.7,
        }),
      );
      leftBar.rotation.z = Math.PI / 2;
      leftBar.castShadow = true;
      rungGroup.add(leftBar);

      const leftSprite = makeLetterSprite(base, 0.095);
      leftSprite.position.set(-0.14, 0, 0.065);
      rungGroup.add(leftSprite);

      // Authentic Hydrogen Bonds: 2 for A-T, 3 for C-G
      const hBonds = new THREE.Group();
      const bondCount = base === 'C' || base === 'G' ? 3 : 2;
      for (let b = 0; b < bondCount; b++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 12), hBondMat.clone());
        dot.position.set(0, (b - (bondCount - 1) / 2) * 0.038, 0);
        hBonds.add(dot);
      }
      rungGroup.add(hBonds);

      let rightBar: THREE.Mesh | null = null;
      let rightSprite: THREE.Sprite | null = null;
      const p = partners[i] ?? null;
      if (p) {
        const rLen = isPurine(p) ? 0.17 : 0.125;
        rightBar = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.032, rLen, 8, 16),
          new THREE.MeshPhysicalMaterial({
            color: BASE_COLORS[p],
            roughness: 0.22,
            clearcoat: 0.7,
          }),
        );
        rightBar.rotation.z = Math.PI / 2;
        rightBar.castShadow = true;
        rungGroup.add(rightBar);

        rightSprite = makeLetterSprite(p, 0.095);
        rightSprite.position.set(0.14, 0, 0.065);
        rungGroup.add(rightSprite);
      } else {
        hBonds.visible = false;
      }

      this.group.add(rungGroup);
      this.rungs.push({
        group: rungGroup,
        leftBar,
        rightBar,
        leftSprite,
        rightSprite,
        hBonds,
        index: i,
        base,
        partner: p,
      });
    });

    this.rebuildBackbones();
  }

  public setPartnerAt(index: number, partner: DnaBase): void {
    const rung = this.rungs[index];
    if (!rung) return;
    if (rung.rightBar) rung.group.remove(rung.rightBar);
    if (rung.rightSprite) rung.group.remove(rung.rightSprite);

    const rLen = isPurine(partner) ? 0.17 : 0.125;
    const rightBar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, rLen, 8, 16),
      new THREE.MeshPhysicalMaterial({
        color: BASE_COLORS[partner],
        roughness: 0.22,
        clearcoat: 0.7,
      }),
    );
    rightBar.rotation.z = Math.PI / 2;
    rightBar.scale.setScalar(0.01);
    rightBar.castShadow = true;
    rung.group.add(rightBar);

    const rightSprite = makeLetterSprite(partner, 0.095);
    rightSprite.position.set(0.14, 0, 0.065);
    rung.group.add(rightSprite);

    rung.rightBar = rightBar;
    rung.rightSprite = rightSprite;
    rung.partner = partner;
    rung.hBonds.visible = true;
  }

  public setUnzip(amt: number): void {
    this.unzipTo = amt;
  }

  public setTwist(amt: number, autoSpin = true): void {
    this.twistTo = amt;
    this.autoSpin = autoSpin;
  }

  public showPolymerase(visible: boolean): void {
    this.polymerase.visible = visible;
  }

  public show(visible: boolean): void {
    this.group.visible = visible;
  }

  private rebuildBackbones(): void {
    if (this.rungs.length < 2) return;
    const leftPts: THREE.Vector3[] = [];
    const rightPts: THREE.Vector3[] = [];
    const radius = 0.27 + this.unzip * 0.22;

    for (const r of this.rungs) {
      const ang = this.spin + r.index * this.twist;
      const y = r.group.position.y;
      leftPts.push(new THREE.Vector3(-Math.cos(ang) * radius, y, Math.sin(ang) * radius));
      rightPts.push(new THREE.Vector3(Math.cos(ang) * radius, y, -Math.sin(ang) * radius));
    }

    const leftCurve = new THREE.CatmullRomCurve3(leftPts);
    const rightCurve = new THREE.CatmullRomCurve3(rightPts);

    if (this.leftBackbone) {
      this.leftBackbone.geometry.dispose();
      this.leftBackbone.geometry = new THREE.TubeGeometry(leftCurve, 44, 0.036, 12, false);
    } else {
      this.leftBackbone = new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 44, 0.036, 12, false), this.backboneMat);
      this.leftBackbone.castShadow = true;
      this.group.add(this.leftBackbone);
    }

    if (this.rightBackbone) {
      this.rightBackbone.geometry.dispose();
      this.rightBackbone.geometry = new THREE.TubeGeometry(rightCurve, 44, 0.036, 12, false);
    } else {
      this.rightBackbone = new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 44, 0.036, 12, false), this.backboneMat);
      this.rightBackbone.castShadow = true;
      this.group.add(this.rightBackbone);
    }
  }

  public getBounds(): THREE.Vector3[] {
    const p = this.group.position;
    return [
      new THREE.Vector3(p.x - 0.58, p.y - 0.85, p.z - 0.45),
      new THREE.Vector3(p.x + 0.58, p.y + 0.85, p.z + 0.45),
    ];
  }

  public update(dt: number): void {
    if (!this.group.visible) return;
    this.clock += dt;

    const k = 1 - Math.exp(-dt * 4.5);
    this.unzip += (this.unzipTo - this.unzip) * k;
    this.twist += (this.twistTo - this.twist) * k;

    if (this.autoSpin) {
      this.spin += dt * 0.45;
    } else {
      // Smoothly align facing camera
      const targetSpin = Math.round(this.spin / (Math.PI * 2)) * Math.PI * 2;
      this.spin += (targetSpin - this.spin) * (1 - Math.exp(-dt * 4));
    }

    const barOffset = 0.125 + this.unzip * 0.21;
    for (const r of this.rungs) {
      r.group.rotation.y = this.spin + r.index * this.twist;
      r.leftBar.position.x = -barOffset;
      r.leftSprite.position.x = -barOffset;
      if (r.rightBar && r.rightSprite) {
        r.rightBar.position.x = barOffset;
        r.rightSprite.position.x = barOffset;
        if (r.rightBar.scale.x < 1) {
          const s = Math.min(1, r.rightBar.scale.x + dt * 5.5);
          r.rightBar.scale.setScalar(s);
        }
      }
      r.hBonds.scale.setScalar(Math.max(0.01, 1 - this.unzip * 0.92));
    }

    const sig = `${this.spin.toFixed(2)}_${this.unzip.toFixed(3)}_${this.twist.toFixed(3)}`;
    if (sig !== this.lastCurveSignature) {
      this.lastCurveSignature = sig;
      this.rebuildBackbones();
    }

    if (this.polymerase.visible) {
      this.polymerase.position.y = Math.sin(this.clock * 1.4) * 0.08;
      this.polymerase.rotation.y = Math.sin(this.clock * 0.7) * 0.2;
    }
  }
}

interface RnaNode {
  group: THREE.Group;
  bar: THREE.Mesh;
  sprite: THREE.Sprite;
  letter: RnaBase;
  isIntron: boolean;
  splicedOut: boolean;
  targetX: number;
  targetY: number;
}

export class MrnaStrandActor {
  public readonly group = new THREE.Group();
  private backbone: THREE.Mesh | null = null;
  private nodes: RnaNode[] = [];
  private codonHalo: THREE.Mesh;
  private haloX = -0.6;
  private haloTargetX = -0.6;
  private clock = 0;

  private backboneMat = new THREE.MeshPhysicalMaterial({
    color: '#0e7490',
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.85,
  });

  constructor(scene: THREE.Object3D) {
    this.group.name = 'MrnaStrandActor';
    this.group.position.set(0.18, 0.06, 0);
    this.group.visible = false;

    // Translucent cyan optical caliper ring highlighting active 3-base codon
    this.codonHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.016, 16, 48),
      new THREE.MeshStandardMaterial({
        color: '#0ea5e9',
        emissive: '#0284c7',
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
    );
    this.codonHalo.scale.set(1.25, 0.88, 1);
    this.codonHalo.visible = false;
    this.group.add(this.codonHalo);

    scene.add(this.group);
  }

  public clear(): void {
    for (const n of this.nodes) this.group.remove(n.group);
    this.nodes = [];
    if (this.backbone) {
      this.group.remove(this.backbone);
      this.backbone.geometry.dispose();
      this.backbone = null;
    }
    this.codonHalo.visible = false;
  }

  public setSequence(seq: RnaBase[], intronIndices: number[] = []): void {
    this.clear();
    const intronSet = new Set(intronIndices);
    const spacing = 0.185;
    const startX = -((seq.length - 1) * spacing) * 0.5;

    seq.forEach((letter, i) => {
      const isIntron = intronSet.has(i);
      this.spawnNode(letter, startX + i * spacing, isIntron);
    });
  }

  public appendBase(letter: RnaBase): void {
    const spacing = 0.185;
    const tx = -0.65 + this.nodes.length * spacing;
    this.spawnNode(letter, tx, false);
  }

  private spawnNode(letter: RnaBase, tx: number, isIntron: boolean): void {
    const g = new THREE.Group();
    g.position.set(tx, 0, 0);
    g.scale.setScalar(0.01);

    const bar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, isPurine(letter) ? 0.14 : 0.1, 8, 16),
      new THREE.MeshPhysicalMaterial({
        color: isIntron ? '#dc2626' : BASE_COLORS[letter],
        roughness: 0.22,
        clearcoat: 0.75,
      }),
    );
    bar.position.y = 0.09;
    bar.castShadow = true;
    g.add(bar);

    const sprite = makeLetterSprite(letter, 0.1, isIntron);
    sprite.position.set(0, 0.21, 0.04);
    g.add(sprite);

    this.group.add(g);
    this.nodes.push({
      group: g,
      bar,
      sprite,
      letter,
      isIntron,
      splicedOut: false,
      targetX: tx,
      targetY: 0,
    });
  }

  public spliceIntrons(): void {
    const exons = this.nodes.filter((n) => !n.isIntron);
    const spacing = 0.185;
    const startX = -((exons.length - 1) * spacing) * 0.5;
    let exIdx = 0;

    for (const n of this.nodes) {
      if (n.isIntron) {
        n.splicedOut = true;
        n.targetY = 0.75; // floats upward in lariat arc
      } else {
        n.targetX = startX + exIdx * spacing;
        exIdx += 1;
      }
    }
  }

  public highlightCodon(codonIndex: number | null): void {
    if (codonIndex === null) {
      this.codonHalo.visible = false;
      return;
    }
    const active = this.nodes.filter((n) => !n.splicedOut);
    const mid = active[codonIndex * 3 + 1];
    if (!mid) {
      this.codonHalo.visible = false;
      return;
    }
    this.codonHalo.visible = true;
    this.haloTargetX = mid.targetX;
  }

  public mutateBase(index: number, newLetter: RnaBase): void {
    const active = this.nodes.filter((n) => !n.splicedOut);
    const node = active[index];
    if (!node) return;
    node.letter = newLetter;
    (node.bar.material as THREE.MeshPhysicalMaterial).color.set('#dc2626');
    (node.sprite.material as THREE.SpriteMaterial).map = getBadgeTexture(newLetter, true);
    node.group.scale.setScalar(1.42);
  }

  public show(visible: boolean): void {
    this.group.visible = visible;
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.05, -0.32, -0.35),
      new THREE.Vector3(1.38, 0.55, 0.35),
    ];
  }

  public update(dt: number): void {
    if (!this.group.visible) return;
    this.clock += dt;
    const k = 1 - Math.exp(-dt * 5.5);

    this.haloX += (this.haloTargetX - this.haloX) * k;
    this.codonHalo.position.set(this.haloX, 0.1 + Math.sin(this.clock * 2.2) * 0.025, 0);

    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const waveY = Math.sin(this.clock * 1.8 + n.targetX * 2.6) * 0.032;
      n.group.position.x += (n.targetX - n.group.position.x) * k;
      n.group.position.y += (n.targetY + (n.splicedOut ? 0 : waveY) - n.group.position.y) * k;

      if (n.splicedOut) {
        n.group.rotation.z += dt * 2.4;
        const s = Math.max(0.001, n.group.scale.x * Math.exp(-dt * 2.6));
        n.group.scale.setScalar(s);
        if (s < 0.02) n.group.visible = false;
      } else {
        const s = n.group.scale.x + (1 - n.group.scale.x) * (1 - Math.exp(-dt * 8));
        n.group.scale.setScalar(s);
        curvePts.push(n.group.position.clone());
      }
    }

    if (curvePts.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const geo = new THREE.TubeGeometry(curve, Math.max(12, curvePts.length * 6), 0.024, 10, false);
      if (this.backbone) {
        this.backbone.geometry.dispose();
        this.backbone.geometry = geo;
      } else {
        this.backbone = new THREE.Mesh(geo, this.backboneMat);
        this.backbone.castShadow = true;
        this.group.add(this.backbone);
      }
    }
  }
}

export type ProteinState = 'linear' | 'folded' | 'misfolded';

interface ResidueNode {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export class RibosomeAndProteinActor {
  public readonly ribosome = new THREE.Group();
  public readonly proteinGroup = new THREE.Group();
  private trna = new THREE.Group();
  private trnaAminoMesh: THREE.Mesh;
  private peptideTube: THREE.Mesh | null = null;
  private residues: ResidueNode[] = [];
  private substrate: THREE.Mesh;

  private riboX = 0.85;
  private riboTargetX = 0.85;
  private trnaT = 1;
  private state: ProteinState = 'linear';
  private clock = 0;

  private tubeMat = new THREE.MeshPhysicalMaterial({
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 0.9,
  });

  constructor(scene: THREE.Object3D) {
    // 1. Two-Subunit Ribosome (60S Large + 40S Small Translucent Organic Lobes)
    const largeMat = new THREE.MeshPhysicalMaterial({
      color: '#cbd5e1',
      roughness: 0.28,
      transmission: 0.52,
      thickness: 0.9,
      transparent: true,
      opacity: 0.68,
      clearcoat: 0.7,
    });
    const smallMat = new THREE.MeshPhysicalMaterial({
      color: '#94a3b8',
      roughness: 0.3,
      transmission: 0.45,
      thickness: 0.6,
      transparent: true,
      opacity: 0.72,
    });

    const sub60S = new THREE.Mesh(new THREE.SphereGeometry(0.36, 36, 36), largeMat);
    sub60S.scale.set(1.22, 0.86, 0.9);
    sub60S.position.set(0, 0.24, -0.04);
    sub60S.castShadow = true;

    const sub40S = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 32), smallMat);
    sub40S.scale.set(1.3, 0.62, 0.88);
    sub40S.position.set(0, -0.14, -0.02);
    sub40S.castShadow = true;

    this.ribosome.add(sub60S, sub40S);
    this.ribosome.position.set(this.riboX, 0.08, 0);
    this.ribosome.visible = false;
    scene.add(this.ribosome);

    // 2. Sculpted L-Shaped tRNA Cloverleaf Carrier
    const trnaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, 0),
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0.08, 0.14, 0),
      new THREE.Vector3(0.22, 0.18, 0),
    ]);
    const trnaStem = new THREE.Mesh(
      new THREE.TubeGeometry(trnaCurve, 24, 0.028, 12, false),
      new THREE.MeshPhysicalMaterial({ color: '#0e7490', roughness: 0.25, clearcoat: 0.8 }),
    );
    this.trnaAminoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: '#f59e0b', roughness: 0.15, clearcoat: 0.9 }),
    );
    this.trnaAminoMesh.position.set(0.24, 0.2, 0);
    this.trna.add(trnaStem, this.trnaAminoMesh);
    this.trna.visible = false;
    scene.add(this.trna);

    // 3. Polypeptide / Folding Protein Group + Golden Substrate
    this.proteinGroup.position.set(0.85, 0.56, 0);
    this.proteinGroup.visible = false;

    this.substrate = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.095, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#f59e0b',
        emissive: '#b45309',
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.65,
        clearcoat: 1,
      }),
    );
    this.substrate.position.set(0.42, 0.4, 0.1);
    this.substrate.visible = false;
    this.proteinGroup.add(this.substrate);

    scene.add(this.proteinGroup);
  }

  public clearProtein(): void {
    for (const r of this.residues) this.proteinGroup.remove(r.mesh);
    this.residues = [];
    if (this.peptideTube) {
      this.proteinGroup.remove(this.peptideTube);
      this.peptideTube.geometry.dispose();
      this.peptideTube = null;
    }
    this.state = 'linear';
    this.substrate.visible = false;
    this.trna.visible = false;
  }

  public showRibosome(visible: boolean): void {
    this.ribosome.visible = visible;
  }

  public showProtein(visible: boolean): void {
    this.proteinGroup.visible = visible;
    if (!visible) this.trna.visible = false;
  }

  public setRibosomeX(x: number): void {
    this.riboTargetX = x;
  }

  public addAminoAcid(colorHex: string, withTrna = true): void {
    if (withTrna) {
      this.trnaT = 0;
      this.trna.visible = true;
      (this.trnaAminoMesh.material as THREE.MeshPhysicalMaterial).color.set(colorHex);
    }

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 28, 28),
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness: 0.14,
        metalness: 0.04,
        transmission: 0.35,
        transparent: true,
        opacity: 0.9,
        clearcoat: 0.9,
      }),
    );
    mesh.castShadow = true;
    mesh.scale.setScalar(0.01);
    const idx = this.residues.length;
    const initPos = new THREE.Vector3(0, idx * 0.13, 0);
    mesh.position.copy(initPos);
    this.proteinGroup.add(mesh);
    this.residues.push({ mesh, pos: initPos.clone(), target: initPos.clone() });
    this.recomputeFoldTargets();
  }

  public setProteinState(next: ProteinState, showSubstrate = false): void {
    this.state = next;
    this.substrate.visible = showSubstrate;
    this.recomputeFoldTargets();
  }

  private recomputeFoldTargets(): void {
    const n = this.residues.length;
    this.residues.forEach((r, i) => {
      if (this.state === 'linear') {
        r.target.set(Math.sin(i * 0.65) * 0.07, i * 0.135, Math.cos(i * 0.5) * 0.05);
      } else if (this.state === 'folded') {
        // Biologically inspired C-shaped alpha-helical enzyme pocket cradling (0, 0.34, 0)
        const angle = (i / Math.max(1, n - 1)) * Math.PI * 1.55 - Math.PI * 0.78;
        const rad = 0.24;
        r.target.set(
          Math.cos(angle) * rad,
          0.34 + Math.sin(angle) * rad,
          Math.sin(i * 1.35) * 0.09,
        );
      } else {
        // Strained hydrophobic collapse / misfolded aggregate that blocks the binding cleft
        const angle = i * 2.05;
        r.target.set(
          Math.cos(angle) * 0.12 + (i % 2 === 0 ? -0.09 : 0.09),
          0.22 + i * 0.075,
          Math.sin(angle) * 0.15,
        );
      }
    });
  }

  public getBounds(): THREE.Vector3[] {
    const p = this.proteinGroup.position;
    return [
      new THREE.Vector3(p.x - 0.52, -0.25, -0.45),
      new THREE.Vector3(p.x + 0.58, p.y + 0.78, 0.45),
    ];
  }

  public update(dt: number): void {
    this.clock += dt;
    const k = 1 - Math.exp(-dt * 4.5);

    // Smooth ribosome translocation + gentle breathing
    this.riboX += (this.riboTargetX - this.riboX) * k;
    this.ribosome.position.x = this.riboX;
    this.ribosome.rotation.z = Math.sin(this.clock * 1.5) * 0.025;
    this.proteinGroup.position.x = this.riboX;

    // Fluid tRNA delivery arc into ribosome A-site
    if (this.trnaT < 1) {
      this.trnaT = Math.min(1, this.trnaT + dt * 1.65);
      const t = this.trnaT;
      const ease = t * t * (3 - 2 * t);
      const start = new THREE.Vector3(this.riboX + 0.55, 1.15, 0.35);
      const end = new THREE.Vector3(this.riboX + 0.06, 0.38, 0.02);
      this.trna.position.lerpVectors(start, end, ease);
      this.trna.position.y += Math.sin(ease * Math.PI) * 0.18;
      this.trna.rotation.z = (1 - ease) * -0.5;
      if (this.trnaT >= 1) this.trna.visible = false;
    }

    // Continuous smooth polypeptide ribbon & side-chain residues
    if (this.proteinGroup.visible && this.residues.length > 0) {
      const pts: THREE.Vector3[] = [];
      this.residues.forEach((r, i) => {
        r.pos.lerp(r.target, k);
        const bob = Math.sin(this.clock * 1.7 + i * 0.7) * 0.012;
        r.mesh.position.set(r.pos.x, r.pos.y + bob, r.pos.z);
        const s = r.mesh.scale.x + (1 - r.mesh.scale.x) * (1 - Math.exp(-dt * 8));
        r.mesh.scale.setScalar(s);
        pts.push(r.mesh.position.clone());
      });

      if (pts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, Math.max(18, pts.length * 8), 0.028, 12, false);
        if (this.peptideTube) {
          this.peptideTube.geometry.dispose();
          this.peptideTube.geometry = geo;
        } else {
          this.peptideTube = new THREE.Mesh(geo, this.tubeMat);
          this.peptideTube.castShadow = true;
          this.proteinGroup.add(this.peptideTube);
        }
      }

      if (this.substrate.visible) {
        this.substrate.rotation.y += dt * 0.9;
        this.substrate.rotation.x += dt * 0.45;
        const subTarget =
          this.state === 'folded'
            ? new THREE.Vector3(0.01, 0.34, 0.02)
            : new THREE.Vector3(0.45 + Math.sin(this.clock * 3.2) * 0.04, 0.46, 0.16);
        this.substrate.position.lerp(subTarget, k);
      }
    }
  }
}
