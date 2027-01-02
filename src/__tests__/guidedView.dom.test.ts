// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CalculatorsView } from '../ui/calculatorsView';
import { GuidedView } from '../ui/guidedView';

const KEY = 'atlas.guided.v1';
let root: HTMLElement;
const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T & HTMLElement>(s)!;
const text = () => root.textContent ?? '';
const result = () => $('[data-result]')?.textContent ?? '';
const choose = (name: string, value: string) => {
  const el = $<HTMLInputElement>(`input[name="${name}"][value="${value}"]`);
  el.checked = true;
  el.dispatchEvent(new Event('change', { bubbles: true }));
};
const set = (selector: string, value: string) => {
  const el = $<HTMLInputElement>(selector);
  el.value = value;
  el.dispatchEvent(new Event('change', { bubbles: true }));
};
const paste = (value: string) => {
  const e = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(e, 'clipboardData', { value: { getData: () => value } });
  $('[data-cell="0,0"]').dispatchEvent(e);
};
const A_B = 'control\ttreated\n4.1\t6.2\n5.0\t5.9\n4.6\t7.1\n5.4\t6.6\n4.8\t6.0';
const answer = () => {
  choose('outcome', 'continuous');
  choose('factors', '1');
  choose('matched', 'no');
  choose('unit', 'independent');
};
const mount = () => {
  root = document.createElement('div');
  document.body.replaceChildren(root);
  return new GuidedView(root);
};

