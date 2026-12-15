import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LogoBumper } from '@video-maker/timeline-core';

import { chooseOption, optionNames, selectedName } from '../test-support/select';
import { LogoBumperEditor } from './logo-bumper-editor';

const INTRO: LogoBumper = {
  enabled: true,
  durationMs: 2000,
  backgroundColor: '#ffffff',
  animation: 'zoom',
  logoWidthRatio: 0.4,
};

function renderEditor(options: {
  bumpers?: { intro?: LogoBumper; outro?: LogoBumper; style?: { rotate: boolean } };
  logoAvailable?: boolean;
}) {
  const dispatch = vi.fn();
  render(
    <LogoBumperEditor
      {...(options.bumpers === undefined ? {} : { bumpers: options.bumpers })}
      logoAvailable={options.logoAvailable ?? true}
      dispatch={dispatch}
    />,
  );
  return dispatch;
}

function introCheckbox(): HTMLInputElement {
  return screen.getByLabelText('Add a video intro') as HTMLInputElement;
}

describe('LogoBumperEditor', () => {
  it('muestra las dos tildes, apagadas cuando la Timeline no tiene bumpers', () => {
    renderEditor({});

    expect(introCheckbox().checked).toBe(false);
    expect((screen.getByLabelText('Add a video outro') as HTMLInputElement).checked).toBe(false);
  });

  it('sin logo las tildes quedan deshabilitadas con la ayuda a la vista', () => {
    renderEditor({ logoAvailable: false });

    expect(introCheckbox().disabled).toBe(true);
    expect(screen.getByTestId('bumper-needs-logo').textContent).toBe(
      'Upload a logo to use the intro and the outro',
    );
  });

  it('tildar el inicio despacha bumper-enabled', () => {
    const dispatch = renderEditor({});

    fireEvent.click(introCheckbox());

    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-enabled', edge: 'intro', enabled: true });
  });

  it('sin tildar no despliega los ajustes', () => {
    renderEditor({});

    expect(screen.queryByTestId('bumper-settings-intro')).toBeNull();
  });

  it('con el inicio tildado muestra sus ajustes con los valores del documento', () => {
    renderEditor({ bumpers: { intro: INTRO } });

    expect(screen.getByTestId('bumper-settings-intro')).toBeTruthy();
    expect((screen.getByLabelText('Intro background colour') as HTMLInputElement).value).toBe('#ffffff');
    expect(selectedName(screen.getByLabelText('Intro duration'))).toBe('2.0 s');
    expect(selectedName(screen.getByLabelText('Intro animation'))).toBe('zoom');
    expect(selectedName(screen.getByLabelText('Intro logo size'))).toBe('medium');
    expect(screen.queryByTestId('bumper-settings-outro')).toBeNull();
  });

  it('el picker de color despacha el hex elegido', () => {
    const dispatch = renderEditor({ bumpers: { intro: INTRO } });

    fireEvent.change(screen.getByLabelText('Intro background colour'), {
      target: { value: '#0b1020' },
    });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'bumper-style',
      edge: 'intro',
      style: { backgroundColor: '#0b1020' },
    });
  });

  it('el hex editable ignora lo que todavía no es un color válido', () => {
    const dispatch = renderEditor({ bumpers: { intro: INTRO } });
    const hex = screen.getByLabelText('Intro background hex');

    fireEvent.change(hex, { target: { value: '#0b10' } });
    expect(dispatch).not.toHaveBeenCalled();

    fireEvent.change(hex, { target: { value: '#0b1020' } });
    expect(dispatch).toHaveBeenCalledWith({
      type: 'bumper-style',
      edge: 'intro',
      style: { backgroundColor: '#0b1020' },
    });
  });

  it('la duración ofrece 1,5 / 2 / 3 / 4 s y despacha milisegundos', () => {
    const dispatch = renderEditor({ bumpers: { intro: INTRO } });
    const select = screen.getByLabelText('Intro duration');

    expect(optionNames(select)).toEqual([
      '1.5 s',
      '2.0 s',
      '3.0 s',
      '4.0 s',
    ]);

    chooseOption(select, '3.0 s');
    expect(dispatch).toHaveBeenCalledWith({
      type: 'bumper-style',
      edge: 'intro',
      style: { durationMs: 3000 },
    });
  });

  it('la animación ofrece los revelados y el tamaño del logo mapea a su ratio', () => {
    const dispatch = renderEditor({ bumpers: { outro: { ...INTRO, logoWidthRatio: 0.55 } } });

    expect(selectedName(screen.getByLabelText('Outro logo size'))).toBe('large');

    chooseOption(screen.getByLabelText('Outro animation'), 'slide up');
    expect(dispatch).toHaveBeenCalledWith({
      type: 'bumper-style',
      edge: 'outro',
      style: { reveal: 'slide-up', animation: 'slide-up' },
    });

    chooseOption(screen.getByLabelText('Outro logo size'), 'small');
    expect(dispatch).toHaveBeenCalledWith({
      type: 'bumper-style',
      edge: 'outro',
      style: { logoWidthRatio: 0.3 },
    });
  });

  it('sin rotación no ofrece automático: el fondo arranca liso y el revelado es el de animation', () => {
    renderEditor({ bumpers: { intro: INTRO } });

    expect(selectedName(screen.getByLabelText('Intro animated background'))).toBe('solid');
    expect(optionNames(screen.getByLabelText('Intro animated background'))).not.toContain('automatic (changes per video)');
  });

  it('con rotación muestra automático y elegir un fondo o volver a automático despacha el estilo', () => {
    const dispatch = renderEditor({ bumpers: { intro: INTRO, style: { rotate: true } } });

    expect(selectedName(screen.getByLabelText('Intro animated background'))).toBe('automatic (changes per video)');
    expect(selectedName(screen.getByLabelText('Intro animation'))).toBe('automatic (changes per video)');

    chooseOption(screen.getByLabelText('Intro animated background'), 'moving blobs');
    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-style', edge: 'intro', style: { background: 'noise' } });

    chooseOption(screen.getByLabelText('Intro animation'), 'pop');
    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-style', edge: 'intro', style: { reveal: 'pop' } });
  });

  it('el texto debajo del logo se despacha y vacío se borra', () => {
    const dispatch = renderEditor({ bumpers: { intro: { ...INTRO, caption: 'acme.test' } } });

    fireEvent.change(screen.getByLabelText('Text under the intro logo'), { target: { value: 'otra.web' } });
    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-style', edge: 'intro', style: { caption: 'otra.web' } });

    fireEvent.change(screen.getByLabelText('Text under the intro logo'), { target: { value: '   ' } });
    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-style', edge: 'intro', style: { caption: undefined } });
  });

  it('el sonido arranca sin sonido sin rotación, ofrece automático con rotación y la elección a mano se despacha', () => {
    renderEditor({ bumpers: { intro: INTRO } });
    expect(selectedName(screen.getByLabelText('Intro sound'))).toBe('no sound');
  });

  it('con rotación el sonido muestra automático y volver a automático lo borra', () => {
    const dispatch = renderEditor({ bumpers: { intro: { ...INTRO, sfxKind: 'impact' }, style: { rotate: true } } });

    expect(selectedName(screen.getByLabelText('Intro sound'))).toBe('impact');
    chooseOption(screen.getByLabelText('Intro sound'), 'automatic (changes per video)');
    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-style', edge: 'intro', style: { sfxKind: undefined } });

    chooseOption(screen.getByLabelText('Intro sound'), 'no sound');
    expect(dispatch).toHaveBeenCalledWith({ type: 'bumper-style', edge: 'intro', style: { sfxKind: 'none' } });
  });
});
