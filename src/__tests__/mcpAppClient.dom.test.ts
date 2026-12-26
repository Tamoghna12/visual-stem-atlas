// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyDocumentTheme,
  applyHostStyleVariables,
  isSafeHttpUrl,
  mountMcpLabApp,
  type McpAppHandle,
} from '../harness/mcpAppClient';
import { MCP_LAB_APP_HTML } from '../harness/mcpAppHtml.generated';
import { APP_VERSION } from '../registry/version';

interface PostedMsg {
  jsonrpc: string;
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
}

const handles: McpAppHandle[] = [];

function createMockParent() {
  const sent: PostedMsg[] = [];
  const win = {
    postMessage: vi.fn((data: PostedMsg) => {
      sent.push(data);
    }),
  } as unknown as Window;
  return { win, sent };
}

function createRoot(): HTMLDivElement {
  const root = document.createElement('div');
  document.body.appendChild(root);
  return root;
}

function dispatchFrom(source: Window, data: unknown): void {
  window.dispatchEvent(new MessageEvent('message', { data, source }));
}

async function completeHandshake(mockParent: { win: Window; sent: PostedMsg[] }, handle: McpAppHandle, hostContext?: unknown) {
  const initMsg = mockParent.sent.find((m) => m.method === 'ui/initialize');
  expect(initMsg).toBeDefined();
  expect(initMsg?.jsonrpc).toBe('2.0');
  expect(initMsg?.params).toMatchObject({
    protocolVersion: '2026-01-26',
    appInfo: { name: 'Visual STEM Atlas Lab', version: APP_VERSION },
  });
  dispatchFrom(mockParent.win, {
    jsonrpc: '2.0',
    id: initMsg!.id,
    result: { protocolVersion: '2026-01-26', hostContext: hostContext ?? {} },
  });
  await handle.initialized;
}

afterEach(() => {
  while (handles.length) handles.pop()!.destroy();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.cssText = '';
  document.body.innerHTML = '';
});

