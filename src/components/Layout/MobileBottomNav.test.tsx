import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MobileBottomNav from './MobileBottomNav';

const state = vi.hoisted(() => ({ duty: true, open: vi.fn() }));
vi.mock('@/components/ui/sidebar', () => ({ useSidebar: () => ({ setOpenMobile: state.open, openMobile: false }) }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da' }) }));
vi.mock('@/context/DepartmentContext', () => ({ useDepartment: () => ({ isDutyEnabled: state.duty }) }));
vi.mock('@/context/UnreadMessagesContext', () => ({ useUnreadMessagesContext: () => ({ totalUnread: 3 }) }));
afterEach(() => { cleanup(); state.duty = true; vi.clearAllMocks(); });
describe('Mobilmenuens bevarede handlinger', () => {
  it('åbner Mere-panelet og bevarer aktiv planner-adresse', () => {
    render(<MemoryRouter initialEntries={['/planner']}><MobileBottomNav /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Mere' }));
    expect(state.open).toHaveBeenCalledWith(true);
    expect(screen.getByRole('link', { name: /Ugeplan/ })).toHaveAttribute('aria-current', 'page');
  });
  it('viser ikke en vagtadresse når modulet er slukket', () => {
    state.duty = false;
    render(<MemoryRouter><MobileBottomNav /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: 'Vagter' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ugeplan/ })).toHaveAttribute('href', '/planner');
  });
});
describe('Den glidende pille i bundmenuen', () => {
  it('lægger pillen under det valgte punkt, når der er målt en størrelse', () => {
    const rect = (left: number, width: number) => ({ left, top: 6, width, height: 30, right: left + width, bottom: 36, x: left, y: 6, toJSON: () => ({}) });
    const spyRect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.tagName === 'UL') return rect(0, 360) as DOMRect;
      return rect(this.closest('a[href="/planner"]') ? 120 : 0, 56) as DOMRect;
    });
    const spyWidth = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(56);
    render(<MemoryRouter initialEntries={['/planner']}><MobileBottomNav /></MemoryRouter>);
    const thumb = screen.getByTestId('nav-thumb');
    expect(thumb.style.transform).toBe('translate(120px, 0px)');
    expect(thumb.style.width).toBe('56px');
    expect(screen.getByRole('navigation')).toHaveAttribute('data-thumb', 'true');
    spyRect.mockRestore();
    spyWidth.mockRestore();
  });
  it('viser ingen pille, når intet punkt er valgt', () => {
    render(<MemoryRouter initialEntries={['/profile']}><MobileBottomNav /></MemoryRouter>);
    expect(screen.queryByTestId('nav-thumb')).not.toBeInTheDocument();
  });
});
