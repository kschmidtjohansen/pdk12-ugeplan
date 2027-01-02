import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/index.css', 'utf8').replace(/\s+/g, ' ');

// På en telefon findes der ingen mus at holde over en knap: knapper, der kun dukker op ved hover, er usynlige.
describe('knapper på touchskærme', () => {
  it('hover-reveal skjuler kun knapper, hvor der er en mus', () => {
    expect(css).toMatch(/@media \(hover: hover\) \{ \.hover-reveal \{ opacity: 0;/);
  });
  it('touch-target giver mindst 44 px at trykke på med en finger', () => {
    expect(css).toMatch(/@media \(pointer: coarse\) \{ \.touch-target \{ min-height: 44px; min-width: 44px; \}/);
  });
  it('ingen komponent skjuler knapper med group-hover alene', () => {
    const hits = execSync("grep -rlE 'opacity-0 group-hover:opacity-100' src --include=*.tsx || true", { encoding: 'utf8' })
      .split('\n').filter(f => f && !f.includes('.test.'));
    expect(hits).toEqual([]);
  });
});
