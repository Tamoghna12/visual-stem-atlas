import * as THREE from 'three';
import type { SubjectId } from '../chapters/types';
import type { ShotDefinition } from '../core/cameraRig';
import type { ProgressTracker } from '../core/progress';
import { disposeObject3D } from '../kit/stageStudio';
import { CHAPTER_GUIDES } from '../registry/curriculumIndex';

const _tmpScale = new THREE.Vector3();
import {
  ATLAS_CAUSAL_BRIDGES,
  ATLAS_CLUSTERS,
  DISCIPLINE_PILLARS,
  getClusterByChapterId,
  getNodesForChapter,
  type AtlasCluster,
  type ConstellationEdge,
  type ConstellationNode,
} from './constellationData';

export interface PickHit {
  kind: 'cluster' | 'node' | 'edge';
  id: string;
}

interface ClusterVisual {
  data: AtlasCluster;
  group: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Mesh;
  progressRing: THREE.Mesh;
  reviewRing: THREE.Mesh;
  color: THREE.Color;
  basePos: THREE.Vector3;
  doneRatio: number;
  reviewDue: boolean;
  phase: number;
}

interface EpisodeStarVisual {
  data: ConstellationNode;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  basePos: THREE.Vector3;
  done: boolean;
  phase: number;
}

interface BridgeVisual {
  data: ConstellationEdge;
  tube: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  pulse: THREE.Mesh;
  speed: number;
  offset: number;
  energized: boolean;
}

/**
 * Two-Level Semantic-Zoom 3D Atlas:
 * - Level 1 (Overview): Renders 27 lightweight Chapter Clusters (8 discipline columns × 4 tiers)
 *   + curated cross-subject Causal Bridges + amber spaced-review pulse rings.
 * - Level 2 (Zoomed Chapter): Lazily mounts only the zoomed chapter's 4–6 orbital Episode Stars.
 */
export class ConstellationStage {
  public readonly root = new THREE.Group();
  private clusterMap = new Map<string, ClusterVisual>();
  private orbitalGroup = new THREE.Group();
  private orbitalNodes = new Map<string, EpisodeStarVisual>();
  private zoomedChapterId: string | null = null;

  private bridgeGroup = new THREE.Group();
  private bridges: BridgeVisual[] = [];
  private starField: THREE.Points;
  private raycaster = new THREE.Raycaster();
  private pointerVec = new THREE.Vector2();

  private selectedId: string | null = null;
  private hoveredId: string | null = null;
  private clock = 0;

  private prevBg: THREE.Color | THREE.Texture | null;
  private prevFog: THREE.Scene['fog'];

  constructor(private scene: THREE.Scene, private progress: ProgressTracker) {
    this.root.name = 'AtlasStageRoot';
    this.prevBg = scene.background;
    this.prevFog = scene.fog;

    const bgColor = new THREE.Color('#ebf2f5');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#ebf2f5', 0.018);

    const ambient = new THREE.AmbientLight('#ffffff', 1.15);
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.1);
    keyLight.position.set(4, 8, 10);
    const rimLight = new THREE.PointLight('#bae6fd', 10, 30, 1.2);
    rimLight.position.set(-7, -3, -5);
    this.root.add(ambient, keyLight, rimLight);

    // Subtle architectural studio dust points
    const starCount = 160;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const cTmp = new THREE.Color('#94a3b8');
    for (let i = 0; i < starCount; i++) {
      const r = 10 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.055,
        vertexColors: true,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    );
    this.root.add(this.starField);

