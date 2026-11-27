import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import UserListToolbar from './UserListToolbar';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => k }) }));

afterEach(cleanup);

describe('UserListToolbar', () => {
  it('giver statusfiltret et navn til skærmlæsere (axe: button-name)', () => {
    render(
      <UserListToolbar
        searchTerm=""
        onSearchChange={vi.fn()}
        roleFilter={[]}
        onRoleFilterChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        availableRoles={[]}
        roleCounts={{}}
        getRoleLabel={(r) => r}
        onReset={vi.fn()}
        hasActiveFilters={false}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'admin.userManagement.filterByStatus' })).toBeTruthy();
  });
});
