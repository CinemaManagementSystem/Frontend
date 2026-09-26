import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CircleAlert, Mail, Lock, LogIn, ShieldCheck, RefreshCw, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/Input/Input';
import { Button } from '@/components/ui/Button/Button';
import { useAuthStore } from '@/store/authStore';
import { getApiErrorMessage } from '@/services/apiClient';
import { useTranslation } from 'react-i18next';

function safeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  if ([...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return null;
  return value;
}

export const LoginForm: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, loginWithGoogle, sendOtp, verifyOtp, isAuthLoading } = useAuthStore();

  const alertRef = useRef<HTMLDivElement>(null);

  const [authMode, setAuthMode] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // OTP state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpStep, setOtpStep] = useState<'email' | 'code'>('email');
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Google Modal fallback state
  const [showDevGoogleModal, setShowDevGoogleModal] = useState(false);
  const [devGoogleEmail, setDevGoogleEmail] = useState('');

  useEffect(() => {
    if (error) alertRef.current?.focus();
  }, [error]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => setOtpCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const handleSuccessfulAuth = (role?: string) => {
    const isStaff = role === 'ADMIN' || role === 'STAFF';
    const returnPath = safeReturnPath(searchParams.get('redirect'));
    navigate(returnPath ?? (isStaff ? '/admin/dashboard' : '/'), { replace: true });
  };

  // Initialize Google Identity Services
  useEffect(() => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!googleClientId) return;

    interface GoogleAccountsId {
      initialize: (config: {
        client_id: string;
        callback: (res: { credential: string }) => void;
        auto_select?: boolean;
      }) => void;
      renderButton?: (el: HTMLElement, config: Record<string, unknown>) => void;
      prompt?: (cb?: (notif: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean; getNotDisplayedReason?: () => string }) => void) => void;
    }

    const initGoogleGsi = () => {
      const google = (window as unknown as { google?: { accounts?: { id?: GoogleAccountsId } } }).google;
      if (google?.accounts?.id) {
        try {
          google.accounts.id.initialize({
            client_id: googleClientId,
            auto_select: false,
            callback: async (response) => {
              if (response?.credential) {
                setError('');
                try {
                  const user = await loginWithGoogle(response.credential);
                  handleSuccessfulAuth(user.role);
                } catch (err) {
                  setError(getApiErrorMessage(err, 'Google sign in'));
                }
              }
            },
          });
        } catch {
          // ignore GSI init errors
        }
      }
    };


    const win = window as unknown as { google?: { accounts?: { id?: GoogleAccountsId } } };
    if (win.google?.accounts?.id) {
      initGoogleGsi();
    } else {
      const interval = setInterval(() => {
        if (win.google?.accounts?.id) {
          clearInterval(interval);
          initGoogleGsi();
        }
      }, 250);
      return () => clearInterval(interval);
    }
  }, []);


  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please fill in both username/email and password');
      return;
    }

    setError('');
    try {
      const user = await login(identifier.trim(), password);
      handleSuccessfulAuth(user.role);
    } catch (err) {
      setError(getApiErrorMessage(err, 'sign in'));
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpEmail.trim() || !otpEmail.includes('@')) {
      setError('Please enter a valid email address to receive your verification code');
      return;
    }

    setError('');
    try {
      await sendOtp(otpEmail.trim());
      setOtpStep('code');
      setOtpCooldown(60);
    } catch (err) {
      setError(getApiErrorMessage(err, 'request code'));
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code');
      return;
    }

    setError('');
    try {
      const user = await verifyOtp(otpEmail.trim(), otpCode.trim());
      handleSuccessfulAuth(user.role);
    } catch (err) {
      setError(getApiErrorMessage(err, 'verify code'));
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    const google = (window as unknown as { google?: { accounts?: { id?: {
      prompt?: (cb?: (notif: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void) => void;
    } } } }).google;

    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (google?.accounts?.id?.prompt && clientId) {
      google.accounts.id.prompt((notification) => {
        if (notification?.isNotDisplayed?.() || notification?.isSkippedMoment?.()) {
          setDevGoogleEmail(identifier || otpEmail || 'ngetmeas285@gmail.com');
          setShowDevGoogleModal(true);
        }
      });
    } else {
      setDevGoogleEmail(identifier || otpEmail || 'ngetmeas285@gmail.com');
      setShowDevGoogleModal(true);
    }
  };



  const handleDevGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devGoogleEmail.trim() || !devGoogleEmail.includes('@')) {
      setError('Please enter a valid Google email address');
      return;
    }

    setShowDevGoogleModal(false);
    setError('');
    try {
      const targetEmail = devGoogleEmail.trim().toLowerCase();
      const mockPayload = {
        email: targetEmail,
        email_verified: true,
        name: targetEmail.split('@')[0],
        sub: 'google_mock_' + Math.abs(Array.from(targetEmail).reduce((acc, char) => (acc << 5) - acc + char.charCodeAt(0), 0) || Date.now()),
      };
      const mockCredential = 'MOCK_GOOGLE_' + btoa(JSON.stringify(mockPayload));
      const user = await loginWithGoogle(mockCredential);
      handleSuccessfulAuth(user.role);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Google sign in'));
    }
  };

  return (
    <div className="space-y-4">
      {/* Auth Mode Tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#14151c] p-1 border border-white/10">
        <button
          type="button"
          onClick={() => { setAuthMode('password'); setError(''); }}
          className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
            authMode === 'password'
              ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/25'
              : 'text-muted-foreground hover:text-white'
          }`}
        >
          {t('auth.passwordAuth', 'Password')}
        </button>
        <button
          type="button"
          onClick={() => { setAuthMode('otp'); setError(''); }}
          className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            authMode === 'otp'
              ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/25'
              : 'text-muted-foreground hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {t('auth.otpAuth', 'Email Code (OTP)')}
        </button>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div
          ref={alertRef}
          role="alert"
          tabIndex={-1}
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400 flex items-start gap-2 focus:outline-none focus:ring-1 focus:ring-red-500"
        >
          <CircleAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* PASSWORD AUTH MODE */}
      {authMode === 'password' && (
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <Input
            label="Username or Email"
            name="identifier"
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (error) setError('');
            }}
            disabled={isAuthLoading}
            icon={<Mail className="w-4 h-4 text-muted-foreground" />}
            placeholder="e.g. admin@cinema.com"
          />

          <Input
            label="Password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            disabled={isAuthLoading}
            icon={<Lock className="w-4 h-4 text-muted-foreground" />}
            placeholder="Enter your password"
          />

          <div className="flex items-center justify-between text-[11px] text-muted-foreground/80 pt-0.5">
            <span>Demo: <strong>admin</strong> / <strong>Admin123</strong>, <strong>user</strong> / <strong>User123</strong></span>
          </div>

          <Button
            type="submit"
            disabled={isAuthLoading}
            className="w-full bg-[#E50914] hover:bg-[#ff1f2d] text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg shadow-[#E50914]/30 flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            {isAuthLoading ? 'Signing in...' : t('login', 'Sign In')}
          </Button>
        </form>
      )}

      {/* OTP AUTH MODE */}
      {authMode === 'otp' && (
        <div className="space-y-4">
          {otpStep === 'email' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <Input
                label="Your Email Address"
                name="otpEmail"
                type="email"
                required
                autoComplete="email"
                value={otpEmail}
                onChange={(e) => {
                  setOtpEmail(e.target.value);
                  if (error) setError('');
                }}
                disabled={isAuthLoading}
                icon={<Mail className="w-4 h-4 text-muted-foreground" />}
                placeholder="e.g. ngetmeas285@gmail.com"
              />

              <Button
                type="submit"
                disabled={isAuthLoading || !otpEmail.trim()}
                className="w-full bg-[#E50914] hover:bg-[#ff1f2d] text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg shadow-[#E50914]/30 flex items-center justify-center gap-2"
              >
                <Mail className="w-4 h-4" />
                {isAuthLoading ? 'Sending Code...' : 'Send Verification Code'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl bg-[#14151c] border border-white/10 p-3.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Sent to your Gmail</span>
                    <span className="font-semibold text-white">{otpEmail}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setOtpStep('email'); setOtpCode(''); setError(''); }}
                  className="text-primary hover:underline text-xs font-semibold"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Enter 6-digit Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  disabled={isAuthLoading}
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;"
                  className="w-full text-center text-2xl font-mono tracking-[0.5em] py-2.5 rounded-xl border border-white/10 bg-background focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent text-foreground placeholder:text-muted-foreground/40 shadow-inner"
                  autoFocus
                />
              </div>



              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Code expires in 5 minutes</span>
                {otpCooldown > 0 ? (
                  <span>Resend in {otpCooldown}s</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={isAuthLoading}
                    className="text-primary hover:underline inline-flex items-center gap-1 font-semibold"
                  >
                    <RefreshCw className="w-3 h-3" /> Resend
                  </button>
                )}
              </div>

              <Button
                type="submit"
                disabled={isAuthLoading || otpCode.length !== 6}
                className="w-full bg-[#E50914] hover:bg-[#ff1f2d] text-white py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg shadow-[#E50914]/30 flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {isAuthLoading ? 'Verifying...' : 'Verify & Sign In'}
              </Button>
            </form>
          )}
        </div>
      )}

      {/* Divider */}
      <div className="relative my-3 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border"></div>
        </div>
        <span className="relative bg-card px-3 text-xs uppercase tracking-wider text-muted-foreground">
          {t('auth.orContinueWith', 'or continue with')}
        </span>
      </div>

      {/* Modern Google Sign In Button */}
      <div className="w-full">
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isAuthLoading}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-white/10 bg-[#161822] hover:bg-[#1f2230] hover:border-white/20 active:scale-[0.99] text-white text-xs sm:text-sm font-semibold tracking-wide transition-all shadow-lg hover:shadow-black/40 focus:outline-none focus:ring-2 focus:ring-[#E50914] disabled:opacity-50"
        >
          <div className="w-5 h-5 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.02h3.87c2.26-2.09 3.67-5.17 3.67-9.12z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.02c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.12C3.29 21.36 7.35 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.61H1.26C.46 8.22 0 10.05 0 12s.46 3.78 1.26 5.39l4.01-3.12z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.29 2.64 1.26 6.61l4.01 3.12c.95-2.85 3.6-4.98 6.73-4.98z"
              />
            </svg>
          </div>
          <span>{t('auth.googleSignIn', 'Sign in with Google')}</span>
        </button>
      </div>


      {/* Dev Mode Google Modal (Replaces ugly browser window.prompt) */}
      {showDevGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#181920] border border-[#2a2d3d] rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowDevGoogleModal(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-card border border-border">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.02h3.87c2.26-2.09 3.67-5.17 3.67-9.12z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.02c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.12C3.29 21.36 7.35 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.27 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.61H1.26C.46 8.22 0 10.05 0 12s.46 3.78 1.26 5.39l4.01-3.12z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.29 2.64 1.26 6.61l4.01 3.12c.95-2.85 3.6-4.98 6.73-4.98z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Sign In with Google</h3>
                <p className="text-xs text-muted-foreground">Select or enter Google email</p>
              </div>
            </div>

            <form onSubmit={handleDevGoogleSubmit} className="space-y-4">
              <Input
                label="Google Email"
                name="devGoogleEmail"
                type="email"
                required
                value={devGoogleEmail}
                onChange={(e) => {
                  setDevGoogleEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="ngetmeas285@gmail.com"
                icon={<Mail className="w-4 h-4 text-muted-foreground" />}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDevGoogleModal(false)}
                  className="flex-1 py-2 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isAuthLoading}
                  className="flex-1 py-2 text-xs font-bold bg-[#E50914] hover:bg-[#ff1f2d] text-white"
                >
                  {isAuthLoading ? 'Signing in...' : 'Continue'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
