
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Edit, Key, Trash, UserCheck, UserX, MoreHorizontal, UserCog } from 'lucide-react';
import RowActions from '@/components/shared/RowActions';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { UserRole, useAuth } from '@/context/AuthContext';
import { sortRolesByRank } from '@/utils/roleHierarchy';
import { useTranslation } from '@/context/TranslationContext';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useIsMobile } from '@/hooks/use-mobile';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;      // Highest-privilege role (derived from roles[])
  roles?: UserRole[];  // All assigned roles
  phone?: string;
  jobTitle?: string;
  banned_until?: string | null;
  avatar_url?: string;
}

interface UserTableRowProps {
  user: AdminUser;
  onEditUser: (user: AdminUser) => void;
  onDeleteUser: (user: AdminUser) => void;
  onResetPassword: (user: AdminUser) => void;
  onToggleUserStatus: (user: AdminUser) => void;
  getRoleLabel: (role: UserRole) => string;
  getInitials: (name: string) => string;
}

const UserTableRow: React.FC<UserTableRowProps> = ({
  user,
  onEditUser,
  onDeleteUser,
  onResetPassword,
  onToggleUserStatus,
  getRoleLabel,
  getInitials,
}) => {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { canImpersonate, realUser, startImpersonation } = useAuth();

  const isUserActive = !user.banned_until || new Date(user.banned_until) <= new Date();
  const showImpersonate = canImpersonate && realUser?.id !== user.id && isUserActive;

  const handleImpersonate = () => {
    startImpersonation({ id: user.id, name: user.name, email: user.email, role: user.role });
    toast.success(t('ui.impersonationStarted', { name: user.name }));
    navigate('/dashboard');
  };


  const MobileActions = () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={t('common.actions') || 'Handlinger'}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-card w-48">
        {showImpersonate && (
          <DropdownMenuItem onClick={handleImpersonate}>
            <UserCog className="h-4 w-4 mr-2" />
            {t('ui.impersonationAct')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onToggleUserStatus(user)}>
          {isUserActive ? <UserX className="h-4 w-4 mr-2 text-destructive" /> : <UserCheck className="h-4 w-4 mr-2 text-success" />}
          {isUserActive ? t('admin.userManagement.deactivateUser') : t('admin.userManagement.activateUser')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onResetPassword(user)}>
          <Key className="h-4 w-4 mr-2" />
          {t('admin.passwords.resetPassword') || 'Nulstil adgangskode'}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEditUser(user)}>
          <Edit className="h-4 w-4 mr-2" />
          {t('admin.userManagement.editUser')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDeleteUser(user)} className="text-destructive">
          <Trash className="h-4 w-4 mr-2" />
          {t('common.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const DesktopActions = () => (
    <RowActions
      subject={user.name}
      primary={{ key: 'edit', label: t('admin.userManagement.editUser'), icon: Edit, onClick: () => onEditUser(user) }}
      items={[
        showImpersonate && { key: 'act', label: t('ui.impersonationAct'), icon: UserCog, onClick: handleImpersonate },
        { key: 'password', label: t('admin.passwords.resetPassword') || 'Nulstil adgangskode', icon: Key, onClick: () => onResetPassword(user) },
        { key: 'status', label: isUserActive ? t('admin.userManagement.deactivateUser') : t('admin.userManagement.activateUser'), icon: isUserActive ? UserX : UserCheck, onClick: () => onToggleUserStatus(user) },
        { key: 'delete', label: t('common.delete'), icon: Trash, onClick: () => onDeleteUser(user), destructive: true },
      ]}
    />
  );

  return (
    <tr className="border-b border-border hover:bg-muted/50">
      <td className="max-w-0 w-full py-3 pl-3 pr-2 text-sm sm:py-4 sm:pl-6 md:max-w-none md:w-auto">
        <div className="flex items-center">
          <Avatar className="h-8 w-8 shrink-0 bg-polygon-blue text-primary-foreground">
            <AvatarImage src={user.avatar_url || undefined} />
            <AvatarFallback className="text-xs">{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="ml-3 min-w-0 sm:ml-4">
            <div className={`font-medium ${isUserActive ? 'text-foreground' : 'text-muted-foreground'}`}>
              {user.name}
              {!isUserActive && (
                <span className="ml-2 text-xs text-destructive">({t('admin.userManagement.inactive')})</span>
              )}
            </div>
            <div className="truncate text-muted-foreground">{user.email}</div>
            <div className="truncate text-xs text-muted-foreground md:hidden">
              {sortRolesByRank(user.roles && user.roles.length > 0 ? user.roles : [user.role]).map(getRoleLabel).join(' · ')}
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-4 text-sm text-muted-foreground hidden md:table-cell">
        {sortRolesByRank(user.roles && user.roles.length > 0 ? user.roles : [user.role]).map((r, i) => (
          <span key={r} className={i > 0 ? 'text-muted-foreground/70' : undefined}>
            {i > 0 ? ' · ' : ''}{getRoleLabel(r)}
          </span>
        ))}
      </td>
      <td className="relative py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6 whitespace-nowrap">
        {isMobile ? <MobileActions /> : <DesktopActions />}
      </td>
    </tr>
  );
};

export default UserTableRow;
