'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bot, Download, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatMoney } from '@/lib/api';

interface OrgInsightsResponse {
  portfolio: {
    totalEvents: number;
    liveEvents: number;
    planningEvents: number;
    totalTargetBudget: number;
    totalActualSpend: number;
    totalTicketRevenue: number;
    netVariance: number;
    totalGuestsInvited: number;
    totalConfirmed: number;
    totalCheckedIn: number;
  };
  eventBreakdown: Array<{
    id: string;
    title: string;
    status: string;
    category: string;
    startDate: string;
    targetBudget: number;
    actualSpend: number;
    ticketRevenue: number;
    taskCompletionRate: number;
    rsvpRate: number;
    checkedIn: number;
    capacity: number;
  }>;
}

interface AiQueryResult {
  safeguardNotice: string;
  headline: string;
  question: string;
  findings: string[];
}

const SAMPLE_QUESTIONS = [
  'Which events are over budget?',
  'Show pending tasks',
  'Which vendors have not submitted quotations?',
  'What payments are still outstanding?',
  'Prepare an event readiness report',
];

function InsightsContent({ orgId, currency }: { orgId: string; currency: string }) {
  const [data, setData] = useState<OrgInsightsResponse | null>(null);
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [aiResult, setAiResult] = useState<AiQueryResult | null>(null);
  const [querying, setQuerying] = useState(false);

  useEffect(() => {
    apiFetch<OrgInsightsResponse>(`/orgs/${orgId}/insights`)
      .then(setData)
      .catch(() => setData(null));
  }, [orgId]);

  const runAiQuery = async (q: string) => {
    setQuestion(q);
    setQuerying(true);
    try {
      const res = await apiFetch<AiQueryResult>(`/orgs/${orgId}/ai/query`, {
        method: 'POST',
        body: JSON.stringify({ question: q }),
      });
      setAiResult(res);
    } finally {
      setQuerying(false);
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Event', 'Status', 'Category', 'Target Budget', 'Actual Spend', 'Ticket Revenue', 'Task Completion %', 'RSVP %', 'Checked In'],
      ...data.eventBreakdown.map((e) => [
        `"${e.title}"`,
        e.status,
        e.category,
        String(e.targetBudget),
        String(e.actualSpend),
        String(e.ticketRevenue),
        String(e.taskCompletionRate),
        String(e.rsvpRate),
        String(e.checkedIn),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evnzara-portfolio-insights.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) {
    return (
      <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
        Computing real-time portfolio analytics...
      </div>
    );
  }

  const { portfolio, eventBreakdown } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Evnzara Insights & AI Query
          </h1>
          <p className="text-sm text-white/60 mt-1">
            Real-time agency P&L, budget burn, attendance conversion, and natural-language operational intelligence.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="evz-btn-gold px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 self-start"
        >
          <Download size={14} />
          <span>Export Portfolio CSV</span>
        </button>
      </div>

      {/* Natural Language AI Intelligence Bar */}
      <div className="evz-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
          <Bot size={15} />
          <span>EVNZARA AI Natural-Language Intelligence</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAiQuery(question);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your agency events, budgets, tasks, vendors, or payments..."
            className="evz-input flex-1"
          />
          <button
            type="submit"
            disabled={querying}
            className="evz-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles size={14} />
            <span>{querying ? 'Querying...' : 'Run Query'}</span>
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => runAiQuery(sq)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 hover:border-[#CFAA7C]/50 text-white/75"
            >
              {sq}
            </button>
          ))}
        </div>

        {aiResult && (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-[#CFAA7C]/35 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-white">{aiResult.headline}</div>
              <span className="text-[10px] font-mono text-[#CFAA7C]">
                {aiResult.safeguardNotice}
              </span>
            </div>
            <ul className="space-y-1 text-xs text-white/80 list-disc pl-5">
              {aiResult.findings.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase">Target Budgets</div>
          <div className="text-2xl font-bold mt-2">
            {formatMoney(portfolio.totalTargetBudget, currency)}
          </div>
          <div className="text-xs text-white/50 mt-1">{portfolio.totalEvents} events tracked</div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase">Actual Spend</div>
          <div className="text-2xl font-bold mt-2">
            {formatMoney(portfolio.totalActualSpend, currency)}
          </div>
          <div className="text-xs text-[#CFAA7C] mt-1">
            Remaining: {formatMoney(portfolio.netVariance, currency)}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase">Ticket Revenue</div>
          <div className="text-2xl font-bold mt-2 text-emerald-300">
            {formatMoney(portfolio.totalTicketRevenue, currency)}
          </div>
          <div className="text-xs text-white/50 mt-1">Paid Razorpay / Gateway orders</div>
        </div>
        <div className="evz-card rounded-2xl p-5">
          <div className="text-xs text-white/55 uppercase">Attendee Funnel</div>
          <div className="text-2xl font-bold mt-2">
            {portfolio.totalConfirmed} / {portfolio.totalGuestsInvited}
          </div>
          <div className="text-xs text-white/50 mt-1">
            {portfolio.totalCheckedIn} checked in on-site
          </div>
        </div>
      </div>

      <div className="evz-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 font-semibold text-sm">
          Event Performance Ledger
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.03] text-white/55 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Budget</th>
                <th className="px-5 py-3">Actual Spend</th>
                <th className="px-5 py-3">Ticket Revenue</th>
                <th className="px-5 py-3">Tasks Done</th>
                <th className="px-5 py-3">Checked In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {eventBreakdown.map((ev) => (
                <tr key={ev.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-semibold">
                    <Link href={`/events/${ev.id}`} className="hover:text-[#CFAA7C]">
                      {ev.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">{ev.status}</td>
                  <td className="px-5 py-3.5 font-mono">
                    {formatMoney(ev.targetBudget, currency)}
                  </td>
                  <td className="px-5 py-3.5 font-mono">
                    {formatMoney(ev.actualSpend, currency)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-emerald-300">
                    {formatMoney(ev.ticketRevenue, currency)}
                  </td>
                  <td className="px-5 py-3.5">{ev.taskCompletionRate}%</td>
                  <td className="px-5 py-3.5">
                    {ev.checkedIn} / {ev.capacity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function InsightsPage() {
  return (
    <AppShell>
      {({ activeMembership }) => (
        <InsightsContent
          orgId={activeMembership.organizationId}
          currency={activeMembership.organization.currency}
        />
      )}
    </AppShell>
  );
}
