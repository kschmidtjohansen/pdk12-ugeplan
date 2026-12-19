import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SlideNumber } from './slide-number';

afterEach(cleanup);

describe('SlideNumber', () => {
  it('glider op ved et højere tal og ned ved et lavere, ikke første gang', () => {
    const { container, rerender } = render(<SlideNumber value={51} order={202651} />);
    const inner = () => container.querySelector('span > span')!;
    expect(inner().className).not.toMatch(/facet-num/);
    rerender(<SlideNumber value={1} order={202701} />);
    expect(inner().className).toContain('facet-num-up');
    rerender(<SlideNumber value={52} order={202652} />);
    expect(inner().className).toContain('facet-num-down');
    expect(inner().textContent).toBe('52');
  });
});
