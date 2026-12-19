import React, { useRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSlidingHighlight } from './useSlidingHighlight';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const List: React.FC<{ active: number }> = ({ active }) => {
  const ref = useRef<HTMLUListElement>(null);
  const box = useSlidingHighlight(ref, active);
  return (
    <>
      <ul ref={ref}>{[0, 1, 2].map(i => <li key={i} data-i={i} data-active={i === active ? 'true' : undefined}>Række {i}</li>)}</ul>
      <output data-testid="box">{box ? `${box.top}/${box.height}` : 'ingen'}</output>
    </>
  );
};

describe('useSlidingHighlight', () => {
  it('følger den aktive række og holder den synlig', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) { return Number(this.dataset.i ?? 0) * 40; });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { rerender } = render(<List active={0} />);
    expect(screen.getByTestId('box').textContent).toBe('0/40');
    rerender(<List active={2} />);
    expect(screen.getByTestId('box').textContent).toBe('80/40');
    expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest' });
  });
  it('viser ingen markering uden målbar række', () => {
    render(<List active={1} />);
    expect(screen.getByTestId('box').textContent).toBe('ingen');
  });
});
