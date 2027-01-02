// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChapterModule } from '../chapters/types';
import { SandboxHudController } from '../ui/sandboxView';

const graph = (title: string) => ({ title, xLabel: 'x', yLabel: 'y', xRange: [0, 1] as [number, number], yRange: [0, 1] as [number, number], series: [] });

const episode = (id: string, withGraph: boolean) => ({
  id, number: 1, title: id, subtitle: '', playlistId: 'p', playlistTitle: 'p', artCode: '',
  async run(c: any) {
    if (withGraph) c.showGraph(graph('g0'));
    await c.experiment({
      sliders: [{ id: 's', label: 'S', min: 0, max: 5, step: 1, value: 0, onChange: (v: number) => { if (withGraph) c.showGraph(graph('g' + v)); } }],
      evaluate: () => ({ status: 'pass', zoneId: 'z', headline: 'h', detail: 'd' }),
    });
  },
});

const chapter = (withGraph: boolean) => ({ id: 'eigenvalues', subject: 'maths', title: 'T', episodes: [episode('e1', withGraph)] }) as unknown as ChapterModule<any>;
const title = () => document.querySelector('#sbxGraph .graph-title')?.textContent;

describe('sandbox graph', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="sandboxHud"><button id="sandboxBackBtn"></button><span id="sandboxTitle"></span><div id="sandboxCard"></div></div>';
  });
  const rig = { shot: () => {} } as any;

  it('draws the lesson graph and redraws it when a slider moves', async () => {
    new SandboxHudController().show(chapter(true), undefined, {}, rig);
    await vi.waitFor(() => expect(title()).toBe('g0'));
    const input = document.querySelector<HTMLInputElement>('#sbxSlidersBox input')!;
    input.value = '3';
    input.dispatchEvent(new Event('input'));
    expect(title()).toBe('g3');
  });

  it('hides the graph area when the lab has no graph', async () => {
    new SandboxHudController().show(chapter(false), undefined, {}, rig);
    await vi.waitFor(() => expect(document.querySelector('#sbxSlidersBox input')).toBeTruthy());
    expect(document.querySelector<HTMLElement>('#sbxGraph')!.hidden).toBe(true);
  });
});
