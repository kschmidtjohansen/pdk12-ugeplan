import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

const status = { transcribe: true, search: false };
const transcribe = vi.fn();
vi.mock('@/lib/ai/aiClient', () => ({ useAiStatus: () => status, transcribe: (b: Blob) => transcribe(b) }));
vi.mock('@/lib/motion', () => ({ haptic: () => {} }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), info: vi.fn() } }));

import DictateButton from './DictateButton';

class FakeRecorder {
  static isTypeSupported = () => true;
  static last: FakeRecorder | null = null;
  state = 'inactive';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(public stream: MediaStream) { FakeRecorder.last = this; }
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['lyd']) }); this.onstop?.(); }
}

afterEach(() => { status.transcribe = true; transcribe.mockReset(); });

describe('DictateButton', () => {
  it('is hidden until dictation is switched on', () => {
    status.transcribe = false;
    const { container } = render(<DictateButton onText={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('records, stops and hands back the text', async () => {
    const track = { stop: vi.fn() };
    Object.assign(globalThis, { MediaRecorder: FakeRecorder });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [track] }) } });
    transcribe.mockResolvedValue('Fugt bag køkkenskab.');
    const onText = vi.fn();
    render(<DictateButton onText={onText} />);

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Indtal en note' })); });
    expect(screen.getByRole('button', { name: 'Stop og skriv teksten' })).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Stop og skriv teksten' })); });

    await waitFor(() => expect(onText).toHaveBeenCalledWith('Fugt bag køkkenskab.'));
    expect(track.stop).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Indtal en note' })).toBeEnabled();
  });
});