    // Vertical discipline pillar spines (Foundations -> Systems)
    for (const pillar of DISCIPLINE_PILLARS) {
      const colChapters = ATLAS_CLUSTERS.filter((c) => c.subject === pillar.subject);
      if (colChapters.length >= 2) {
        const pts = colChapters.map((c) => new THREE.Vector3(...c.center));
        const spine = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.022, 8, false),
          new THREE.MeshBasicMaterial({ color: pillar.color, transparent: true, opacity: 0.42 }),
        );
        this.root.add(spine);
      }
    }

    // Level 1: Build the 27 lightweight Chapter Clusters
    const coreGeo = new THREE.SphereGeometry(0.26, 22, 22);
    const haloGeo = new THREE.SphereGeometry(0.42, 16, 16);
    const progRingGeo = new THREE.TorusGeometry(0.36, 0.022, 12, 42);
    const reviewRingGeo = new THREE.TorusGeometry(0.47, 0.018, 10, 42);

    ATLAS_CLUSTERS.forEach((cl, idx) => {
      const col = new THREE.Color(cl.color);
      const g = new THREE.Group();
      const basePos = new THREE.Vector3(...cl.center);
      g.position.copy(basePos);

      const core = new THREE.Mesh(
        coreGeo,
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.18,
          roughness: 0.28,
          metalness: 0.08,
        }),
      );
      core.userData = { kind: 'cluster', id: cl.chapterId } satisfies PickHit;

      const halo = new THREE.Mesh(
        haloGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        }),
      );

      const progressRing = new THREE.Mesh(
        progRingGeo,
        new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.42 }),
      );
      progressRing.rotation.x = Math.PI * 0.35;

      const reviewRing = new THREE.Mesh(
        reviewRingGeo,
        new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0 }),
      );
      reviewRing.rotation.x = Math.PI * 0.5;
      reviewRing.visible = false;

      g.add(core, halo, progressRing, reviewRing);
      this.root.add(g);

      this.clusterMap.set(cl.chapterId, {
        data: cl,
        group: g,
        core,
        halo,
        progressRing,
        reviewRing,
        color: col,
        basePos,
        doneRatio: 0,
        reviewDue: false,
        phase: idx * 0.52,
      });
    });

    // Cross-subject Causal Bridges linking Chapter Clusters
    this.root.add(this.bridgeGroup);
    const pulseGeo = new THREE.SphereGeometry(0.052, 10, 10);

    ATLAS_CAUSAL_BRIDGES.forEach((edge, i) => {
      const a = this.clusterMap.get(edge.fromChapterId);
      const b = this.clusterMap.get(edge.toChapterId);
      if (!a || !b) return;

      const mid = a.basePos.clone().lerp(b.basePos, 0.5);
      mid.y += 0.38;
      mid.z += (i % 2 === 0 ? 1 : -1) * 0.55;
      const curve = new THREE.CatmullRomCurve3([a.basePos, mid, b.basePos]);

      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, 0.022, 8, false),
        new THREE.MeshBasicMaterial({ color: '#64748b', transparent: true, opacity: 0.36 }),
      );
      tube.userData = { kind: 'edge', id: edge.id } satisfies PickHit;

      const pulse = new THREE.Mesh(
        pulseGeo,
        new THREE.MeshBasicMaterial({
          color: '#0f202e',
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        }),
      );

      this.bridgeGroup.add(tube, pulse);
      this.bridges.push({
        data: edge,
        tube,
        curve,
        pulse,
        speed: 0.14 + (i % 3) * 0.035,
        offset: (i * 0.31) % 1,
        energized: false,
      });
    });

    this.root.add(this.orbitalGroup);
    this.refreshMastery(progress);
    scene.add(this.root);
  }

  /** Level 2 semantic zoom: lazily create orbital episode stars for the active chapter */
  public zoomIntoChapter(chapterId: string | null): ShotDefinition {
    if (this.zoomedChapterId === chapterId) {
      return chapterId ? this.getChapterZoomShot(chapterId) : this.getOverviewShot();
    }

    // Dispose prior orbital stars
    disposeObject3D(this.orbitalGroup);
    this.orbitalGroup.clear();
    this.orbitalNodes.clear();
    this.zoomedChapterId = chapterId;

    if (!chapterId) {
      return this.getOverviewShot();
    }

    const cl = getClusterByChapterId(chapterId);
    if (!cl) return this.getOverviewShot();

    // Subtle orbital track ring around the zoomed chapter
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(cl.ringRadius, 0.012, 10, 56),
      new THREE.MeshBasicMaterial({ color: cl.color, transparent: true, opacity: 0.34 }),
    );
    track.position.set(...cl.center);
    track.rotation.x = Math.PI * 0.34;
    this.orbitalGroup.add(track);

    const nodes = getNodesForChapter(chapterId);
    const starGeo = new THREE.SphereGeometry(0.145, 20, 20);
    const ringGeo = new THREE.TorusGeometry(0.21, 0.014, 10, 32);
    const col = new THREE.Color(cl.color);

    nodes.forEach((n, idx) => {
      const done = this.progress.isCompleted(n.chapterId, n.episodeId);
      const g = new THREE.Group();
      const basePos = new THREE.Vector3(...n.pos);
      g.position.copy(basePos);

      const core = new THREE.Mesh(
        starGeo,
        new THREE.MeshStandardMaterial({
          color: done ? '#34d399' : col,
          emissive: done ? '#10b981' : col,
          emissiveIntensity: done ? 1.1 : 0.85,
          roughness: 0.22,
        }),
      );
      core.userData = { kind: 'node', id: n.id } satisfies PickHit;

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: done ? '#34d399' : '#e2e8f0', transparent: true, opacity: done ? 0.9 : 0.35 }),
      );
      ring.rotation.x = Math.PI * 0.35;

      g.add(core, ring);
      this.orbitalGroup.add(g);
      this.orbitalNodes.set(n.id, {
        data: n,
        group: g,
        core,
        ring,
        basePos,
        done,
        phase: idx * 0.7,
      });
    });

    return this.getChapterZoomShot(chapterId);
  }

  public getZoomedChapterId(): string | null {
    return this.zoomedChapterId;
  }

  public refreshMastery(progress: ProgressTracker, dueChapterIds?: Set<string>): void {
    this.progress = progress;
    for (const cv of this.clusterMap.values()) {
      const guide = CHAPTER_GUIDES[cv.data.chapterId];
      const eps = guide?.episodes.map((e) => e.episodeId) ?? [];
      const doneCount = progress.getChapterCompletedCount(cv.data.chapterId, eps);
      cv.doneRatio = eps.length > 0 ? doneCount / eps.length : 0;
      const ringMat = cv.progressRing.material as THREE.MeshBasicMaterial;
      if (cv.doneRatio >= 1) {
        ringMat.color.set('#059669');
        ringMat.opacity = 0.88;
      } else if (cv.doneRatio > 0) {
        ringMat.color.set('#0e7490');
        ringMat.opacity = 0.74;
      } else {
        ringMat.color.set('#94a3b8');
        ringMat.opacity = 0.4;
      }

      if (dueChapterIds) {
        cv.reviewDue = dueChapterIds.has(cv.data.chapterId);
        cv.reviewRing.visible = cv.reviewDue;
      }
    }

    for (const nv of this.orbitalNodes.values()) {
      nv.done = progress.isCompleted(nv.data.chapterId, nv.data.episodeId);
      const ringMat = nv.ring.material as THREE.MeshBasicMaterial;
      ringMat.color.set(nv.done ? '#34d399' : '#e2e8f0');
      ringMat.opacity = nv.done ? 0.9 : 0.35;
    }

    for (const bv of this.bridges) {
      const fromDone = (this.clusterMap.get(bv.data.fromChapterId)?.doneRatio ?? 0) > 0;
      const toDone = (this.clusterMap.get(bv.data.toChapterId)?.doneRatio ?? 0) > 0;
      bv.energized = fromDone || toDone;
      const mat = bv.tube.material as THREE.MeshBasicMaterial;
      if (fromDone && toDone) {
        mat.color.set('#34d399');
        mat.opacity = 0.78;
      } else if (bv.energized) {
        mat.color.set('#38bdf8');
        mat.opacity = 0.56;
      } else {
        mat.color.set('#94a3b8');
        mat.opacity = 0.26;
      }
    }
  }

  public setBridgesVisible(visible: boolean): void {
    this.bridgeGroup.visible = visible;
  }

  public setSelected(id: string | null): void {
    this.selectedId = id;
  }

  public setHovered(id: string | null): void {
    this.hoveredId = id;
  }

  public getClusterWorldPos(chapterId: string): THREE.Vector3 | null {
    const cv = this.clusterMap.get(chapterId);
    return cv ? cv.group.position.clone() : null;
  }

  public getNodeWorldPos(nodeId: string): THREE.Vector3 | null {
    const nv = this.orbitalNodes.get(nodeId);
    return nv ? nv.group.position.clone() : null;
  }

  public getBridgeMidPos(edgeId: string): THREE.Vector3 | null {
    const bv = this.bridges.find((b) => b.data.id === edgeId);
    return bv ? bv.curve.getPoint(0.5) : null;
  }

  public pick(ndcX: number, ndcY: number, camera: THREE.PerspectiveCamera): PickHit | null {
    this.pointerVec.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerVec, camera);

    const targets: THREE.Object3D[] = [];
    for (const nv of this.orbitalNodes.values()) targets.push(nv.core);
    for (const cv of this.clusterMap.values()) targets.push(cv.core);
    if (this.bridgeGroup.visible) {
      for (const bv of this.bridges) targets.push(bv.tube);
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;
    const nodeHit = hits.find((h) => (h.object.userData as PickHit).kind === 'node');
    const clusterHit = hits.find((h) => (h.object.userData as PickHit).kind === 'cluster');
    return ((nodeHit ?? clusterHit ?? hits[0]).object.userData as PickHit) ?? null;
  }

  public getOverviewShot(): ShotDefinition {
    const isWide = typeof window !== 'undefined' && window.innerWidth > 900;
    return {
      target: new THREE.Vector3(isWide ? 0.9 : 0, 0.2, 0.1),
      dir: new THREE.Vector3(0.04, 0.22, 0.97).normalize(),
      pts: [
        new THREE.Vector3(-8.3, -2.1, -0.8),
        new THREE.Vector3(8.3, 2.5, 1.2),
      ],
      margin: isWide
        ? { l: 0.22, r: 0.3, t: 0.16, b: 0.12 }
        : { l: 0.06, r: 0.06, t: 0.16, b: 0.34 },
      pad: isWide ? 1.32 : 1.18,
    };
  }

  public getClusterShot(subject: SubjectId): ShotDefinition {
    const pillar = DISCIPLINE_PILLARS.find((p) => p.subject === subject);
    if (!pillar) return this.getOverviewShot();
    const isWide = typeof window !== 'undefined' && window.innerWidth > 900;
    return {
      target: new THREE.Vector3(pillar.x, 0.15, 0.2),
      dir: new THREE.Vector3(0.1, 0.22, 0.97).normalize(),
      pts: [
        new THREE.Vector3(pillar.x - 1.5, -2.1, -0.8),
        new THREE.Vector3(pillar.x + 1.5, 2.4, 1.2),
      ],
      margin: isWide
        ? { l: 0.21, r: 0.29, t: 0.16, b: 0.12 }
        : { l: 0.08, r: 0.08, t: 0.16, b: 0.36 },
      pad: 1.12,
    };
  }

  public getChapterZoomShot(chapterId: string): ShotDefinition {
    const cl = getClusterByChapterId(chapterId);
    if (!cl) return this.getOverviewShot();
    const [x, y, z] = cl.center;
    const r = cl.ringRadius + 0.35;
    const isWide = typeof window !== 'undefined' && window.innerWidth > 900;
    return {
      target: new THREE.Vector3(x, y, z),
      dir: new THREE.Vector3(0.12, 0.26, 0.96).normalize(),
      pts: [
        new THREE.Vector3(x - r, y - r * 0.8, z - 0.7),
        new THREE.Vector3(x + r, y + r * 0.8, z + 0.7),
      ],
      margin: isWide
        ? { l: 0.21, r: 0.3, t: 0.16, b: 0.12 }
        : { l: 0.08, r: 0.08, t: 0.16, b: 0.36 },
      pad: 1.14,
    };
  }

  public update(dt: number): void {
    this.clock += dt;
    this.starField.rotation.y = this.clock * 0.007;
    const k = Math.min(1, dt * 8);

    for (const cv of this.clusterMap.values()) {
      const isZoomed = cv.data.chapterId === this.zoomedChapterId;
      const isSel = cv.data.chapterId === this.selectedId;
      const isHov = cv.data.chapterId === this.hoveredId;
      cv.group.position.y = cv.basePos.y + Math.sin(this.clock * 1.1 + cv.phase) * 0.04;
      cv.progressRing.rotation.z += dt * (cv.doneRatio > 0 ? 0.65 : 0.2);

      const targetScale = isZoomed ? 1.32 : isSel ? 1.26 : isHov ? 1.18 : 1.0;
      _tmpScale.setScalar(targetScale);
      cv.core.scale.lerp(_tmpScale, k);
      _tmpScale.setScalar(targetScale * 1.12);
      cv.halo.scale.lerp(_tmpScale, k);
      (cv.core.material as THREE.MeshStandardMaterial).emissiveIntensity =
        isZoomed || isSel ? 0.5 : isHov ? 0.35 : 0.18;

      if (cv.reviewDue) {
        const pulse = 0.5 + 0.5 * Math.sin(this.clock * 4.2 + cv.phase);
        (cv.reviewRing.material as THREE.MeshBasicMaterial).opacity = 0.35 + pulse * 0.6;
        cv.reviewRing.scale.setScalar(1 + pulse * 0.14);
      }
    }

    for (const nv of this.orbitalNodes.values()) {
      const isSel = nv.data.id === this.selectedId;
      const isHov = nv.data.id === this.hoveredId;
      nv.group.position.y = nv.basePos.y + Math.sin(this.clock * 1.8 + nv.phase) * 0.035;
      nv.ring.rotation.z += dt * 0.8;
      const s = isSel ? 1.35 : isHov ? 1.2 : 1.0;
      _tmpScale.setScalar(s);
      nv.core.scale.lerp(_tmpScale, k);
    }

    for (const bv of this.bridges) {
      const isSel = bv.data.id === this.selectedId;
      const isHov = bv.data.id === this.hoveredId;
      const mat = bv.tube.material as THREE.MeshBasicMaterial;
      if (isSel) {
        mat.color.set('#fbbf24');
        mat.opacity = 0.96;
      } else if (isHov) {
        mat.color.set('#e0f2fe');
        mat.opacity = 0.82;
      }
      const speedMult = isSel || bv.energized ? 1.55 : 1.0;
      const t = (this.clock * bv.speed * speedMult + bv.offset) % 1;
      bv.pulse.position.copy(bv.curve.getPoint(t));
      bv.pulse.scale.setScalar(isSel ? 1.45 : bv.energized ? 1.15 : 0.82);
    }
  }

  public dispose(): void {
    this.scene.remove(this.root);
    disposeObject3D(this.root);
    this.scene.background = this.prevBg;
    this.scene.fog = this.prevFog;
  }
}
