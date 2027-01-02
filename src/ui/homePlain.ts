/** The home page: its tabs, and the small live model under the headline. */
export function initHome(): void {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('#homeTabs [role=tab]')];
  const select = (chosen: HTMLButtonElement) => {
    for (const tab of tabs) {
      const on = tab === chosen;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')!)!.hidden = !on;
    }
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  // Loaded only once the canvas is actually on screen.
  const canvas = document.querySelector<HTMLCanvasElement>('#heroModel');
  if (!canvas || typeof IntersectionObserver === 'undefined') return;
  let running: Promise<(visible: boolean) => void> | null = null;
  new IntersectionObserver(([entry]) => {
    if (!running && !entry.isIntersecting) return;
    running ??= import('./heroModel').then((m) => m.mountHeroModel(canvas));
    void running.then((setVisible) => setVisible(entry.isIntersecting)).catch(() => {
      canvas.closest('figure')!.hidden = true;
    });
  }).observe(canvas);
}
