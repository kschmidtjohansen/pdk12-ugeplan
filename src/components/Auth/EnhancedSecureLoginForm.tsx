import { Link } from 'react-router-dom';
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/TranslationContext';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertTriangle, Eye, EyeOff, CheckCircle2, WifiOff, ArrowRight, Fingerprint } from 'lucide-react';
import { isPasskeyAvailable } from '@/components/Profile/BiometricLoginDialog';
import { toast } from 'sonner';

interface EnhancedSecureLoginFormProps {
  onSuccess?: () => void;
  onBusyChange?: (busy: boolean) => void;
}

const REMEMBER_KEY = 'auth_remember_me';
const LAST_EMAIL_KEY = 'auth_last_email';

/** Light check for the field's tick mark only; the server decides what is valid. */
export const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

type ErrorKind = 'invalid' | 'network' | 'timeout' | 'locked' | 'required' | 'unknown';

const classifyError = (raw: unknown): ErrorKind => {
  const msg = (raw && typeof raw === 'object' && 'message' in raw)
    ? String((raw as { message: unknown }).message ?? '').toLowerCase()
    : String(raw ?? '').toLowerCase();

  if (!msg) return 'unknown';
  if (msg.includes('invalid') && (msg.includes('credential') || msg.includes('login'))) return 'invalid';
  if (msg.includes('email not confirmed') || msg.includes('not confirmed')) return 'invalid';
  if (msg.includes('network') || msg.includes('failed to fetch') || msg.includes('fetch')) return 'network';
  if (msg.includes('timeout') || msg.includes('timed out')) return 'timeout';
  if (msg.includes('rate') || msg.includes('too many')) return 'locked';
  return 'unknown';
};

