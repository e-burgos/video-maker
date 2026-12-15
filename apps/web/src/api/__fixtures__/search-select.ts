import { fireEvent, screen, within } from '@testing-library/react';

export async function pickSearchOption(testId: string, optionName: string | RegExp): Promise<void> {
  const input = await screen.findByTestId(testId);
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: '' } });
  const listbox = await screen.findByRole('listbox');
  fireEvent.click(within(listbox).getByRole('option', { name: optionName }));
}

export function searchValue(testId: string): string {
  return (screen.getByTestId(testId) as HTMLInputElement).placeholder;
}
