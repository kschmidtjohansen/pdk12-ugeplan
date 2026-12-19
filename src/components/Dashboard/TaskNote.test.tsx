import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TaskNote from './TaskNote';

afterEach(cleanup);

describe('Beskrivelsen på Min Dag-kortet', () => {
  it('viser korte beskrivelser hele uden knap', () => {
    render(<TaskNote id="a" text="Kort note" open={false} onToggle={vi.fn()} isDa />);
    expect(screen.getByText('Kort note')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('folder lange beskrivelser ud uden at åbne opgaven', () => {
    const onToggle = vi.fn();
    const parentClick = vi.fn();
    const long = 'Fugtmåling i kælder og stue. '.repeat(8);
    const { rerender } = render(<div onClick={parentClick}><TaskNote id="a" text={long} open={false} onToggle={onToggle} isDa /></div>);
    const btn = screen.getByRole('button', { name: 'Vis hele beskrivelsen' });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(parentClick).not.toHaveBeenCalled();
    rerender(<div onClick={parentClick}><TaskNote id="a" text={long} open onToggle={onToggle} isDa /></div>);
    expect(screen.getByRole('button', { name: 'Vis mindre' })).toHaveAttribute('aria-expanded', 'true');
  });
});
