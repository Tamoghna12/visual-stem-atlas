/**
 * The site has one WebGL canvas. While the home page is showing it sits inside the hero;
 * everywhere else it goes back to filling the screen.
 */
export function watchStageHost(onChange: (hosted: boolean) => void): void {
  const stage = document.getElementById('stage');
  const slot = document.getElementById('homeStageSlot');
  const panel = document.getElementById('panel');
  const landing = document.getElementById('landing');
  if (!stage || !slot || !panel || !landing) return;

  const marker = document.createComment('stage');
  stage.before(marker);

  const sync = () => {
    const home =
      panel.classList.contains('is-home') &&
      !landing.classList.contains('done') &&
      !landing.classList.contains('is-map-mode');
    if (home === (stage.parentElement === slot)) return;
    if (home) slot.appendChild(stage);
    else marker.after(stage);
    onChange(home);
  };
  const observer = new MutationObserver(sync);
  for (const el of [panel, landing]) observer.observe(el, { attributes: true, attributeFilter: ['class'] });
  sync();
}
