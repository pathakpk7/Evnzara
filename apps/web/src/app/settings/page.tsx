'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Building2, CheckCircle2, CreditCard, KeyRound, Shield, Upload, UserPlus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { API_BASE, ASSET_BASE, apiFetch, formatMoney, getStoredToken } from '@/lib/api';
import { openRazorpayCheckout } from '@/lib/razorpay';

interface OrgDetail {
  id: string;
  name: string;
  slug: string;
  country: string;
  currency: string;
  plan: string;
  logoUrl?: string | null;
  memberships: Array<{
    id: string;
    role: string;
    user: { id: string; name: string; email: string };
  }>;
  invoices: Array<{
    id: string;
    invoiceNo: string;
    amount: number;
    currency: string;
    status: string;
    description: string;
    createdAt: string;
  }>;
}

interface AuditRow {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  details?: string | null;
  createdAt: string;
}

const PLANS = [
  {
    id: 'FREE',
    name: 'Free',
    monthly: 0,
    annual: 0,
    features: ['Individual organizers', 'Core Event Studio & Tasks', 'Basic RSVP'],
  },
  {
    id: 'STARTER',
    name: 'Starter',
    monthly: 499,
    annual: 4990,
    features: ['Small agencies', 'Client CRM & Vendor Directory', 'Budget & Expense Ledger'],
  },
  {
    id: 'PROFESSIONAL',
    name: 'Professional',
    monthly: 1499,
    annual: 14990,
    features: [
      'Growing agencies & Client Portal',
      'EVNZARA AI + Natural-Language Query',
      'Ticketing, QR Check-In & Memories',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    monthly: 9999,
    annual: 99990,
    features: [
      'Larger agencies & custom limits',
      'Full Audit Logs & White-label',
      'Priority onboarding & SLA',
    ],
  },
];

function SettingsContent({ orgId, refreshUser }: { orgId: string; refreshUser: () => Promise<void> }) {
  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('PLANNER');
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [payingPlan, setPayingPlan] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadLogo = async (file: File) => {
    setError(null);
    setMessage(null);
    setUploadingLogo(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/orgs/${orgId}/logo/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Logo upload failed');
      }
      setMessage('Agency brand logo updated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed');
    } finally {
      setUploadingLogo(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const [data, logs] = await Promise.all([
        apiFetch<OrgDetail>(`/orgs/${orgId}`),
        apiFetch<AuditRow[]>(`/orgs/${orgId}/audit-logs`),
      ]);
      setOrg(data);
      setAuditLogs(logs);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load workspace settings');
    }
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const inviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/orgs/${orgId}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: memberEmail, name: memberName, role: memberRole }),
      });
      setMemberEmail('');
      setMemberName('');
      setMessage('Team member added to organization.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    }
  };

  const updateRole = async (memberId: string, role: string) => {
    try {
      await apiFetch(`/orgs/${orgId}/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    }
  };

  const switchPlan = async (planId: string) => {
    setError(null);
    setMessage(null);
    const planMeta = PLANS.find((p) => p.id === planId);
    const priceInr = planMeta
      ? billingCycle === 'ANNUAL'
        ? planMeta.annual
        : planMeta.monthly
      : 0;

    setPayingPlan(planId);
    try {
      let razorpayOrderId: string | undefined;
      let razorpayPaymentId: string | undefined;
      let razorpaySignature: string | undefined;

      if (priceInr > 0) {
        const orderRes = await apiFetch<{
          order_id: string;
          amount: number;
          currency: string;
          key_id: string | null;
          provider: string;
        }>('/payments/create-order', {
          method: 'POST',
          body: JSON.stringify({
            amount: priceInr * 100,
            currency: 'INR',
            receipt: `sub_${orgId.slice(-6)}_${Date.now()}`,
          }),
        });

        if (orderRes.provider === 'RAZORPAY' && orderRes.key_id) {
          const rzpRes = await openRazorpayCheckout({
            keyId: orderRes.key_id,
            orderId: orderRes.order_id,
            amount: orderRes.amount,
            currency: orderRes.currency,
            name: 'EVNZARA SaaS',
            description: `${planMeta?.name || planId} Plan (${billingCycle})`,
            prefill: { name: org?.name },
          });

          await apiFetch('/payments/verify', {
            method: 'POST',
            body: JSON.stringify(rzpRes),
          });

          razorpayOrderId = rzpRes.razorpay_order_id;
          razorpayPaymentId = rzpRes.razorpay_payment_id;
          razorpaySignature = rzpRes.razorpay_signature;
        }
      }

      await apiFetch(`/orgs/${orgId}/billing/plan`, {
        method: 'POST',
        body: JSON.stringify({
          plan: planId,
          billingCycle,
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
        }),
      });
      setMessage(`Workspace subscription updated to ${planId} (${billingCycle}).`);
      await load();
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update plan');
    } finally {
      setPayingPlan(null);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setChangingPwd(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setChangingPwd(false);
    }
  };

  if (!org) {
    return (
      <div className="evz-card rounded-2xl p-8 text-center text-sm text-white/55">
        Loading workspace settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Organization, Team RBAC, Billing & Audit Log
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Manage {org.name} team permissions, SaaS subscription, and auditable activity history.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Agency Brand Logo */}
      <div className="evz-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {org.logoUrl ? (
            <img
              src={org.logoUrl.startsWith('http') ? org.logoUrl : `${ASSET_BASE}${org.logoUrl}`}
              alt={org.name}
              className="w-14 h-14 rounded-2xl object-cover border border-[#CFAA7C]/40 bg-black/40"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#CFAA7C]/15 border border-[#CFAA7C]/30 flex items-center justify-center">
              <Building2 size={22} className="text-[#CFAA7C]" />
            </div>
          )}
          <div>
            <div className="text-sm font-bold">{org.name} Branding</div>
            <div className="text-xs text-white/55">
              Displayed on public event microsites (/e/), client portals & PDF exports.
            </div>
          </div>
        </div>
        <label className="evz-btn-gold px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer self-start sm:self-center">
          <Upload size={13} />
          <span>{uploadingLogo ? 'Uploading...' : 'Upload Agency Logo'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploadingLogo}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadLogo(f);
            }}
          />
        </label>
      </div>

      {/* Team Members */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={inviteMember} className="evz-card rounded-2xl p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
            <UserPlus size={14} />
            <span>Add Team Member</span>
          </div>
          <input
            required
            type="email"
            value={memberEmail}
            onChange={(e) => setMemberEmail(e.target.value)}
            placeholder="teammate@agency.com"
            className="evz-input w-full"
          />
          <input
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder="Full Name"
            className="evz-input w-full"
          />
          <select
            value={memberRole}
            onChange={(e) => setMemberRole(e.target.value)}
            className="evz-input w-full"
          >
            <option value="ADMIN">Admin</option>
            <option value="PLANNER">Event Manager / Planner</option>
            <option value="COORDINATOR">Team Member / Coordinator</option>
            <option value="FINANCE">Finance Manager</option>
            <option value="VIEWER">Client / Viewer</option>
          </select>
          <button type="submit" className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold">
            Grant Workspace Access
          </button>
        </form>

        <div className="lg:col-span-2 evz-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70">
            <Shield size={14} className="text-[#CFAA7C]" />
            <span>Active Workspace Members ({org.memberships.length})</span>
          </div>
          <div className="divide-y divide-white/10">
            {org.memberships.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{m.user.name}</div>
                  <div className="text-xs text-white/50">{m.user.email}</div>
                </div>
                <select
                  value={m.role}
                  onChange={(e) => updateRole(m.id, e.target.value)}
                  className="evz-input text-xs py-1.5"
                >
                  <option value="OWNER">OWNER</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="PLANNER">PLANNER</option>
                  <option value="COORDINATOR">COORDINATOR</option>
                  <option value="FINANCE">FINANCE</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SaaS Subscription Plans */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <CreditCard size={16} className="text-[#CFAA7C]" />
            <span>EVNZARA SaaS Subscription</span>
          </div>
          <div className="flex rounded-lg bg-white/[0.05] p-1 border border-white/10 text-xs">
            <button
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-3 py-1 rounded-md ${billingCycle === 'MONTHLY' ? 'bg-[#165788] text-white' : 'text-white/60'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('ANNUAL')}
              className={`px-3 py-1 rounded-md ${billingCycle === 'ANNUAL' ? 'bg-[#165788] text-white' : 'text-white/60'}`}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map((plan) => {
            const active = org.plan === plan.id;
            const price = billingCycle === 'ANNUAL' ? plan.annual : plan.monthly;
            return (
              <div
                key={plan.id}
                className={`evz-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  active ? 'border-[#CFAA7C]/70' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base">{plan.name}</h3>
                    {active && (
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#CFAA7C]/20 text-[#CFAA7C]">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-extrabold mt-2">
                    {price === 0 ? '₹0' : formatMoney(price, 'INR')}
                    {price > 0 && (
                      <span className="text-xs font-normal text-white/50">
                        /{billingCycle === 'ANNUAL' ? 'yr' : 'mo'}
                      </span>
                    )}
                  </div>
                  <ul className="mt-4 space-y-2 text-xs text-white/70">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-[#CFAA7C] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  disabled={active || payingPlan !== null}
                  onClick={() => switchPlan(plan.id)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold ${
                    active ? 'bg-white/10 text-white/40 cursor-default' : 'evz-btn-primary disabled:opacity-50'
                  }`}
                >
                  {active
                    ? 'Current Plan'
                    : payingPlan === plan.id
                    ? 'Opening Checkout...'
                    : `Switch to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Invoices + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="evz-card rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-3">Billing & Invoices</h3>
          {org.invoices.length === 0 ? (
            <p className="text-xs text-white/50">No invoices generated yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {org.invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between py-2 border-b border-white/10 last:border-none"
                >
                  <div>
                    <span className="font-mono text-[#CFAA7C]">{inv.invoiceNo}</span>
                    <span className="text-white/70 ml-3">{inv.description}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono">{formatMoney(inv.amount, inv.currency)}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="evz-card rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
            <Activity size={14} className="text-[#CFAA7C]" />
            <span>Auditable Activity Ledger ({auditLogs.length})</span>
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2 border-b border-white/10 last:border-none">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#CFAA7C]">{log.action}</span>
                  <span className="text-[10px] text-white/45">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="text-white/75 mt-0.5">
                  {log.actorName} • {log.entityType} {log.details ? `— ${log.details}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Account Security (Change Password) */}
      <form onSubmit={changePassword} className="evz-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
          <KeyRound size={14} />
          <span>Account Security — Change Password</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="evz-input w-full"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="evz-input w-full"
          />
          <button
            type="submit"
            disabled={changingPwd}
            className="evz-btn-primary py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50"
          >
            {changingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      {({ activeMembership, refreshUser }) => (
        <SettingsContent orgId={activeMembership.organizationId} refreshUser={refreshUser} />
      )}
    </AppShell>
  );
}
