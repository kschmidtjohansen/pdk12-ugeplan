import React from 'react';
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useOptionalTranslation } from './TranslationContext';

describe('useOptionalTranslation', () => {
  it('giver undefined uden for oversætteren i stedet for at kaste en fejl', () => {
    const Probe = () => <p>{useOptionalTranslation() === undefined ? 'ingen' : 'har'}</p>;
    render(<Probe />);
    expect(screen.getByText('ingen')).toBeInTheDocument();
  });
});

describe('produktionsbygget', () => {
  it('beholder console.error og console.warn, men fjerner console.log', () => {
    const cfg = readFileSync('vite.config.ts', 'utf8');
    expect(cfg).not.toMatch(/drop_console:\s*true/);
    expect(cfg).toMatch(/pure_funcs:\s*\['console\.log'/);
  });
});
