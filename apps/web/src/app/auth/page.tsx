'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, KeyRound, Lock, Mail, Sparkles } from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import { apiFetch, setActiveOrgId, setStoredToken } from '@/lib/api';
import type { UserProfile } from '@/lib/types';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getNextPath = () => {
    if (typeof window === 'undefined') return '/dashboard';
    const next = new URLSearchParams(window.location.search).get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) return next;
    return '/dashboard';
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tok = params.get('resetToken');
    if (tok) {
      setResetToken(tok);
      setMode('reset');
    }
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === 'forgot') {
        const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setNotice(res.message);
        return;
      }

      if (mode === 'reset') {
        const res = await apiFetch<{ message: string }>('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token: resetToken, newPassword }),
        });
        setNotice(res.message);
        setNewPassword('');
        setResetToken('');
        setMode('login');
        return;
      }

      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, password, organizationName: orgName, currency };
      const res = await apiFetch<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setStoredToken(res.token);
      if (res.user.memberships[0]) {
        setActiveOrgId(res.user.memberships[0].organizationId);
      }
      router.push(getNextPath());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const loginDemo = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'demo@evnzara.app',
          password: 'Evnzara#2026',
        }),
      });
      setStoredToken(res.token);
      if (res.user.memberships[0]) {
        setActiveOrgId(res.user.memberships[0].organizationId);
      }
      router.push(getNextPath());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="flex items-center justify-center gap-3 mb-8">
          <EvnzaraMark size={32} className="text-white" />
          <div>
            <div className="font-bold tracking-[0.22em] text-lg leading-none">
              EVNZARA
            </div>
            <div className="text-[11px] text-[#CFAA7C] tracking-widest uppercase mt-1">
              Event Business OS
            </div>
          </div>
        </Link>

        <div className="evz-card rounded-2xl p-6 sm:p-8">
          <div className="flex rounded-xl bg-white/[0.04] p-1 mb-6 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition ${
                mode === 'login'
                  ? 'bg-[#165788] text-white'
                  : 'text-white/60 hover:text-white'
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
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition ${
                mode === 'register'
                  ? 'bg-[#165788] text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Create Agency
            </button>
          </div>

          {notice && (
            <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              {notice}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            {mode === 'reset' ? (
              <>
                <div className="text-xs text-white/70">
                  Enter a new password for your EVNZARA account.
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1.5">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="evz-input w-full"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="evz-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <KeyRound size={15} />
                  <span>{submitting ? 'Updating...' : 'Update Password'}</span>
                </button>
              </>
            ) : mode === 'forgot' ? (
              <>
                <div className="text-xs text-white/70">
                  Enter your account email and we&apos;ll send a 30-minute password reset link.
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1.5">Work Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@agency.com"
                    className="evz-input w-full"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="evz-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Mail size={15} />
                  <span>{submitting ? 'Sending...' : 'Send Reset Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-xs text-white/60 hover:text-white pt-1"
                >
                  Back to Sign In
                </button>
              </>
            ) : (
              <>
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs text-white/70 mb-1.5">Your Full Name</label>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="evz-input w-full"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-white/70 mb-1.5">
                          Agency / Organization Name
                        </label>
                        <input
                          required
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          placeholder="Aurelia Events"
                          className="evz-input w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-white/70 mb-1.5">Currency</label>
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="evz-input w-full"
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs text-white/70 mb-1.5">Work Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@agency.com"
                    className="evz-input w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs text-white/70">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError(null);
                          setNotice(null);
                        }}
                        className="text-[11px] text-[#CFAA7C] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="evz-input w-full"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="evz-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock size={15} />
                  <span>
                    {submitting
                      ? 'Please wait...'
                      : mode === 'login'
                      ? 'Enter EventOS'
                      : 'Launch Agency Workspace'}
                  </span>
                  <ArrowRight size={15} />
                </button>
              </>
            )}
          </form>

          <div className="mt-6 pt-5 border-t border-white/10">
            <button
              type="button"
              onClick={loginDemo}
              disabled={submitting}
              className="evz-btn-gold w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Sparkles size={14} />
              <span>1-Click Sign In to Seeded Agency (demo@evnzara.app)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
