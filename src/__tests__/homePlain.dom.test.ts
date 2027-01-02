// @vitest-environment happy-dom
import html from '../../index.html?raw';
import { beforeEach, describe, expect, it } from 'vitest';
import { initHome } from '../ui/homePlain';

const page = () => new DOMParser().parseFromString(html, 'text/html').querySelector('[data-page="home"]')!;

describe('plain home page', () => {
  beforeEach(() => {
    document.body.innerHTML = page().outerHTML;
  });

  it('keeps everything the app fills in', () => {
    for (const id of [
      'heroModel', 'homeReview', 'homeNextCard', 'homeNextStatus', 'homeNextTitle', 'startChapterBtn',
      'homeSparkTitle', 'homeSparkCta', 'homeDebugAiCta', 'homePassportBtn', 'homeTourBtn',
    ]) {
      expect(document.getElementById(id), id).not.toBeNull();
    }
  });

  it('links to courses, the analysis tool, the map and the diagnostic', () => {
    const links = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const href of ['#/subjects', '#/tools?tool=guide', '#/tools', '#/map', '#/diagnostic', '#/spark', '#/debug-ai']) {
      expect(links).toContain(href);
    }
  });

  it('switches between the tabs by click and by arrow key', () => {
    initHome();
    const tab = (id: string) => document.getElementById(id)!;
    const shown = () => [...document.querySelectorAll<HTMLElement>('[role=tabpanel]')].filter((p) => !p.hidden).map((p) => p.id);
    expect(shown()).toEqual(['hpLearn']);
    tab('hpTabAnalyse').click();
    expect(shown()).toEqual(['hpAnalyse']);
    tab('hpTabAnalyse').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(shown()).toEqual(['hpPractise']);
    expect(tab('hpTabPractise').getAttribute('aria-selected')).toBe('true');
  });
});
