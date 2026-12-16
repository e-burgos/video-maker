import { describe, expect, it } from 'vitest';

import { bumpPatch, projectsToUpdate, withMarketplaceVersion } from './sync-local-plugin';

describe('sync-local-plugin', () => {
  it('sube solo el número de parche', () => {
    expect(bumpPatch('0.2.0')).toBe('0.2.1');
    expect(bumpPatch('1.9.19')).toBe('1.9.20');
  });

  it('rechaza una versión que no es mayor.menor.parche', () => {
    expect(() => bumpPatch('0.2')).toThrow('Versión inválida');
    expect(() => bumpPatch('0.2.x')).toThrow('Versión inválida');
  });

  it('cambia la versión solo del plugin indicado en el marketplace', () => {
    const next = withMarketplaceVersion(
      { plugins: [{ name: 'video-maker', version: '0.2.0' }, { name: 'otro', version: '3.0.0' }] },
      'video-maker',
      '0.2.1',
    );
    expect(next.plugins).toEqual([{ name: 'video-maker', version: '0.2.1' }, { name: 'otro', version: '3.0.0' }]);
  });

  it('actualiza cada proyecto existente una sola vez y deja afuera el scope user y las carpetas borradas', () => {
    const projects = projectsToUpdate(
      [
        { scope: 'user' },
        { scope: 'project', projectPath: '/repos/display-ads' },
        { scope: 'project', projectPath: '/repos/display-ads' },
        { scope: 'project', projectPath: '/repos/borrado' },
        { scope: 'local', projectPath: '/repos/next-cv' },
      ],
      (path) => path !== '/repos/borrado',
    );
    expect(projects).toEqual(['/repos/display-ads']);
  });
});