describe('guided analysis screen', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    mount();
  });

  it('asks before it answers', () => {
    paste(A_B);
    expect(root.querySelector('[data-result]')).toBeNull();
    answer();
    expect(result()).toContain('treated was higher than control');
    expect(result()).toContain('p = 0.0009');
    expect(text()).toContain('Welch');
  });

  it('keeps the data when an earlier answer changes', () => {
    answer();
    paste(A_B);
    choose('matched', 'yes');
    expect($<HTMLInputElement>('[data-cell="4,1"]').value).toBe('6');
    expect(result()).toContain('paired t test');
  });

  it('refuses a design it does not cover and shows no p-value', () => {
    answer();
    paste(A_B);
    choose('factors', '2');
    expect(text()).toContain('two-way');
    expect(root.querySelector('[data-result]')).toBeNull();
  });

  it('lets the student override the test and says what that assumes', () => {
    answer();
    paste(A_B);
    set('select[data-field="override"]', 'mann-whitney');
    expect(text()).toContain('You chose');
    expect(result()).toContain('Mann-Whitney');
  });

  it('averages replicates typed into one cell', () => {
    answer();
    paste(A_B);
    set('[data-cell="0,0"]', '4.0; 4.2');
    expect(result()).toContain('p = 0.0009');
  });

  it('names an unreadable cell instead of giving a result', () => {
    answer();
    paste(A_B);
    set('[data-cell="1,0"]', 'n/a');
    expect(text()).toContain('Row 2');
    expect(root.querySelector('[data-result]')).toBeNull();
  });

  it('warns before testing when p cannot reach 0.05', () => {
    answer();
    choose('ranks', 'yes');
    paste('a\tb\n1\t4\n2\t5\n3\t6');
    expect(text()).toContain('cannot reach 0.05');
  });

  it('labels every control', () => {
    answer();
    paste(A_B);
    for (const el of root.querySelectorAll('input, select')) {
      expect(el.closest('label') ?? el.getAttribute('aria-label')).toBeTruthy();
    }
  });

  it('loads each example through to a result', () => {
    const ids = [...root.querySelectorAll<HTMLButtonElement>('[data-example]')].map((b) => b.dataset.example!);
    expect(ids).toHaveLength(3);
    for (const id of ids) {
      $(`[data-example="${id}"]`).click();
      expect(result().length).toBeGreaterThan(100);
    }
  });

  it('has a map of which test fits when, readable without data', () => {
    const map = $('[data-map]').textContent!;
    for (const name of ['Welch’s t test', 'Paired t test', 'Mann-Whitney', 'Wilcoxon', 'Tukey', 'Dunnett', 'Games-Howell', 'Kruskal-Wallis']) {
      expect(map).toContain(name);
    }
  });

  it('remembers data between visits until cleared', () => {
    answer();
    paste(A_B);
    mount();
    expect(result()).toContain('p = 0.0009');
    $('[data-clear]').click();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(root.querySelector('[data-result]')).toBeNull();
  });

  it('still works with a corrupt or blocked store', () => {
    localStorage.setItem(KEY, '{"rows":5');
    mount();
    expect(text()).toContain('Your experiment');
    localStorage.setItem(KEY, '{"rows":"x","names":null}');
    mount();
    expect(text()).toContain('Your experiment');
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full'); });
    answer();
    paste(A_B);
    expect(result()).toContain('p = 0.0009');
    spy.mockRestore();
  });

  it('opens from the Tools page at tool=guide', () => {
    window.history.replaceState(null, '', '/#/tools?tool=guide');
    root = document.createElement('div');
    document.body.replaceChildren(root);
    new CalculatorsView(root, () => {});
    expect(text()).toContain('Your experiment');
    $<HTMLButtonElement>('[data-tool="power"]').click();
    expect(text()).not.toContain('Your experiment');
    $<HTMLButtonElement>('[data-guide]').click();
    expect(text()).toContain('Your experiment');
  });

  const cell = (r: number, c: number) => $<HTMLInputElement>(`[data-cell="${r},${c}"]`).value;
  const pasteAt = (at: string, value: string) => {
    const e = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'clipboardData', { value: { getData: () => value } });
    $(`[data-cell="${at}"]`).dispatchEvent(e);
  };

  it('replaces practice data completely when you paste your own', () => {
    $('[data-example="viability"]').click();
    paste('ctrl\tdrug\n1\t2\n2\t4\n3\t5');
    expect(cell(3, 0)).toBe('');
    expect($<HTMLInputElement>('[data-field="yLabel"]').value).toBe('');
    expect(root.querySelector('[data-result]')).toBeNull();
  });

  it('clears the old values below a pasted column', () => {
    answer();
    paste(A_B);
    paste('a\tb\n1\t2\n2\t4\n3\t5');
    expect(cell(3, 0)).toBe('');
    expect(cell(4, 1)).toBe('');
  });

  it('keeps a blank first cell in its row', () => {
    pasteAt('0,1', '\n61\n50');
    expect(cell(0, 1)).toBe('');
    expect(cell(1, 1)).toBe('61');
  });

  it('refuses a paste that is too big instead of cutting it', () => {
    paste(Array.from({ length: 600 }, (_, i) => `${i}\t${i}`).join('\n'));
    expect(text()).toContain('Nothing was pasted');
    expect(cell(0, 0)).toBe('');
  });

  it('keeps a column when the group count goes down and up again', () => {
    set('[data-field="groups"]', '3');
    set('[data-cell="0,2"]', '7');
    set('[data-field="groups"]', '');
    expect(cell(0, 2)).toBe('7');
    set('[data-field="groups"]', '2');
    set('[data-field="groups"]', '3');
    expect(cell(0, 2)).toBe('7');
  });

  it('lets the log scale be unticked when the data stop allowing it', () => {
    $('[data-example="viability"]').click();
    const box = () => $<HTMLInputElement>('[data-field="logged"]');
    box().checked = true;
    box().dispatchEvent(new Event('change', { bubbles: true }));
    set('[data-cell="0,0"]', '0');
    expect(box()).not.toBeNull();
    box().checked = false;
    box().dispatchEvent(new Event('change', { bubbles: true }));
    expect(result()).toContain('p');
    expect(root.querySelector('[data-result]')).not.toBeNull();
  });

  it('shows which group is the control whenever Dunnett is used', () => {
    $('[data-example="tumour"]').click();
    choose('comparison', 'all-pairs');
    set('select[data-field="override"]', 'anova-dunnett');
    expect(root.querySelector('select[data-field="control"]')).not.toBeNull();
    set('select[data-field="control"]', '2');
    expect(result()).toContain('control (High dose)');
  });

  it('opens when asked for by a link inside the app', () => {
    root = document.createElement('div');
    document.body.replaceChildren(root);
    const view = new CalculatorsView(root, () => {});
    expect(text()).not.toContain('Your experiment');
    view.setTool('guide');
    expect(text()).toContain('Your experiment');
    view.setTool('km');
    expect(text()).not.toContain('Your experiment');
  });
});
