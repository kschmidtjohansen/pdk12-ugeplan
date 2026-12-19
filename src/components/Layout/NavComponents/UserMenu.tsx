
import React, { useState, useEffect } from 'react';
import { LogIn, Camera, Lock, Crown, Building2, Layers, Sun, Moon, Monitor, Bell, Fingerprint, RotateCcw, SunMedium, Wind } from 'lucide-react';
import { useCalmMotion } from '@/hooks/useCalmMotion';
import { useSollys } from '@/hooks/useSollys';
import { ClearCacheDialog } from '@/components/Dashboard/ClearCacheButton';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useTranslation } from '@/context/TranslationContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';
import { languageNames } from '../../../translations';
import PasswordChangeDialog from '../../Profile/PasswordChangeDialog';
import ProfilePictureDialog from '../../Profile/ProfilePictureDialog';
import NotificationPreferencesDialog from '../../Profile/NotificationPreferencesDialog';
import BiometricLoginDialog from '../../Profile/BiometricLoginDialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth, UserRole } from '@/context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';

interface UserMenuProps {
  user: any;
  currentLanguage: string;
  setLanguage: (lang) => void;
  handleLogout: () => void;
  /** avatar (default): round button. card: avatar, name and role, for the sidebar foot. */
  variant?: 'avatar' | 'card';
  /** card variant in a collapsed sidebar: avatar only. */
  collapsed?: boolean;
}

