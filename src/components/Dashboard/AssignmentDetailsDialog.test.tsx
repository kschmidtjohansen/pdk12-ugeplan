import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Assignment } from '@/types/assignment';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => ({ 'dashboard.assignments.waterDamage': 'Vandskade', 'common.edit': 'Rediger', 'planner.published': 'Publiceret' } as Record<string, string>)[k] ?? k }) }));
vi.mock('@/context/DepartmentContext', () => ({ useDepartment: () => ({ isChatEnabled: false, isFilesEnabled: false }) }));
vi.mock('@/context/AuthContext', () => ({ usePermissions: () => ({ canEdit: true }) }));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('@/hooks/assignment/useAssignmentFiles', () => ({ useAssignmentFiles: () => ({ imageCount: 0, documentCount: 0, files: [], downloadAll: vi.fn(), generateImagePdfWithComments: vi.fn() }) }));
vi.mock('@/hooks/assignment/useAssignmentMessages', () => ({ useAssignmentMessages: () => ({ messages: [], exportMessages: vi.fn() }) }));
vi.mock('@/components/Dashboard/StatusTimeline', () => ({ default: () => null }));
vi.mock('@/components/Assignment/AssignmentMessagesPanel', () => ({ default: () => null }));
vi.mock('@/components/Assignment/RelatedAssignmentsSection', () => ({ default: () => null }));
vi.mock('@/components/Assignment/AssignmentFilesPanel', () => ({ default: () => null }));

import AssignmentDetailsDialog from './AssignmentDetailsDialog';

afterEach(cleanup);

const a = {
  id: 'a1', title: 'Fugtmåling, kælder', type: 'waterDamage', published: true, case_number: '05-029852',
  location: 'Vestergade 12', zip_code: '6000', city: 'Kolding', date: '2026-12-21', fromTime: '08:00:00', toTime: '11:00:00',
  assignedEmployees: [{ id: 'e1', name: 'Mogens Holm' }], cars: [],
} as unknown as Assignment;

describe('Opgavedetaljernes top', () => {
  it('viser type, tid, titel og adresse øverst med Naviger og Rediger', () => {
    const onEdit = vi.fn(), onClose = vi.fn();
    render(<AssignmentDetailsDialog assignment={a} isOpen onClose={onClose} cars={[]} onEdit={onEdit} />);
    expect(screen.getByRole('dialog', { name: 'Fugtmåling, kælder' })).toBeTruthy();
    expect(screen.getByText('Vandskade')).toBeTruthy();
    expect(screen.getByText(/08:00–11:00/)).toBeTruthy();
    expect(screen.getByText('Vestergade 12, 6000, Kolding')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Naviger/ }).getAttribute('href')).toContain(encodeURIComponent('Vestergade 12, 6000, Kolding'));
    fireEvent.click(screen.getByRole('button', { name: /Rediger/ }));
    expect(onEdit).toHaveBeenCalledWith(a);
    expect(onClose).toHaveBeenCalled();
  });
});
