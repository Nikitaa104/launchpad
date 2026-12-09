import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Copy, KeyRound, Lock, Mail, Rocket, User } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { ProgrammingLanguage } from '../../types/launchpad.ts';

export function AuthView() {
  const { authMode, navigate, login, register, showToast } = useApp();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(authMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [graduationYear, setGraduationYear] = useState<number>(2027);
  const [preferredLanguage, setPreferredLanguage] = useState<ProgrammingLanguage>('cpp');

  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [issuedRecoveryKey, setIssuedRecoveryKey] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else if (mode === 'register') {
        const key = await register({
          name,
          email,
          password,
          college: college || undefined,
          graduationYear,
          preferredLanguage,
        });
        setIssuedRecoveryKey(key);
      } else {
        const res = await apiFetch<{ ok: boolean; newRecoveryKey: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: JSON.stringify({ email, recoveryKey, newPassword }),
          }
        );
        setIssuedRecoveryKey(res.newRecoveryKey);
        showToast('Password updated! Save your new recovery key and sign in.', 'success');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  if (issuedRecoveryKey && mode === 'register') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#F8FAFC] dark:bg-[#0B0F19]">
        <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#16A34A]">
            <CheckCircle2 className="w-5 h-5" />
            <h2 className="font-display text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
              Account Created
            </h2>
          </div>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            Save this one-time recovery key in a safe place. You will need it if you ever reset your password.
          </p>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-3">
            <code className="font-mono text-sm font-semibold text-[#635BFF]">{issuedRecoveryKey}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(issuedRecoveryKey);
                showToast('Recovery key copied.', 'success');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="w-full py-2.5 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-semibold transition-colors"
          >
            Continue to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-12 bg-[#F8FAFC] dark:bg-[#0B0F19]">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Launchpad</span>
        </button>

        <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <span className="w-7 h-7 rounded-md bg-[#635BFF] text-white flex items-center justify-center">
              <Rocket className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold">Launchpad</span>
          </div>
          <h1 className="font-display text-2xl font-bold mt-4">
            {mode === 'login'
              ? 'Sign in to your workspace'
              : mode === 'register'
              ? 'Create your student account'
              : 'Reset your password'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            {mode === 'login'
              ? 'Pick up your DSA sheets, streaks, and roadmap progress.'
              : mode === 'register'
              ? 'Track problem solves, notes, bookmarks, and interview readiness.'
              : 'Verify your email and saved recovery key to set a new password.'}
          </p>

          <div className="flex gap-1 p-1 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] mt-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'forgot'
                  ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Reset
            </button>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {issuedRecoveryKey && mode === 'login' && (
            <div className="mt-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
              <div className="font-semibold">Password updated. New recovery key:</div>
              <code className="font-mono font-bold block">{issuedRecoveryKey}</code>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    College (Optional)
                  </label>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. NIT Surat"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    Grad Year & Lang
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={2020}
                      max={2035}
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(Number(e.target.value))}
                      className="w-20 px-2 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums focus:outline-none focus:border-[#635BFF]"
                    />
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value as ProgrammingLanguage)}
                      className="flex-1 px-2 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                    >
                      <option value="cpp">C++</option>
                      <option value="java">Java</option>
                      <option value="python">Python</option>
                      <option value="javascript">JS</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {mode === 'forgot' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    Saved Recovery Key
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                      placeholder="LP-XXXXXXXX-XXXX"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm font-mono focus:outline-none focus:border-[#635BFF]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