const UserMenu: React.FC<UserMenuProps> = ({
  user,
  currentLanguage,
  setLanguage,
  handleLogout,
  variant = 'avatar',
  collapsed = false,
}) => {
  const { t } = useTranslation();
  const { isDemoMode, demoRole, setDemoRole, userDataLoaded, isAdmin, isSkadeleder } = useAuth();
  const { userDepartments, selectedDepartmentId, switchDepartment, userSubDepartments, selectedSubDepartmentId, setSelectedSubDepartmentId } = useDepartment();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [profilePictureDialogOpen, setProfilePictureDialogOpen] = useState(false);
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [biometricDialogOpen, setBiometricDialogOpen] = useState(false);
  const [clearCacheOpen, setClearCacheOpen] = useState(false);
  const [sollys, setSollys] = useSollys();
  const [calm, setCalm] = useCalmMotion();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState<string | null>(null);
  const { scheme, setScheme } = useColorScheme();
  const schemeLabel = scheme === 'light' ? t('ui.lightTheme') : scheme === 'dark' ? t('ui.darkTheme') : t('ui.systemTheme');
  const SchemeIcon = scheme === 'light' ? Sun : scheme === 'dark' ? Moon : Monitor;

  const getInitials = (name: string): string => {
    return name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2);
  };

  // Fetch user profile data including avatar and job title
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (user?.id) {
        try {
          const { data, error } = await supabase
            .from('profiles')
            .select('avatar_url, job_title')
            .eq('id', user.id)
            .single();
          
          if (data && !error) {
            if (data.avatar_url) setAvatarUrl(data.avatar_url);
            if (data.job_title) setJobTitle(data.job_title);
          }
        } catch (err) {
          if (import.meta.env.DEV) console.log('Error fetching user profile:', err);
        }
      }
    };
    fetchUserProfile();
  }, [user?.id]);

  const handleAvatarUpdate = (newAvatarUrl: string | null) => {
    setAvatarUrl(newAvatarUrl);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {variant === 'card' ? (
            <Button variant="ghost" className={cn('h-auto w-full justify-start gap-2.5 rounded-control px-2 py-2 text-left hover:bg-sidebar-accent', collapsed && 'justify-center px-0')} aria-label={user?.name || 'Bruger'}>
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback className="facet-user-avatar text-xs font-bold">
                  {!userDataLoaded ? '...' : (user?.name ? getInitials(user.name) : 'U')}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] font-semibold text-foreground">{user?.name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">{jobTitle || (user?.role ? t(`common.roles.${user.role}`) : '')}</span>
                </span>
              )}
            </Button>
          ) : (
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-7 w-7 profile-avatar">
              <AvatarImage src={avatarUrl || undefined} />
              <AvatarFallback>
                {!userDataLoaded ? '...' : (user?.name ? getInitials(user.name) : 'U')}
              </AvatarFallback>
            </Avatar>
          </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align={variant === 'card' ? 'start' : 'end'} side={variant === 'card' ? 'top' : 'bottom'} className="w-56 max-h-[75dvh] overflow-y-auto overscroll-contain">
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {!userDataLoaded ? 'Loading...' : user?.name}
                {isDemoMode && <span className="ml-2 px-2 py-0.5 text-xs bg-warning-soft text-warning-soft-foreground rounded-full">DEMO</span>}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {!userDataLoaded ? 'Loading...' : (jobTitle || user?.role)}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          {/* Department Selector */}
          {userDepartments.length > 1 && (
            <>
              <DropdownMenuLabel className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                {t('common.department') || 'Afdeling'}
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup value={selectedDepartmentId || ''} onValueChange={(value) => switchDepartment(value)}>
                {userDepartments.map((dept) => (
                  <DropdownMenuRadioItem key={dept.id} value={dept.id} className="cursor-pointer">
                    {dept.name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              {userSubDepartments.length > 0 && (
                <>
                  <DropdownMenuLabel className="flex items-center gap-2 pt-1">
                    <Layers className="h-4 w-4 text-muted-foreground" />
                    {t('common.subDepartment') || 'Underafdeling'}
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={selectedSubDepartmentId || ''} onValueChange={(value) => setSelectedSubDepartmentId(value || null)}>
                    {(isAdmin || isSkadeleder) && (
                      <DropdownMenuRadioItem value="" className="cursor-pointer">
                        {t('common.all') || 'Alle'}
                      </DropdownMenuRadioItem>
                    )}
                    {userSubDepartments.map((sub) => (
                      <DropdownMenuRadioItem key={sub.id} value={sub.id} className="cursor-pointer">
                        {sub.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </>
              )}
              <DropdownMenuSeparator />
            </>
          )}
          
          {/* Demo Role Switching */}
          {isDemoMode && (
            <>
              <DropdownMenuLabel className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-warning" />
                {t('ui.demoRole')}
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup value={demoRole || 'administrator'} onValueChange={(value) => setDemoRole(value as UserRole)}>
                <DropdownMenuRadioItem value="administrator" className="cursor-pointer">
                  Administrator
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="skadeleder" className="cursor-pointer">
                  Skadeleder
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="servicemedarbejder" className="cursor-pointer">
                  Servicemedarbejder
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
            </>
          )}
          
          {/* Profile Options */}
          <DropdownMenuLabel>{t('profile.profileSettings')}</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setProfilePictureDialogOpen(true)} className="cursor-pointer">
            <Camera className="mr-2 h-4 w-4" />
            <span>{t('profile.changeProfilePicture')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setPasswordDialogOpen(true)} className="cursor-pointer">
            <Lock className="mr-2 h-4 w-4" />
            <span>{t('profile.changePassword')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setNotificationDialogOpen(true)} className="cursor-pointer">
            <Bell className="mr-2 h-4 w-4" />
            <span>{t('profile.notificationSettings')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setBiometricDialogOpen(true)} className="cursor-pointer">
            <Fingerprint className="mr-2 h-4 w-4" />
            <span>{currentLanguage === 'da' ? 'Hurtig login (Face ID / fingeraftryk)' : 'Quick sign-in (Face ID / fingerprint)'}</span>
          </DropdownMenuItem>
          {/* moved here from the dashboard: a fix for a stuck app, not a daily action */}
          <DropdownMenuItem onClick={() => setClearCacheOpen(true)} className="cursor-pointer">
            <RotateCcw className="mr-2 h-4 w-4" />
            <span>{t('dashboard.clearCache.button')}</span>
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />

          {/* Theme Selector */}
          <DropdownMenuLabel className="flex items-center gap-2">
            <SchemeIcon key={scheme} className="facet-pop h-4 w-4" />
            {schemeLabel}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value={scheme} onValueChange={(v) => setScheme(v as 'light' | 'dark' | 'system')}>
            <DropdownMenuRadioItem value="light" className="cursor-pointer">{t('ui.lightTheme')}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark" className="cursor-pointer">{t('ui.darkTheme')}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system" className="cursor-pointer">System</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuCheckboxItem checked={sollys} onCheckedChange={(v) => setSollys(v === true)} className="cursor-pointer">
            <SunMedium className="mr-2 h-4 w-4" aria-hidden />
            <span className="flex flex-col">
              <span>{t('ui.sollys')}</span>
              <span className="text-xs text-muted-foreground">{t('ui.sollysHint')}</span>
            </span>
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked={calm} onCheckedChange={(v) => setCalm(v === true)} className="cursor-pointer">
            <Wind className="mr-2 h-4 w-4" aria-hidden />
            <span className="flex flex-col">
              <span>{currentLanguage === 'en' ? 'Less animation' : 'Færre animationer'}</span>
              <span className="text-xs text-muted-foreground">{currentLanguage === 'en' ? 'Calm movement and no vibration' : 'Rolig bevægelse og ingen vibration'}</span>
            </span>
          </DropdownMenuCheckboxItem>

          <DropdownMenuSeparator />

          {/* Language Selector */}
          <DropdownMenuLabel>{t('common.language')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={currentLanguage} onValueChange={val => setLanguage(val as 'en' | 'da')}>
            {Object.entries(languageNames).map(([code, name]) => (
              <DropdownMenuRadioItem key={code} value={code} className="cursor-pointer">
                {name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleLogout}
            className="cursor-pointer sticky bottom-0 bg-popover border-t"
          >
            <LogIn className="mr-2 h-4 w-4 rotate-180" />
            <span>{t('common.logout')}</span>
          </DropdownMenuItem>

        </DropdownMenuContent>
      </DropdownMenu>

      <NotificationPreferencesDialog
        open={notificationDialogOpen}
        onOpenChange={setNotificationDialogOpen}
      />

      <BiometricLoginDialog
        open={biometricDialogOpen}
        onOpenChange={setBiometricDialogOpen}
      />
      <ClearCacheDialog open={clearCacheOpen} onOpenChange={setClearCacheOpen} />

      <PasswordChangeDialog 
        isOpen={passwordDialogOpen} 
        onClose={() => setPasswordDialogOpen(false)} 
      />

      <ProfilePictureDialog 
        open={profilePictureDialogOpen} 
        onOpenChange={setProfilePictureDialogOpen} 
        currentAvatarUrl={avatarUrl} 
        userName={user?.name || ''} 
        onAvatarUpdate={handleAvatarUpdate} 
      />
    </>
  );
};

export default UserMenu;
