export interface SliderSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  onChange: (val: number) => void;
}

export class ParameterControls {
  private root: HTMLElement;

  constructor(container: HTMLElement) {
    this.root = container;
  }

  public show(specs: SliderSpec[]): void {
    this.root.innerHTML = '';
    if (specs.length === 0) {
      this.root.classList.add('off');
      return;
    }

    for (const s of specs) {
      const row = document.createElement('label');
      row.className = 'param-row';

      const head = document.createElement('div');
      head.className = 'param-head';
      const name = document.createElement('span');
      name.textContent = s.label;
      const valEl = document.createElement('strong');
      valEl.textContent = `${s.value}${s.unit ?? ''}`;
      head.append(name, valEl);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(s.min);
      input.max = String(s.max);
      input.step = String(s.step);
      input.value = String(s.value);
      input.addEventListener('input', () => {
        const v = Number(input.value);
        valEl.textContent = `${v}${s.unit ?? ''}`;
        s.onChange(v);
      });

      row.append(head, input);
      this.root.appendChild(row);
    }

    this.root.classList.remove('off');
  }

  public hide(): void {
    this.root.classList.add('off');
    this.root.innerHTML = '';
  }
}
