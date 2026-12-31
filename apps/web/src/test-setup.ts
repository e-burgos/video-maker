import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import { preloadFallbackMessages } from './i18n/language-context';

await preloadFallbackMessages();

if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = () => undefined;
}

afterEach(() => {
  cleanup();
});
