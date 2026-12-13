'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Download } from 'lucide-react';
import { apiFetch, formatMoney } from '@/lib/api';
import { openBrandedPdfPrint } from '@/lib/printPdf';

interface EventInsightsResponse {
  kpis: {
    targetBudget: number;
    estimatedSpend: number;
    actualSpend: number;
    burnRatePct: number;
    ticketRevenue: number;
    netCashFlow: number;
    tasksTotal: number;
    tasksCompleted: number;
    expectedAttendance: number;
    noShowEstimatePct: number;
  };
  funnel: {
    invited: number;
    going: number;
    maybe: number;
    declined: number;
    passesIssued: number;
    checkedIn: number;
  };
  categorySpend: Array<{ category: string; amount: number }>;
  riskSignals: Array<{ level: 'INFO' | 'WARNING' | 'CRITICAL'; message: string }>;
}

export function InsightsTab({
  eventId,
  currency,
  eventTitle,
  agencyName,
}: {
  eventId: string;
  currency: string;
  eventTitle?: string;
  agencyName?: string;
}) {
  const [data, setData] = useState<EventInsightsResponse | null>(null);

  useEffect(() => {
    apiFetch<EventInsightsResponse>(`/events/${eventId}/insights`)
      .then(setData)
      .catch(() => setData(null));
  }, [eventId]);

  if (!data) {
    return (
      <div className="evz-card rounded-2xl p-8 text-center text-sm text-white/55">
        Loading event intelligence...
      </div>
    );
  }

  const { kpis, funnel, categorySpend, riskSignals } = data;
  const maxFunnel = Math.max(1, funnel.invited, funnel.passesIssued, funnel.going);

  const exportReport = () => {
    openBrandedPdfPrint({
      documentType: 'EVENT P&L REPORT',
      title: eventTitle || 'Event Financial & Operations Summary',
      subtitle: 'Executive Profitability, Burn Rate & Attendance Funnel',
      agencyName: agencyName || 'EVNZARA',
      rows: [
        { label: 'Target Approved Budget', value: formatMoney(kpis.targetBudget, currency) },
        { label: 'Committed / Estimated Spend', value: formatMoney(kpis.estimatedSpend, currency) },
        { label: 'Actual Recorded Expenditure', value: formatMoney(kpis.actualSpend, currency) },
        { label: 'Budget Burn Rate', value: `${kpis.burnRatePct}%` },
        { label: 'Realized Ticket Revenue', value: formatMoney(kpis.ticketRevenue, currency) },
        {
          label: 'Attendance Funnel',
          detail: `Invited: ${funnel.invited} • Going: ${funnel.going} • Passes: ${funnel.passesIssued}`,
          value: `${funnel.checkedIn} Checked In`,
        },
        {
          label: 'Task Readiness Velocity',
          value: `${kpis.tasksCompleted} / ${kpis.tasksTotal} Done`,
        },
        ...categorySpend.map((c) => ({
          label: `Expense Category — ${c.category}`,
          value: formatMoney(c.amount, currency),
        })),
      ],
      totalLabel: 'NET CASH FLOW',
      totalValue: formatMoney(kpis.netCashFlow, currency),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={exportReport}
          className="evz-btn-gold px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Download size={13} />
          <span>Download Executive P&amp;L PDF</span>
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Budget Burn Rate</div>
          <div className="text-2xl font-bold mt-1">{kpis.burnRatePct}%</div>
          <div className="text-xs text-white/55 mt-1">
            {formatMoney(kpis.actualSpend, currency)} / {formatMoney(kpis.targetBudget, currency)}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Ticket Revenue</div>
          <div className="text-2xl font-bold mt-1 text-emerald-300">
            {formatMoney(kpis.ticketRevenue, currency)}
          </div>
          <div className="text-xs text-white/55 mt-1">
            Net flow: {formatMoney(kpis.netCashFlow, currency)}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Task Velocity</div>
          <div className="text-2xl font-bold mt-1">
            {kpis.tasksCompleted} / {kpis.tasksTotal}
          </div>
          <div className="text-xs text-white/55 mt-1">Tasks completed</div>
        </div>
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Forecast Attendance</div>
          <div className="text-2xl font-bold mt-1 text-[#CFAA7C]">{kpis.expectedAttendance}</div>
          <div className="text-xs text-white/55 mt-1">Est. no-show: {kpis.noShowEstimatePct}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Guest Funnel */}
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold">Attendance Conversion Funnel</h3>
          {[
            { label: 'Invited Guests', val: funnel.invited, color: 'bg-[#165788]' },
            { label: 'Confirmed Going', val: funnel.going, color: 'bg-[#2a7db9]' },
            { label: 'QR Passes Issued', val: funnel.passesIssued, color: 'bg-[#CFAA7C]' },
            { label: 'Checked In On-Site', val: funnel.checkedIn, color: 'bg-emerald-400' },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-white/75">{row.label}</span>
                <span className="font-mono font-semibold">{row.val}</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${row.color}`}
                  style={{ width: `${Math.min(100, Math.round((row.val / maxFunnel) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Predictive Risk Signals & Category Spend */}
        <div className="space-y-4">
          <div className="evz-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Predictive Risk & Ops Signals</h3>
            {riskSignals.map((sig, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                  sig.level === 'CRITICAL'
                    ? 'border-red-500/40 bg-red-500/10 text-red-200'
                    : sig.level === 'WARNING'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{sig.message}</span>
              </div>
            ))}
          </div>

          <div className="evz-card rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-bold">Spend by Category</h3>
            {categorySpend.length === 0 ? (
              <p className="text-xs text-white/50">No expenses logged yet.</p>
            ) : (
              categorySpend.map((c) => (
                <div key={c.category} className="flex justify-between text-xs py-1 border-b border-white/10 last:border-none">
                  <span className="text-[#CFAA7C] font-semibold">{c.category}</span>
                  <span className="font-mono">{formatMoney(c.amount, currency)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
