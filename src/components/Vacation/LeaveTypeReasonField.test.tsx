import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/button';
import LeaveTypeReasonField from './LeaveTypeReasonField';

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('required leave choice', () => {
  it.each(['Ferie', 'Feriefridag', 'Afspadsering'])('requires a deliberate selection and preserves %s with an optional note', type => {
    const submitted = vi.fn();
    function Form() {
      const [reason, setReason] = useState('');
      return <form aria-label="Ansøgning" onSubmit={event => { event.preventDefault(); submitted(reason); }}>
        <LeaveTypeReasonField reason={reason} setReason={setReason} />
        <Button type="submit">Send</Button>
      </form>;
    }
    render(<Form />);
    const form = screen.getByRole('form') as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    fireEvent.click(screen.getByRole('radio', { name: type }));
    expect(form.checkValidity()).toBe(true);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Familiebesøg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(submitted).toHaveBeenCalledWith(`${type} – Familiebesøg`);
  });
});