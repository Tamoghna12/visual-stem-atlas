import * as THREE from 'three';

export interface Label3DSpec {
  id: string;
  text: string | (() => string);
  pos: THREE.Vector3 | (() => THREE.Vector3);
  color?: string;
}

interface ActiveLabel {
  spec: Label3DSpec;
  el: HTMLDivElement;
}

const _proj = new THREE.Vector3();

/** Lightweight 3D-to-2D HTML label overlay anchored to 3D world coordinates */
export class Label3DOverlay {
  private items: ActiveLabel[] = [];

  constructor(private root: HTMLElement) {}

  public show(specs: Label3DSpec[]): void {
    this.hide();
    for (const spec of specs) {
      const el = document.createElement('div');
      el.className = 'label3d';
      if (spec.color) el.style.setProperty('--lc', spec.color);
      el.textContent = typeof spec.text === 'function' ? spec.text() : spec.text;
      this.root.appendChild(el);
      this.items.push({ spec, el });
    }
    this.root.classList.toggle('off', this.items.length === 0);
  }

  public hide(): void {
    this.root.innerHTML = '';
    this.items = [];
    this.root.classList.add('off');
  }

  public update(camera: THREE.PerspectiveCamera): void {
    if (this.items.length === 0) return;
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;

    // Never let a 3D label paint over the bottom episode caption/choices dock
    let maxAllowedY = h - 16;
    if (this.root.id === 'labels3d') {
      const dock = document.getElementById('captionDock');
      if (dock && !dock.classList.contains('off')) {
        const rect = dock.getBoundingClientRect();
        if (rect.height > 10) {
          maxAllowedY = Math.min(maxAllowedY, rect.top - 14);
        }
      }
    }

    for (const { spec, el } of this.items) {
      if (typeof spec.text === 'function') {
        const next = spec.text();
        if (el.textContent !== next) el.textContent = next;
      }
      const p = typeof spec.pos === 'function' ? spec.pos() : spec.pos;
      _proj.copy(p).project(camera);

      if (_proj.z > 1 || _proj.z < -1) {
        el.style.opacity = '0';
        continue;
      }
      const x = (_proj.x * 0.5 + 0.5) * w;
      const y = (-_proj.y * 0.5 + 0.5) * h;
      if (y > maxAllowedY || y < 56) {
        el.style.opacity = '0';
        continue;
      }
      el.style.opacity = '1';
      el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }
}
