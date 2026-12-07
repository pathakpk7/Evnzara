'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Receipt, Store, Trash2 } from 'lucide-react';
import { apiFetch, formatMoney } from '@/lib/api';

interface OrgVendor {
  id: string;
  name: string;
  category: string;
  city: string;
}

interface EventVendorAssignment {
  id: string;
  roleLabel: string;
  quotedAmount: number;
  agreedAmount: number;
  availabilityStatus: string;
  serviceSpecs?: string | null;
  internalFeedback?: string | null;
  status: string;
  vendor: OrgVendor;
}

interface BudgetSummary {
  targetBudget: number;
  expectedRevenue: number;
  contingencyAmt: number;
  currency: string;
  totalEstimated: number;
  totalCommitted: number;
  totalActual: number;
  totalPaid: number;
  remainingTarget: number;
  budgetVariance: number;
  budgetUtilizationPct: number;
  expectedProfit: number;
  actualProfit: number;
  clientBilled: number;
  clientCollected: number;
  ticketRevenue: number;
  realizedRevenue: number;
  budgetItems: Array<{
    id: string;
    category: string;
    title: string;
    estimatedAmount: number;
    committedAmount: number;
  }>;
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    amount: number;
    paymentStatus: string;
    receiptRef?: string | null;
    vendor?: { id: string; name: string } | null;
  }>;
}