export const EnhancedSecureLoginForm: React.FC<EnhancedSecureLoginFormProps> = ({
  onSuccess,
  onBusyChange,
}) => {
  const [email, setEmail] = useState(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem(LAST_EMAIL_KEY) ?? '' : ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [errorText, setErrorText] = useState<string>('');
  const [success, setSuccess] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [loginTimeout, setLoginTimeout] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const v = window.localStorage.getItem(REMEMBER_KEY);
    return v === null ? true : v === '1';
  });
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const [passkeyAvailable] = useState(isPasskeyAvailable);
  const [capsLock, setCapsLock] = useState(false);
  const [shake, setShake] = useState(false);
  const emailOk = looksLikeEmail(email);
  // The shake class is removed again after the animation (220 ms), so the next wrong try shakes too.
  useEffect(() => {
    if (!shake) return;
    const id = window.setTimeout(() => setShake(false), 260);
    return () => window.clearTimeout(id);
  }, [shake]);
  const onPasswordKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') setCapsLock(e.getModifierState('CapsLock'));
  };

  useEffect(() => {
    onBusyChange?.(isLoading || isPasskeyLoading);
  }, [isLoading, isPasskeyLoading, onBusyChange]);

  const emailRef = useRef<HTMLInputElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);

  const { login, loginWithPasskey } = useAuth();
  const { t, currentLanguage } = useTranslation();
  const isDanish = currentLanguage === 'da';

  const maxAttempts = 5;
  const isBlocked = attempts >= maxAttempts;

  // Track network status
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist "remember me" choice immediately so the supabase storage adapter picks it up
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(REMEMBER_KEY, rememberMe ? '1' : '0');
  }, [rememberMe]);

  // Auto-focus email on mount for keyboard users
  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  // Move focus to error region when a new error appears (screen-reader friendly)
  useEffect(() => {
    if (errorKind && errorRef.current) {
      errorRef.current.focus();
    }
  }, [errorKind]);

  const setError = (kind: ErrorKind, fallbackText?: string) => {
    setErrorKind(kind);
    const text = (() => {
      switch (kind) {
        case 'invalid':
          return isDanish
            ? 'Ugyldig email eller adgangskode. Tjek dine oplysninger og prøv igen.'
            : 'Invalid email or password. Check your details and try again.';
        case 'network':
          return isDanish
            ? 'Ingen internetforbindelse. Tjek dit netværk og prøv igen.'
            : 'No internet connection. Check your network and try again.';
        case 'timeout':
          return t('login.timeout');
        case 'locked':
          return t('login.tooManyAttemptsLock');
        case 'required':
          return t('login.requiredFields');
        default:
          return fallbackText || t('login.unexpectedError');
      }
    })();
    setErrorText(text);
  };

  const clearError = () => {
    setErrorKind(null);
    setErrorText('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLoginTimeout(false);
    setSuccess(false);

    if (isBlocked) {
      setError('locked');
      return;
    }
    if (!email || !password) {
      setError('required');
      return;
    }
    if (!isOnline) {
      setError('network');
      return;
    }

    if (import.meta.env.DEV) console.log('[LoginForm] Attempting login');
    setIsLoading(true);

    let timedOut = false;
    const loginTimeoutId = setTimeout(() => {
      timedOut = true;
      setLoginTimeout(true);
      setIsLoading(false);
      setError('timeout');
    }, 15000);

    try {
      const result = await login(email, password);
      clearTimeout(loginTimeoutId);

      // If timeout already fired, do not overwrite the timeout state with stale results
      if (timedOut) return;

      if (result.error) {
        if (import.meta.env.DEV) console.log('[LoginForm] Login failed:', result.error);
        const kind = classifyError(result.error);
        setAttempts((prev) => prev + 1);
        setError(kind === 'unknown' ? 'invalid' : kind);
        setShake(true);
        if (attempts >= 3) {
          toast.error(
            isDanish ? 'For mange mislykkede forsøg' : 'Too many failed attempts',
            {
              description: isDanish
                ? `Du har ${Math.max(0, maxAttempts - attempts - 1)} forsøg tilbage.`
                : `${Math.max(0, maxAttempts - attempts - 1)} attempts left.`,
            }
          );
        }
      } else {
        if (import.meta.env.DEV) console.log('[LoginForm] Auth successful, proceeding...');
        setAttempts(0);
        clearError();
        setSuccess(true);
        // Prefill the email field on the next visit
        window.localStorage.setItem(LAST_EMAIL_KEY, email.trim().toLowerCase());
        toast.success(isDanish ? 'Du er logget ind' : 'You are signed in', {
          description: isDanish ? 'Omdirigerer til ugeplan…' : 'Redirecting to your planner…',
        });
        // Let LoginPage handle navigation when userDataLoaded becomes true.
        // Avoid hard window.location.replace to prevent race with the SPA navigate().
        onSuccess?.();
      }
    } catch (err) {
      clearTimeout(loginTimeoutId);
      if (timedOut) return;
      if (import.meta.env.DEV) console.error('[LoginForm] Login error:', err);
      setAttempts((prev) => prev + 1);
      const kind = classifyError(err);
      setError(kind === 'unknown' ? (isOnline ? 'unknown' : 'network') : kind);
    } finally {
      if (!timedOut) setIsLoading(false);
    }
  };

  const handlePasskeyLogin = async () => {
    if (!isOnline) {
      setError('network');
      return;
    }
    clearError();
    setIsPasskeyLoading(true);
    try {
      const result = await loginWithPasskey();
      if (!result.error) {
        setAttempts(0);
        setSuccess(true);
        toast.success(isDanish ? 'Du er logget ind' : 'You are signed in', {
          description: isDanish ? 'Omdirigerer til ugeplan…' : 'Redirecting to your planner…',
        });
        onSuccess?.();
      }
      // Ved fejl viser AuthContext dialogen "Prøv igen / fortsæt med adgangskode".
    } finally {
      setIsPasskeyLoading(false);
    }
  };

  return (
    <div className="w-full mx-auto space-y-5">
        {/* Network banner */}
        {!isOnline && (
          <Alert variant="destructive" className="animate-fade-in" role="status">
            <WifiOff className="h-4 w-4" />
            <AlertDescription>
              {isDanish
                ? 'Du er offline. Login kræver internetforbindelse.'
                : 'You are offline. Sign-in requires an internet connection.'}
            </AlertDescription>
          </Alert>
        )}

        {isBlocked && (
          <Alert variant="destructive" className="animate-fade-in" role="alert">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{t('login.tooManyAttemptsLock')}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="animate-fade-in border-success/40 bg-success-soft text-success-soft-foreground" role="status">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              {isDanish ? 'Login lykkedes — omdirigerer…' : 'Sign-in successful — redirecting…'}
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className={`facet-flow space-y-4 ${shake ? 'login-shake' : ''}`} noValidate aria-describedby={errorKind ? 'login-error' : undefined}>
          {passkeyAvailable && (
            <>
              <Button
                type="button"
                                className="login-passkey w-full h-auto sm:h-auto min-h-12 py-3 rounded-[14px] font-bold shadow-[inset_0_1px_0_hsl(0_0%_100%/0.45),0_12px_24px_-12px_hsl(var(--primary)/0.8)] transition-all duration-150 motion-safe:active:scale-[0.98]"
                onClick={handlePasskeyLogin}
                disabled={isLoading || isPasskeyLoading || isBlocked || !isOnline}
                aria-busy={isPasskeyLoading}
              >
                {isPasskeyLoading ? (
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground/40 border-t-primary-foreground" />
                    <span>{isDanish ? 'Bekræft på enheden…' : 'Confirm on your device…'}</span>
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2 whitespace-normal text-left">
                    <Fingerprint className="login-fingerprint h-5 w-5 shrink-0" aria-hidden />
                    <span>{isDanish ? 'Log ind med Face ID / fingeraftryk' : 'Sign in with Face ID / fingerprint'}</span>
                  </span>
                )}
              </Button>
              <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
                <span className="h-px flex-1 bg-border" />
                {isDanish ? 'eller med e-mail' : 'or with email'}
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <div className="space-y-1.5 group">
            <Label htmlFor="email" className="text-[13px] font-semibold text-foreground">{isDanish ? 'E-mail' : 'Email'}</Label>
            <div className="relative">
            <Input
              id="email"
              className="h-12 px-4 pr-11 rounded-xl bg-card border-border shadow-[inset_0_1px_2px_hsl(222_46%_11%/0.04)] transition-all duration-300 focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:border-primary"
              ref={emailRef}
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (errorKind) clearError(); }}
              placeholder={t('login.emailPlaceholder')}
              required
              disabled={isLoading || isBlocked}
              autoComplete="email"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="email"
              aria-invalid={errorKind === 'invalid' || errorKind === 'required'}
              aria-required="true"
            />
            <CheckCircle2
              aria-hidden
              data-testid="email-ok"
              data-show={emailOk && !errorKind ? 'true' : 'false'}
              className="facet-field-ok pointer-events-none absolute inset-y-0 right-3.5 my-auto h-5 w-5 text-success-soft-foreground"
            />
            </div>
          </div>

          <div className="space-y-1.5 group">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-[13px] font-semibold text-foreground">{t('common.password')}</Label>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (errorKind) clearError(); }}
                required
                disabled={isLoading || isBlocked}
                autoComplete="current-password"
                onKeyDown={onPasswordKey}
                onKeyUp={onPasswordKey}
                onBlur={() => setCapsLock(false)}
                placeholder={isDanish ? 'Din adgangskode' : 'Your password'}
                aria-invalid={errorKind === 'invalid' || errorKind === 'required'}
                aria-required="true"
                className="h-12 px-4 pr-10 rounded-xl bg-card border-border shadow-[inset_0_1px_2px_hsl(222_46%_11%/0.04)] transition-all duration-300 focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:border-primary"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                disabled={isLoading || isBlocked}
                aria-label={
                  showPassword
                    ? isDanish ? 'Skjul adgangskode' : 'Hide password'
                    : isDanish ? 'Vis adgangskode' : 'Show password'
                }
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </Button>
            </div>
            {capsLock && (
              <p role="status" className="facet-rise flex items-center gap-1.5 text-xs font-semibold text-warning-soft-foreground">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                {isDanish ? 'Caps Lock er slået til' : 'Caps Lock is on'}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="remember-me" className="flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
              <Checkbox
                id="remember-me"
                checked={rememberMe}
                onCheckedChange={(v) => setRememberMe(v === true)}
                disabled={isLoading || isBlocked}
                aria-label={isDanish ? 'Husk mig på denne enhed' : 'Remember me on this device'}
              />
              <span>{isDanish ? 'Husk mig' : 'Remember me'}</span>
            </label>
            <Link to="/password-reset" className="rounded text-[13px] font-semibold text-primary-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {isDanish ? 'Glemt adgangskode?' : 'Forgot password?'}
            </Link>
          </div>

          {errorKind && (
            <div
              id="login-error"
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              aria-live="assertive"
              className="outline-none"
            >
              <Alert variant="destructive" className="animate-fade-in">
                {errorKind === 'network' ? <WifiOff className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                <AlertDescription>
                  {errorText}
                  {loginTimeout && (
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="ml-2 underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    >
                      {t('login.refreshPage')}
                    </button>
                  )}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {attempts > 0 && !isBlocked && !errorKind && (
            <Alert className="animate-fade-in" role="status">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {t('login.failedAttempts', {
                  count: String(attempts),
                  remaining: String(maxAttempts - attempts),
                })}
              </AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            variant={passkeyAvailable ? 'secondary' : 'default'}
            className={`login-submit relative overflow-hidden w-full h-12 sm:h-12 rounded-[14px] font-bold transition-all duration-150 motion-safe:active:scale-[0.98] group ${success ? 'bg-success-soft text-success-soft-foreground shadow-none hover:bg-success-soft disabled:opacity-100' : ''}`}
            disabled={isLoading || isBlocked || loginTimeout || !isOnline || success}
            aria-busy={isLoading}
          >
            {success ? (
              <span className="flex items-center justify-center gap-2">
                <CheckCircle2 className="facet-pop h-5 w-5" aria-hidden />
                {isDanish ? 'Logget ind' : 'Signed in'}
              </span>
            ) : isLoading ? (
              <span className="flex items-center gap-2">
                <span aria-hidden className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground/40 border-t-primary-foreground" />
                <span>{t('login.buttonLoading')}</span>
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                {t('login.button')}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            )}
          </Button>

        </form>
    </div>
  );
};
