'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Receipt, Wallet } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatMoney } from '@/lib/api';

interface OrgFinanceResponse {
  summary: {
    totalApprovedBudget: number;
    totalExpectedRevenue: number;
    totalActualExpenses: number;
    totalClientBilled: number;
    totalClientCollected: number;
    totalTicketRevenue: number;
    realizedRevenue: number;
    outstandingReceivables: number;
    budgetVariance: number;
    expectedProfit: number;
    actualProfit: number;
    budgetUtilizationPct: number;
  };
  clientInvoices: Array<{
    id: string;
    invoiceNo: string;
    title: string;
    amount: number;
    paidAmount: number;
    currency: string;
    status: string;
    client: { id: string; name: string; companyName?: string | null };
    event: { id: string; title: string };
  }>;
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    amount: number;
    paymentStatus: string;
    receiptRef?: string | null;
    event: { id: string; title: string };
    vendor?: { id: string; name: string } | null;
  }>;
}

function FinanceLedgerContent({ orgId, currency }: { orgId: string; currency: string }) {
  const [data, setData] = useState<OrgFinanceResponse | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch<OrgFinanceResponse>(`/orgs/${orgId}/finance`);
    setData(res);
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const recordPayment = async (invoiceId: string, balance: number) => {
    await apiFetch(`/orgs/${orgId}/client-invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify({
        amount: balance,
        method: 'BANK_TRANSFER',
        referenceNo: `NEFT-${Date.now().toString().slice(-6)}`,
      }),
    });
    await load();
  };

  if (!data) {
    return (
      <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
        Loading auditable agency financial ledger...
      </div>
    );
  }

  const { summary, clientInvoices, expenses } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Agency Financial Ledger</h1>
        <p className="text-sm text-white/60 mt-1">
          Auditable client receivables, vendor payables, budget variance, and real-time agency profitability.
        </p>
      </div>

      {/* Financial Formulas Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="evz-card rounded-2xl p-5">
          <div className="text-[11px] uppercase text-white/50">Realized Revenue</div>
          <div className="text-2xl font-bold mt-1 text-emerald-300">
            {formatMoney(summary.realizedRevenue, currency)}
          </div>
          <div className="text-xs text-white/55 mt-1">
            Outstanding: {formatMoney(summary.outstandingReceivables, currency)}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-[11px] uppercase text-white/50">Actual Expenses</div>
          <div className="text-2xl font-bold mt-1">
            {formatMoney(summary.totalActualExpenses, currency)}
          </div>
          <div className="text-xs text-[#CFAA7C] mt-1">
            Utilization: {summary.budgetUtilizationPct}% of {formatMoney(summary.totalApprovedBudget, currency)}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-[11px] uppercase text-white/50">Expected Profit</div>
          <div className="text-2xl font-bold mt-1">
            {formatMoney(summary.expectedProfit, currency)}
          </div>
          <div className="text-xs text-white/55 mt-1">
            Variance: {formatMoney(summary.budgetVariance, currency)}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-[11px] uppercase text-white/50">Actual Net Profit</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              summary.actualProfit >= 0 ? 'text-emerald-300' : 'text-red-300'
            }`}
          >
            {formatMoney(summary.actualProfit, currency)}
          </div>
          <div className="text-xs text-white/55 mt-1">Realized revenue − actual costs</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="evz-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2 text-[#CFAA7C]">
            <Receipt size={15} />
            <span>Client Invoices & Receivables ({clientInvoices.length})</span>
          </h2>
          {clientInvoices.length === 0 ? (
            <p className="text-xs text-white/50">No client invoices issued yet.</p>
          ) : (
            <div className="space-y-2.5">
              {clientInvoices.map((inv) => {
                const bal = Math.max(0, inv.amount - inv.paidAmount);
                return (
                  <div key={inv.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs flex justify-between items-center gap-3">
                    <div>
                      <div className="font-semibold">
                        <span className="font-mono text-[#CFAA7C] mr-2">{inv.invoiceNo}</span>
                        {inv.title}
                      </div>
                      <div className="text-[11px] text-white/55">
                        {inv.client.companyName || inv.client.name} • {inv.event.title}
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <div className="font-mono">
                        {formatMoney(inv.paidAmount, inv.currency)} / {formatMoney(inv.amount, inv.currency)}
                      </div>
                      {bal > 0 ? (
                        <button
                          onClick={() => recordPayment(inv.id, bal)}
                          className="evz-btn-primary px-2.5 py-1 rounded text-[10px] font-semibold"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-[10px] text-emerald-300">PAID</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="evz-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2 text-[#CFAA7C]">
            <Wallet size={15} />
            <span>Vendor & Event Expenses ({expenses.length})</span>
          </h2>
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {expenses.map((ex) => (
              <div key={ex.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs flex justify-between items-center gap-3">
                <div>
                  <div className="font-semibold">{ex.title}</div>
                  <div className="text-[11px] text-white/55">
                    <Link href={`/events/${ex.event.id}`} className="hover:text-[#CFAA7C]">
                      {ex.event.title}
                    </Link>{' '}
                    • {ex.category} {ex.receiptRef ? `• ${ex.receiptRef}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono">{formatMoney(ex.amount, currency)}</div>
                  <div className="text-[10px] text-[#CFAA7C]">{ex.paymentStatus}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FinancePage() {
  return (
    <AppShell>
      {({ activeMembership }) => (
        <FinanceLedgerContent
          orgId={activeMembership.organizationId}
          currency={activeMembership.organization.currency}
        />
      )}
    </AppShell>
  );
}
