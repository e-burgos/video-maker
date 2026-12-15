import { fireEvent, within } from '@testing-library/react';

type OptionName = string | RegExp;

export function selectTrigger(element: HTMLElement): HTMLElement {
  return element.tagName === 'BUTTON' ? element : (element.querySelector('button') ?? element);
}

export function selectedName(element: HTMLElement): string {
  return selectTrigger(element).textContent ?? '';
}

function listboxOf(trigger: HTMLElement): HTMLElement | null {
  const id = trigger.getAttribute('aria-controls');
  if (id === null) {
    return null;
  }
  const matches = trigger.ownerDocument.querySelectorAll<HTMLElement>(`[id="${id}"]`);
  return matches.item(matches.length - 1);
}

export function openSelect(element: HTMLElement): HTMLElement[] {
  const trigger = selectTrigger(element);
  fireEvent.click(trigger);
  const listbox = listboxOf(trigger);
  return listbox === null ? [] : within(listbox).queryAllByRole('option');
}

export function closeSelect(element: HTMLElement): void {
  const trigger = selectTrigger(element);
  if (trigger.getAttribute('aria-expanded') === 'true') {
    fireEvent.click(trigger);
  }
}

export function optionNames(element: HTMLElement): string[] {
  const names = openSelect(element).map((option) => option.textContent ?? '');
  closeSelect(element);
  return names;
}

export function chooseOption(element: HTMLElement, name: OptionName): void {
  const trigger = selectTrigger(element);
  openSelect(trigger);
  const listbox = listboxOf(trigger);
  if (listbox === null) {
    throw new Error('The select did not open a listbox');
  }
  fireEvent.click(within(listbox).getByRole('option', { name }));
}
