import React, { useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Sprout,
  User,
} from 'lucide-react';
import farmerHero from '@/assets/farmer-tomato-sunrise.jpg';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useAuth } from '@/context/AuthContext';
import { confirmPasswordReset } from '@/services/authService';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthPageProps {
  initialMode?: AuthMode;
  redirectTarget?: string;
  onSuccess: (target: string) => void;
  onBackHome: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  redirectTarget = 'overview',
  onSuccess,
  onBackHome,
}) => {
  const prefersReduced = useReducedMotion();
  const { login, register, refreshSession } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Login state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);

  // Reset password state
  const [resetUsername, setResetUsername] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPw, setResetNewPw] = useState('');

  // Subtle mouse parallax on left 40% image
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const parallaxX = useTransform(mouseX, [-0.5, 0.5], prefersReduced ? [0, 0] : [-12, 12]);
  const parallaxY = useTransform(mouseY, [-0.5, 0.5], prefersReduced ? [0, 0] : [-12, 12]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const switchMode = (next: AuthMode) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIssuedRecoveryCode(null);
    setMode(next);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await login({
        username: loginUsername,
        password: loginPassword,
        remember_me: rememberMe,
      });
      onSuccess(redirectTarget);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (regPassword !== regConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await register({
        full_name: regName,
        username: regUsername,
        password: regPassword,
      });
      if (res.recovery_code) {
        setIssuedRecoveryCode(res.recovery_code);
      } else {
        onSuccess(redirectTarget);
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const res = await confirmPasswordReset(resetUsername, resetCode, resetNewPw);
      const nextNote = res.new_recovery_code
        ? `${res.message} New code: ${res.new_recovery_code}`
        : res.message;
      setInfoMsg(nextNote);
      setResetCode('');
      setResetNewPw('');
      setLoginUsername(resetUsername);
      setMode('login');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="flex min-h-screen flex-col bg-[#FFF8ED] lg:flex-row"
    >
      {/* Left 40% Cinematic Agricultural Panel (Top banner on mobile) */}
      <div
        onMouseMove={handleMouseMove}
        className="relative h-60 w-full overflow-hidden bg-[#103D29] sm:h-72 lg:h-auto lg:min-h-screen lg:w-[40%]"
      >
        <motion.div
          style={{ x: parallaxX, y: parallaxY }}
          animate={prefersReduced ? undefined : { scale: [1.04, 1.11, 1.04] }}
          transition={
            prefersReduced
              ? undefined
              : { duration: 22, repeat: Infinity, ease: 'easeInOut' }
          }
          className="absolute inset-0"
        >
          <img
            src={farmerHero}
            alt="Indian farmer holding freshly harvested tomatoes at sunrise"
            className="h-full w-full object-cover object-center"
          />
        </motion.div>

        <div className="absolute inset-0 bg-gradient-to-t from-[#103D29]/95 via-[#174D35]/55 to-[#103D29]/30" />

        <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white sm:p-8 lg:p-10">
          <div className="flex items-center gap-3">
            <AnimatedLogo size={46} />
            <div>
              <div className="text-lg font-bold tracking-tight text-white">
                AgriPulse <span className="text-[#F4A340]">AI</span>
              </div>
              <div className="text-[11px] font-medium text-[#FFE2AD]/90">
                Agricultural Market Intelligence
              </div>
            </div>
          </div>

          <div className="max-w-md space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#FFE2AD] backdrop-blur-md">
              <Sprout className="h-3.5 w-3.5" />
              Karnataka Mandi Network
            </span>
            <h2 className="text-xl font-bold leading-snug text-white sm:text-2xl lg:text-3xl">
              Empowering Farmers, Connecting Markets.
            </h2>
            <p className="hidden text-xs leading-relaxed text-white/85 sm:block">
              Access live AGMARKNET rates, 14-day price forecasts, storage-aware supply alerts,
              and budget-optimized market recommendations.
            </p>
          </div>
        </div>
      </div>

      {/* Right 60% Form Panel */}
      <div className="flex flex-1 flex-col justify-between px-4 py-6 sm:px-8 lg:w-[60%] lg:px-14 lg:py-10">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#192C22]/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#174D35] shadow-2xs transition-colors hover:bg-[#EEF7F1]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </button>
          <LanguageSelector compact />
        </div>

        <div className="mx-auto my-6 w-full max-w-lg">
          <div className="rounded-[28px] border border-[#192C22]/10 bg-white/95 p-6 shadow-[0_20px_60px_rgba(23,77,53,0.1)] backdrop-blur-md sm:p-8">
            {issuedRecoveryCode ? (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 text-[#174D35]">
                  <CheckCircle2 className="h-6 w-6 text-[#247A4B]" />
                  <h1 className="text-xl font-bold text-[#192C22]">
                    Account Created Successfully
                  </h1>
                </div>
                <p className="text-xs leading-relaxed text-[#65756B]">
                  Save this one-time recovery code safely. You can use it if you ever forget your
                  password.
                </p>
                <div className="rounded-2xl border border-[#C6E6D0] bg-[#EEF7F1] p-4 text-center">
                  <div className="text-[11px] font-semibold text-[#174D35]">
                    One-Time Recovery Code
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tracking-widest text-[#103D29]">
                    {issuedRecoveryCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void refreshSession().then(() => onSuccess(redirectTarget));
                  }}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#174D35] text-sm font-semibold text-[#FFE2AD] shadow-md hover:bg-[#103D29]"
                >
                  Continue to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            ) : (
              <AnimatePresence mode="wait">
                {mode === 'login' && (
                  <motion.form
                    key="login"
                    onSubmit={(e) => void handleLoginSubmit(e)}
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <div>
                      <h1 className="text-2xl font-bold text-[#192C22]">
                        Login to AgriPulse AI
                      </h1>
                      <p className="mt-1 text-xs text-[#65756B]">
                        Sign in with your username and password to open your dashboard.
                      </p>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-[#F7C6C2] bg-[#FEF1F0] px-3.5 py-2.5 text-xs font-medium text-[#DC5B52]"
                      >
                        {errorMsg}
                      </div>
                    )}
                    {infoMsg && (
                      <div
                        role="status"
                        className="flex items-center gap-2 rounded-2xl border border-[#C6E6D0] bg-[#EEF7F1] px-3.5 py-2.5 text-xs font-medium text-[#174D35]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#247A4B]" />
                        <span>{infoMsg}</span>
                      </div>
                    )}

                    <div>
                      <label htmlFor="login-username" className="block text-xs font-semibold text-[#192C22]">
                        Username
                      </label>
                      <div className="mt-1.5 flex items-center overflow-hidden rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] transition-all focus-within:border-[#174D35] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#174D35]/15">
                        <span className="pl-3.5 text-[#65756B]">
                          <AtSign className="h-4 w-4" />
                        </span>
                        <input
                          id="login-username"
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="ramesh_gowda"
                          value={loginUsername}
                          onChange={(e) => setLoginUsername(e.target.value)}
                          className="h-11 w-full bg-transparent px-3 text-sm text-[#192C22] placeholder:text-[#65756B]/70 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="login-password" className="block text-xs font-semibold text-[#192C22]">
                        Password
                      </label>
                      <div className="mt-1.5 flex items-center overflow-hidden rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] transition-all focus-within:border-[#174D35] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#174D35]/15">
                        <span className="pl-3.5 text-[#65756B]">
                          <Lock className="h-4 w-4" />
                        </span>
                        <input
                          id="login-password"
                          type={showLoginPw ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="h-11 w-full bg-transparent px-3 text-sm text-[#192C22] placeholder:text-[#65756B]/70 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPw((s) => !s)}
                          aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                          className="px-3.5 text-[#65756B] hover:text-[#174D35]"
                        >
                          {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[#192C22]">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border-[#192C22]/25 accent-[#174D35]"
                        />
                        Remember me
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="cursor-pointer font-semibold text-[#B87520] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={submitting}
                      whileHover={prefersReduced ? undefined : { scale: 1.01 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                      className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#174D35] text-sm font-semibold text-[#FFE2AD] shadow-md transition-colors hover:bg-[#103D29] disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        'Login'
                      )}
                    </motion.button>

                    <p className="pt-1 text-center text-xs text-[#65756B]">
                      New to AgriPulse AI?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="cursor-pointer font-bold text-[#174D35] hover:underline"
                      >
                        Create account
                      </button>
                    </p>
                  </motion.form>
                )}

                {mode === 'register' && (
                  <motion.form
                    key="register"
                    onSubmit={(e) => void handleRegisterSubmit(e)}
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <div>
                      <h1 className="text-2xl font-bold text-[#192C22]">
                        Create AgriPulse Account
                      </h1>
                      <p className="mt-1 text-xs text-[#65756B]">
                        Choose a unique username to save your datasets and market forecasts.
                      </p>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-[#F7C6C2] bg-[#FEF1F0] px-3.5 py-2 text-xs font-medium text-[#DC5B52]"
                      >
                        {errorMsg}
                      </div>
                    )}

                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-[#192C22]">
                        Full name
                      </label>
                      <div className="mt-1.5 flex items-center rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] px-3 focus-within:border-[#174D35] focus-within:bg-white">
                        <User className="h-4 w-4 shrink-0 text-[#65756B]" />
                        <input
                          id="reg-name"
                          type="text"
                          required
                          placeholder="Ramesh Gowda"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          className="h-11 w-full bg-transparent px-2.5 text-sm text-[#192C22] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-username" className="block text-xs font-semibold text-[#192C22]">
                        Unique username
                      </label>
                      <div className="mt-1.5 flex items-center rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] px-3 focus-within:border-[#174D35] focus-within:bg-white">
                        <AtSign className="h-4 w-4 shrink-0 text-[#65756B]" />
                        <input
                          id="reg-username"
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="ramesh_gowda"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          className="h-11 w-full bg-transparent px-2.5 text-sm text-[#192C22] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-password" className="block text-xs font-semibold text-[#192C22]">
                          Password
                        </label>
                        <div className="mt-1.5 flex items-center overflow-hidden rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] focus-within:border-[#174D35] focus-within:bg-white">
                          <input
                            id="reg-password"
                            type={showRegPw ? 'text' : 'password'}
                            required
                            minLength={6}
                            placeholder="Min 6 characters"
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            className="h-11 w-full bg-transparent px-3 text-sm text-[#192C22] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPw((s) => !s)}
                            aria-label={showRegPw ? 'Hide password' : 'Show password'}
                            className="px-2.5 text-[#65756B]"
                          >
                            {showRegPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#192C22]">
                          Confirm password
                        </label>
                        <input
                          id="reg-confirm"
                          type={showRegPw ? 'text' : 'password'}
                          required
                          minLength={6}
                          placeholder="Re-enter password"
                          value={regConfirm}
                          onChange={(e) => setRegConfirm(e.target.value)}
                          className="mt-1.5 h-11 w-full rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] px-3 text-sm text-[#192C22] focus:border-[#174D35] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={submitting}
                      whileHover={prefersReduced ? undefined : { scale: 1.01 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                      className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#174D35] text-sm font-semibold text-[#FFE2AD] shadow-md transition-colors hover:bg-[#103D29] disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        'Create account'
                      )}
                    </motion.button>

                    <p className="pt-1 text-center text-xs text-[#65756B]">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="cursor-pointer font-bold text-[#174D35] hover:underline"
                      >
                        Login
                      </button>
                    </p>
                  </motion.form>
                )}

                {mode === 'reset' && (
                  <motion.form
                    key="reset"
                    onSubmit={(e) => void handleConfirmReset(e)}
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <div>
                      <h1 className="text-2xl font-bold text-[#192C22]">Reset Password</h1>
                      <p className="mt-1 text-xs text-[#65756B]">
                        Enter your username and the one-time recovery code issued during registration.
                      </p>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-[#F7C6C2] bg-[#FEF1F0] px-3.5 py-2.5 text-xs font-medium text-[#DC5B52]"
                      >
                        {errorMsg}
                      </div>
                    )}

                    <div>
                      <label htmlFor="reset-username" className="block text-xs font-semibold text-[#192C22]">
                        Username
                      </label>
                      <div className="mt-1.5 flex items-center rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] px-3 focus-within:border-[#174D35] focus-within:bg-white">
                        <AtSign className="h-4 w-4 text-[#65756B]" />
                        <input
                          id="reset-username"
                          type="text"
                          required
                          placeholder="ramesh_gowda"
                          value={resetUsername}
                          onChange={(e) => setResetUsername(e.target.value)}
                          className="h-11 w-full bg-transparent px-3 text-sm text-[#192C22] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reset-code" className="block text-xs font-semibold text-[#192C22]">
                        One-time recovery code
                      </label>
                      <div className="mt-1.5 flex items-center rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] px-3 focus-within:border-[#174D35] focus-within:bg-white">
                        <KeyRound className="h-4 w-4 text-[#65756B]" />
                        <input
                          id="reset-code"
                          type="text"
                          required
                          placeholder="AGP-XXXXXX"
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                          className="h-11 w-full bg-transparent px-3 font-mono text-sm tracking-wider text-[#192C22] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reset-new-pw" className="block text-xs font-semibold text-[#192C22]">
                        New password
                      </label>
                      <input
                        id="reset-new-pw"
                        type="password"
                        required
                        minLength={6}
                        placeholder="Min 6 characters"
                        value={resetNewPw}
                        onChange={(e) => setResetNewPw(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-2xl border border-[#192C22]/15 bg-[#F5F8F5] px-3.5 text-sm text-[#192C22] focus:border-[#174D35] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#174D35] text-sm font-semibold text-[#FFE2AD] shadow-md hover:bg-[#103D29] disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Reset password'}
                    </button>

                    <p className="text-center text-xs text-[#65756B]">
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="cursor-pointer font-bold text-[#174D35] hover:underline"
                      >
                        Back to Login
                      </button>
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-lg items-center justify-between text-[11px] text-[#65756B]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#247A4B]" />
            Salted PBKDF2 + HttpOnly Session Cookies
          </span>
          <span>AgriPulse AI · HACKIGNITE 1.0</span>
        </div>
      </div>
    </motion.div>
  );
};