describe('SEP-1865 MCP App Client (happy-dom)', () => {
  it('completes ui/initialize handshake, applies hostContext, replies to ping, and ignores foreign sources', async () => {
    const parent = createMockParent();
    const foreign = createMockParent();
    const root = createRoot();
    const handle = mountMcpLabApp(root, { targetWindow: parent.win });
    handles.push(handle);

    await completeHandshake(parent, handle, {
      theme: 'dark',
      styles: { variables: { '--bg': '#111111', color: 'red' } },
    });

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--bg')).toBe('#111111');
    expect(document.documentElement.style.getPropertyValue('color')).toBe('');
    expect(parent.sent.some((m) => m.method === 'ui/notifications/initialized')).toBe(true);

    // Host ping request
    dispatchFrom(parent.win, { jsonrpc: '2.0', id: 77, method: 'ping' });
    expect(parent.sent.some((m) => m.id === 77 && m.result && Object.keys(m.result).length === 0)).toBe(true);

    // Foreign frame message must be strictly ignored
    dispatchFrom(foreign.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: { structuredContent: { episodeTitle: 'SPOOFED' } },
    });
    expect(root.textContent).not.toContain('SPOOFED');
  });

  it('handles tool-input loading state and tool-result XSS escaping for structuredContent and text fallback', async () => {
    const parent = createMockParent();
    const root = createRoot();
    const handle = mountMcpLabApp(root, { targetWindow: parent.win });
    handles.push(handle);
    await completeHandshake(parent, handle);

    const xss = '<img src=x onerror=alert(1)><script>alert(2)</script>';
    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-input',
      params: { arguments: { chapterId: `ch-${xss}`, episodeId: `ep-${xss}` } },
    });
    expect(root.querySelectorAll('script, img').length).toBe(0);
    expect(root.textContent).toContain('Loading ep-');

    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: {
        structuredContent: {
          chapterId: 'ml-leakage-overfitting',
          episodeId: 'donor-cell-leakage',
          episodeTitle: `Title ${xss}`,
          goal: `Goal ${xss}`,
          equation: { formula: `y = ${xss}` },
          evaluation: {
            status: 'fail',
            zoneId: 'cell-leakage',
            headline: `Head ${xss}`,
            detail: `Detail ${xss}`,
          },
          simplifications: [`Note ${xss}`],
          sliders: [{ id: 'split', label: `Split ${xss}`, min: 0, max: 1, step: 1, defaultValue: 0 }],
          deepLinks: { sandboxUrl: 'https://visual-stem-atlas.vercel.app/?sandbox=1' },
        },
      },
    });
    expect(root.querySelectorAll('script, img').length).toBe(0);
    expect(root.querySelector('#diagBox')?.className).toBe('diag is-fail');
    expect(root.textContent).toContain('Title <img');

    // Text content JSON fallback
    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: {
        content: [{ type: 'text', text: JSON.stringify({ episodeTitle: 'Fallback Lab' }) }],
      },
    });
    expect(root.querySelector('h2')?.textContent).toBe('Fallback Lab');
  });

  it('debounces slider tools/call by 140 ms and updates #diagBox, #openSandboxBtn, and #syncStatus', async () => {
    vi.useFakeTimers();
    const parent = createMockParent();
    const root = createRoot();
    const handle = mountMcpLabApp(root, { targetWindow: parent.win });
    handles.push(handle);
    await completeHandshake(parent, handle);

    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: {
        structuredContent: {
          chapterId: 'ml-leakage-overfitting',
          episodeId: 'donor-cell-leakage',
          goal: 'Fix leakage',
          sliders: [{ id: 'split', label: 'Split', min: 0, max: 1, step: 1, defaultValue: 0 }],
          evaluation: { status: 'fail', zoneId: 'cell-leakage', headline: 'Leaking', detail: 'Bad split' },
          deepLinks: { sandboxUrl: 'https://visual-stem-atlas.vercel.app/?sandbox=1&params=split%3A0' },
        },
      },
    });

    const input = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    input.value = '0';
    input.dispatchEvent(new Event('input'));
    input.value = '1';
    input.dispatchEvent(new Event('input'));

    vi.advanceTimersByTime(139);
    expect(parent.sent.filter((m) => m.method === 'tools/call')).toHaveLength(0);

    vi.advanceTimersByTime(1);
    const calls = parent.sent.filter((m) => m.method === 'tools/call');
    expect(calls).toHaveLength(1);
    expect(calls[0].params).toMatchObject({
      name: 'atlas_step_lab',
      arguments: {
        chapterId: 'ml-leakage-overfitting',
        episodeId: 'donor-cell-leakage',
        params: { split: 1 },
        goal: 'Fix leakage',
      },
    });

    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      id: calls[0].id,
      result: {
        structuredContent: {
          evaluation: { status: 'pass', zoneId: 'donor-grouped', headline: 'Clean', detail: 'No overlap' },
          deepLinks: { sandboxUrl: 'https://visual-stem-atlas.vercel.app/?sandbox=1&params=split%3A1' },
        },
      },
    });
    await Promise.resolve();

    expect(root.querySelector('#diagBox')?.className).toBe('diag is-pass');
    expect(root.querySelector<HTMLButtonElement>('#openSandboxBtn')?.dataset.url).toBe(
      'https://visual-stem-atlas.vercel.app/?sandbox=1&params=split%3A1',
    );
    expect(root.querySelector('#syncStatus')?.textContent).toBe('Synced');
  });

  it('applies host-context-changed theme/variables and filters invalid values', async () => {
    const parent = createMockParent();
    const root = createRoot();
    const handle = mountMcpLabApp(root, { targetWindow: parent.win });
    handles.push(handle);
    await completeHandshake(parent, handle);

    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/host-context-changed',
      params: { theme: 'light', styles: { variables: { '--accent': '#0088aa', background: 'evil' } } },
    });
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#0088aa');
    expect(document.documentElement.style.getPropertyValue('background')).toBe('');

    applyDocumentTheme('neon-invalid');
    expect(document.documentElement.dataset.theme).toBe('light');
    applyHostStyleVariables({ '--ok': '#0f0', bad: '123' });
    expect(document.documentElement.style.getPropertyValue('--ok')).toBe('#0f0');
    expect(isSafeHttpUrl('https://visual-stem-atlas.vercel.app')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>')).toBe(false);
  });

  it('sends ui/open-link for safe URLs, falls back to window.open on error, and blocks javascript: URLs', async () => {
    const parent = createMockParent();
    const root = createRoot();
    const handle = mountMcpLabApp(root, { targetWindow: parent.win });
    handles.push(handle);
    await completeHandshake(parent, handle);
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    // 1. Safe URL -> ui/open-link + fallback on isError
    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: {
        structuredContent: {
          episodeTitle: 'Link Test',
          deepLinks: { sandboxUrl: 'https://visual-stem-atlas.vercel.app/?sandbox=1' },
        },
      },
    });
    root.querySelector<HTMLButtonElement>('#openSandboxBtn')!.click();
    const openCall = parent.sent.find((m) => m.method === 'ui/open-link');
    expect(openCall).toBeDefined();
    dispatchFrom(parent.win, { jsonrpc: '2.0', id: openCall!.id, result: { isError: true } });
    await Promise.resolve();
    expect(openSpy).toHaveBeenCalledWith(
      'https://visual-stem-atlas.vercel.app/?sandbox=1',
      '_blank',
      'noopener,noreferrer',
    );

    // 2. Malicious javascript: URL -> completely refused
    openSpy.mockClear();
    const beforeCount = parent.sent.filter((m) => m.method === 'ui/open-link').length;
    dispatchFrom(parent.win, {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: {
        structuredContent: {
          episodeTitle: 'Bad Link',
          deepLinks: { sandboxUrl: 'javascript:alert(1)' },
        },
      },
    });
    root.querySelector<HTMLButtonElement>('#openSandboxBtn')!.click();
    expect(parent.sent.filter((m) => m.method === 'ui/open-link')).toHaveLength(beforeCount);
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('ships compact zero-Zod MCP_LAB_APP_HTML with zero new Function or eval()', () => {
    expect(MCP_LAB_APP_HTML.length).toBeGreaterThan(2000);
    expect(MCP_LAB_APP_HTML.length).toBeLessThan(10000);
    const scriptMatch = /<script>([\s\S]*)<\/script>/.exec(MCP_LAB_APP_HTML);
    expect(scriptMatch).not.toBeNull();
    expect(scriptMatch![1].length).toBeLessThan(5120);
    expect(MCP_LAB_APP_HTML).not.toContain('new Function');
    expect(MCP_LAB_APP_HTML).not.toMatch(/\beval\s*\(/);
  });
});
