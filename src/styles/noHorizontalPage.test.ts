import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Siden må aldrig kunne trækkes sidelæns på telefonen (fx når et kort swipes ud over kanten).
describe('ingen sidelæns side', () => {
  it('html og body klipper vandret overløb og stopper sidelæns overscroll', () => {
    const css = readFileSync('src/index.css', 'utf8').replace(/\s+/g, ' ');
    expect(css).toMatch(/html, body \{ overflow-x: clip; overscroll-behavior-x: none; \}/);
  });
});
