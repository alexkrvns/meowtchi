import { t } from '../../core/i18n';
import { h } from '../lib/dom';
import { icon } from '../lib/icons';
import type { AppCtx, SheetKind } from './context';
import { buildSheet } from './sheets';

export class SheetHost {
  private open: { kind: SheetKind; dialog: HTMLDialogElement } | null = null;

  constructor(private readonly ctx: () => AppCtx) {}

  get isOpen(): boolean {
    return this.open !== null;
  }

  show(kind: SheetKind): void {
    if (this.open?.kind === kind) return this.refresh();
    this.close(true);
    const dialog = h('dialog', { class: `sheet sheet-${kind}` }) as HTMLDialogElement;
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) this.close();
    });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.close();
    });
    document.body.append(dialog);
    this.open = { kind, dialog };
    this.refresh();
    dialog.showModal();
  }

  get kind(): SheetKind | null {
    return this.open?.kind ?? null;
  }

  refresh(): void {
    if (!this.open) return;
    const { dialog, kind } = this.open;
    const { title, body } = buildSheet(kind, this.ctx());
    const scroll = dialog.querySelector('.sheet-body')?.scrollTop ?? 0;
    dialog.replaceChildren(
      h('div', { class: 'sheet-grip', 'aria-hidden': 'true' }),
      h('header', { class: 'sheet-head' }, h('h2', null, title), h('button', { class: 'icon-btn', 'aria-label': t('close'), html: icon('close'), onclick: () => this.close() })),
      h('div', { class: 'sheet-body' }, body),
    );
    const next = dialog.querySelector('.sheet-body');
    if (next) next.scrollTop = scroll;
  }

  close(instant = false): void {
    if (!this.open) return;
    const { dialog } = this.open;
    this.open = null;
    if (instant) return dialog.remove();
    dialog.classList.add('closing');
    setTimeout(() => dialog.remove(), 240);
  }
}