export function VendorsBudgetTab({
  orgId,
  eventId,
  currency,
}: {
  orgId: string;
  eventId: string;
  currency: string;
}) {
  const [orgVendors, setOrgVendors] = useState<OrgVendor[]>([]);
  const [assignments, setAssignments] = useState<EventVendorAssignment[]>([]);
  const [budget, setBudget] = useState<BudgetSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [vendorId, setVendorId] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [quotedAmount, setQuotedAmount] = useState('');
  const [availabilityStatus, setAvailabilityStatus] = useState('CONFIRMED');
  const [serviceSpecs, setServiceSpecs] = useState('');
  const [internalFeedback, setInternalFeedback] = useState('');

  const [bCat, setBCat] = useState('CATERING');
  const [bTitle, setBTitle] = useState('');
  const [bEstimated, setBEstimated] = useState('');

  const [exTitle, setExTitle] = useState('');
  const [exCat, setExCat] = useState('CATERING');
  const [exAmount, setExAmount] = useState('');
  const [exStatus, setExStatus] = useState('PAID');
  const [exReceipt, setExReceipt] = useState('');

  const load = useCallback(async () => {
    try {
      const [ov, ev, bg] = await Promise.all([
        apiFetch<OrgVendor[]>(`/orgs/${orgId}/vendors`),
        apiFetch<EventVendorAssignment[]>(`/events/${eventId}/vendors`),
        apiFetch<BudgetSummary>(`/events/${eventId}/budgets`),
      ]);
      setOrgVendors(ov);
      setAssignments(ev);
      setBudget(bg);
      if (ov[0] && !vendorId) setVendorId(ov[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load financial data');
    }
  }, [orgId, eventId, vendorId]);

  useEffect(() => {
    load();
  }, [load]);

  const assignVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/events/${eventId}/vendors`, {
        method: 'POST',
        body: JSON.stringify({
          vendorId,
          roleLabel,
          quotedAmount: Number(quotedAmount) || 0,
          availabilityStatus,
          serviceSpecs: serviceSpecs || undefined,
          internalFeedback: internalFeedback || undefined,
        }),
      });
      setRoleLabel('');
      setQuotedAmount('');
      setServiceSpecs('');
      setInternalFeedback('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign vendor');
    }
  };

  const updateVendorStatus = async (assignmentId: string, status: string) => {
    await apiFetch(`/events/${eventId}/vendors/${assignmentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const addBudgetItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/budgets`, {
      method: 'POST',
      body: JSON.stringify({
        category: bCat,
        title: bTitle,
        estimatedAmount: Number(bEstimated) || 0,
      }),
    });
    setBTitle('');
    setBEstimated('');
    await load();
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/expenses`, {
      method: 'POST',
      body: JSON.stringify({
        title: exTitle,
        category: exCat,
        amount: Number(exAmount) || 0,
        paymentStatus: exStatus,
        receiptRef: exReceipt || undefined,
      }),
    });
    setExTitle('');
    setExAmount('');
    setExReceipt('');
    await load();
  };

  const updateExpenseStatus = async (expenseId: string, paymentStatus: string) => {
    await apiFetch(`/events/${eventId}/expenses/${expenseId}`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus }),
    });
    await load();
  };

  const deleteExpense = async (expenseId: string) => {
    await apiFetch(`/events/${eventId}/expenses/${expenseId}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Financial Summary & Profit Formula Strip */}
      {budget && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="evz-card rounded-2xl p-4">
            <div className="text-[11px] uppercase text-white/50">Approved Budget</div>
            <div className="text-xl font-bold mt-1">
              {formatMoney(budget.targetBudget, currency)}
            </div>
            <div className="text-[11px] text-[#CFAA7C] mt-0.5">
              Utilization: {budget.budgetUtilizationPct}%
            </div>
          </div>
          <div className="evz-card rounded-2xl p-4">
            <div className="text-[11px] uppercase text-white/50">Actual Spend</div>
            <div className="text-xl font-bold mt-1">
              {formatMoney(budget.totalActual, currency)}
            </div>
            <div className="text-[11px] text-white/55 mt-0.5">
              Variance: {formatMoney(budget.budgetVariance, currency)}
            </div>
          </div>
          <div className="evz-card rounded-2xl p-4">
            <div className="text-[11px] uppercase text-white/50">Realized Revenue</div>
            <div className="text-xl font-bold mt-1 text-emerald-300">
              {formatMoney(budget.realizedRevenue, currency)}
            </div>
            <div className="text-[11px] text-white/55 mt-0.5">
              Client + Ticket inflows
            </div>
          </div>
          <div className="evz-card rounded-2xl p-4">
            <div className="text-[11px] uppercase text-white/50">Expected Profit</div>
            <div className="text-xl font-bold mt-1 text-[#CFAA7C]">
              {formatMoney(budget.expectedProfit, currency)}
            </div>
            <div className="text-[11px] text-white/55 mt-0.5">
              Est. rev {formatMoney(budget.expectedRevenue, currency)}
            </div>
          </div>
          <div className="evz-card rounded-2xl p-4">
            <div className="text-[11px] uppercase text-white/50">Actual Profit</div>
            <div
              className={`text-xl font-bold mt-1 ${
                budget.actualProfit >= 0 ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {formatMoney(budget.actualProfit, currency)}
            </div>
            <div className="text-[11px] text-white/55 mt-0.5">Realized − actual spend</div>
          </div>
        </div>
      )}

      {/* Vendor Quotation Comparison & Procurement */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={assignVendor} className="evz-card rounded-2xl p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
            <Store size={14} />
            <span>Log Vendor Quote</span>
          </div>
          <select
            value={vendorId}
            onChange={(e) => setVendorId(e.target.value)}
            className="evz-input w-full"
          >
            {orgVendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.category})
              </option>
            ))}
          </select>
          <input
            required
            value={roleLabel}
            onChange={(e) => setRoleLabel(e.target.value)}
            placeholder="Scope / Role (e.g., Main Stage LED)"
            className="evz-input w-full"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min="0"
              value={quotedAmount}
              onChange={(e) => setQuotedAmount(e.target.value)}
              placeholder={`Quote (${currency})`}
              className="evz-input w-full"
            />
            <select
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value)}
              className="evz-input w-full"
            >
              <option value="CONFIRMED">Available</option>
              <option value="PENDING">Checking</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </select>
          </div>
          <input
            value={serviceSpecs}
            onChange={(e) => setServiceSpecs(e.target.value)}
            placeholder="Service specifications"
            className="evz-input w-full"
          />
          <input
            value={internalFeedback}
            onChange={(e) => setInternalFeedback(e.target.value)}
            placeholder="Internal agency feedback"
            className="evz-input w-full"
          />
          <button
            type="submit"
            disabled={!vendorId}
            className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
          >
            Add to Quotation Comparison
          </button>
        </form>

        <div className="lg:col-span-2 evz-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold">
            Vendor Quotation Comparison ({assignments.length})
          </h3>
          {assignments.length === 0 ? (
            <p className="text-xs text-white/50">No vendors assigned to this event yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-white/50 uppercase text-[10px] border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-3">Vendor & Specs</th>
                    <th className="py-2 pr-3">Availability</th>
                    <th className="py-2 pr-3">Quoted</th>
                    <th className="py-2 pr-3">Agreed</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {assignments.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-3">
                        <div className="font-bold">{a.vendor.name}</div>
                        <div className="text-[11px] text-white/60">{a.roleLabel}</div>
                        {a.serviceSpecs && (
                          <div className="text-[10px] text-white/50">{a.serviceSpecs}</div>
                        )}
                        {a.internalFeedback && (
                          <div className="text-[10px] text-[#CFAA7C] mt-0.5">
                            Internal note: {a.internalFeedback}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-[11px]">{a.availabilityStatus}</td>
                      <td className="py-3 pr-3 font-mono">
                        {formatMoney(a.quotedAmount, currency)}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#CFAA7C]">
                        {formatMoney(a.agreedAmount, currency)}
                      </td>
                      <td className="py-3">
                        <select
                          value={a.status}
                          onChange={(e) => updateVendorStatus(a.id, e.target.value)}
                          className="evz-input text-[11px] py-1 px-2"
                        >
                          <option value="SHORTLISTED">SHORTLISTED</option>
                          <option value="QUOTED">QUOTED</option>
                          <option value="BOOKED">BOOKED</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Budget Categories + Expense Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold">Budget Allocations</h3>
          <div className="space-y-2">
            {budget?.budgetItems.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between py-2 border-b border-white/10 text-xs"
              >
                <div>
                  <span className="text-[#CFAA7C] font-semibold mr-2">{b.category}</span>
                  <span>{b.title}</span>
                </div>
                <span className="font-mono">{formatMoney(b.estimatedAmount, currency)}</span>
              </div>
            ))}
          </div>
          <form onSubmit={addBudgetItem} className="pt-2 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <input
                value={bCat}
                onChange={(e) => setBCat(e.target.value)}
                placeholder="Category"
                className="evz-input"
              />
              <input
                required
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder="Line item"
                className="evz-input"
              />
              <input
                type="number"
                required
                value={bEstimated}
                onChange={(e) => setBEstimated(e.target.value)}
                placeholder="Est. Cost"
                className="evz-input"
              />
            </div>
            <button type="submit" className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold">
              + Add Budget Line
            </button>
          </form>
        </div>

        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Receipt size={15} className="text-[#CFAA7C]" />
            <span>Auditable Expense & Payout Ledger</span>
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {budget?.expenses.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-2 py-2 border-b border-white/10 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">{ex.title}</div>
                  <div className="text-[11px] text-white/50">
                    {ex.category} {ex.receiptRef ? `• Ref: ${ex.receiptRef}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono">{formatMoney(ex.amount, currency)}</span>
                  <select
                    value={ex.paymentStatus}
                    onChange={(e) => updateExpenseStatus(ex.id, e.target.value)}
                    className="evz-input text-[10px] py-1 px-1.5"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="PARTIAL">PARTIAL</option>
                    <option value="PAID">PAID</option>
                  </select>
                  <button
                    onClick={() => deleteExpense(ex.id)}
                    className="text-white/35 hover:text-red-300"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={addExpense} className="pt-2 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={exTitle}
                onChange={(e) => setExTitle(e.target.value)}
                placeholder="Expense title"
                className="evz-input"
              />
              <input
                type="number"
                required
                value={exAmount}
                onChange={(e) => setExAmount(e.target.value)}
                placeholder={`Amount (${currency})`}
                className="evz-input"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                value={exCat}
                onChange={(e) => setExCat(e.target.value)}
                placeholder="Category"
                className="evz-input"
              />
              <select
                value={exStatus}
                onChange={(e) => setExStatus(e.target.value)}
                className="evz-input"
              >
                <option value="PAID">PAID</option>
                <option value="PARTIAL">PARTIAL</option>
                <option value="PENDING">PENDING</option>
              </select>
              <input
                value={exReceipt}
                onChange={(e) => setExReceipt(e.target.value)}
                placeholder="UTR / Ref"
                className="evz-input"
              />
            </div>
            <button
              type="submit"
              className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus size={14} />
              <span>Record Expense</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
