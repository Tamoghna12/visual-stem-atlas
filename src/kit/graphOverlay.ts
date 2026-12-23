export interface PlotSeries {
  points: Array<[number, number]>;
  color: string;
  width?: number;
  dashed?: boolean;
}

export interface PlotConfig {
  title: string;
  xLabel: string;
  yLabel: string;
  xRange: [number, number];
  yRange: [number, number];
  series: PlotSeries[];
  marker?: { x: number; y: number; label: string; color: string };
}

export class GraphOverlay {
  private root: HTMLElement;
  private titleEl: HTMLElement;
  private svg: SVGSVGElement;
  private metaEl: HTMLElement;

  constructor(container: HTMLElement) {
    this.root = container;
    this.root.innerHTML = `
      <div class="graph-head">
        <span class="graph-title"></span>
        <span class="graph-meta"></span>
      </div>
      <svg viewBox="0 0 300 150" class="graph-svg" aria-hidden="true"></svg>
    `;
    this.titleEl = this.root.querySelector('.graph-title')!;
    this.metaEl = this.root.querySelector('.graph-meta')!;
    this.svg = this.root.querySelector('.graph-svg')!;
  }

  public render(cfg: PlotConfig): void {
    this.root.classList.remove('off');
    this.titleEl.textContent = cfg.title;
    this.metaEl.textContent = `${cfg.xLabel} vs ${cfg.yLabel}`;

    const padL = 36;
    const padR = 14;
    const padT = 14;
    const padB = 24;
    const w = 300 - padL - padR;
    const h = 150 - padT - padB;

    const [xMin, xMax] = cfg.xRange;
    const [yMin, yMax] = cfg.yRange;
    const mapX = (x: number) => padL + ((x - xMin) / (xMax - xMin || 1)) * w;
    const mapY = (y: number) => padT + h - ((y - yMin) / (yMax - yMin || 1)) * h;
    const fmt = (n: number) => (Math.abs(n) >= 100 ? Math.round(n).toString() : Number(n.toFixed(1)).toString());

    const yMid = (yMin + yMax) * 0.5;
    let out = `
      <line x1="${padL}" y1="${padT}" x2="${padL + w}" y2="${padT}" stroke="rgba(15,32,46,0.08)" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${mapY(yMid).toFixed(1)}" x2="${padL + w}" y2="${mapY(yMid).toFixed(1)}" stroke="rgba(15,32,46,0.1)" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + h}" stroke="rgba(15,32,46,0.25)" stroke-width="1"/>
      <line x1="${padL}" y1="${padT + h}" x2="${padL + w}" y2="${padT + h}" stroke="rgba(15,32,46,0.25)" stroke-width="1"/>
      <text x="${padL - 4}" y="${padT + 6}" text-anchor="end" font-size="8.5" fill="#64748b" font-family="JetBrains Mono, monospace">${fmt(yMax)}</text>
      <text x="${padL - 4}" y="${(mapY(yMid) + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#64748b" font-family="JetBrains Mono, monospace">${fmt(yMid)}</text>
      <text x="${padL - 4}" y="${padT + h}" text-anchor="end" font-size="8.5" fill="#64748b" font-family="JetBrains Mono, monospace">${fmt(yMin)}</text>
      <text x="${padL}" y="${padT + h + 12}" text-anchor="start" font-size="8.5" fill="#64748b" font-family="JetBrains Mono, monospace">${fmt(xMin)}</text>
      <text x="${(padL + w * 0.5).toFixed(1)}" y="${padT + h + 14}" text-anchor="middle" font-size="9" fill="#4b6173" font-family="JetBrains Mono, monospace">${cfg.xLabel}</text>
      <text x="${padL + w}" y="${padT + h + 12}" text-anchor="end" font-size="8.5" fill="#64748b" font-family="JetBrains Mono, monospace">${fmt(xMax)}</text>
      <text x="${padL + 4}" y="${padT + 8}" font-size="8.5" font-weight="600" fill="#4b6173" font-family="JetBrains Mono, monospace">${cfg.yLabel}</text>
    `;

    for (const s of cfg.series) {
      if (s.points.length < 2) continue;
      const d = s.points
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`)
        .join(' ');
      out += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width ?? 2.2}" ${s.dashed ? 'stroke-dasharray="4 3"' : ''} stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    if (cfg.marker) {
      const mx = mapX(cfg.marker.x);
      const my = mapY(cfg.marker.y);
      out += `
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.5" fill="${cfg.marker.color}" stroke="#fff" stroke-width="1.5"/>
        <text x="${Math.min(255, mx + 7).toFixed(1)}" y="${Math.max(16, my - 6).toFixed(1)}" font-size="9.5" font-weight="700" fill="${cfg.marker.color}" font-family="JetBrains Mono, monospace">${cfg.marker.label}</text>
      `;
    }

    this.svg.innerHTML = out;
  }

  public hide(): void {
    this.root.classList.add('off');
  }
}
