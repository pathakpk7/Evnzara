'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Calendar, CheckCircle2, Download, FileText, MapPin, Receipt, XCircle } from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import { ASSET_BASE, apiFetch, formatMoney } from '@/lib/api';
import { openBrandedPdfPrint } from '@/lib/printPdf';

interface PortalData {
  id: string;
  name: string;
  companyName?: string | null;
  organization: { name: string; currency: string; logoUrl?: string | null };
  events: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    venue: string;
    city: string;
    startDate: string;
    chapters: Array<{ id: string; title: string; startTime: string; location?: string | null }>;
    tasks: Array<{ status: string }>;
  }>;
  proposals: Array<{
    id: string;
    title: string;
    amount: number;
    currency: string;
    status: string;
    summary?: string | null;
  }>;
  clientInvoices: Array<{
    id: string;
    invoiceNo: string;
    title: string;
    amount: number;
    paidAmount: number;
    currency: string;
    status: string;
  }>;
}

export default function ClientPortalPage() {
  const params = useParams<{ token: string }>();
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<PortalData>(`/public/client-portal/${params.token}`);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Client portal link invalid');
    }
  }, [params.token]);

  useEffect(() => {
    load();
  }, [load]);

  const respondProposal = async (proposalId: string, decision: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/public/client-portal/${params.token}/proposals/${proposalId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    await load();
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="evz-card rounded-2xl p-8 max-w-md text-center space-y-3">
          <EvnzaraMark size={30} className="mx-auto text-white" />
          <h1 className="text-lg font-bold">Portal Unavailable</h1>
          <p className="text-xs text-white/60">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-white/60">
        Loading Client Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <header className="border-b border-white/10 bg-[#050D16]/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <EvnzaraMark size={20} className="text-white" />
            <span className="text-xs font-bold tracking-[0.18em]">EVNZARA</span>
            <span className="text-white/25">|</span>
            {data.organization.logoUrl && (
              <img
                src={
                  data.organization.logoUrl.startsWith('http')
                    ? data.organization.logoUrl
                    : `${ASSET_BASE}${data.organization.logoUrl}`
                }
                alt={data.organization.name}
                className="w-6 h-6 rounded-full object-cover border border-white/15"
              />
            )}
            <span className="text-xs text-[#CFAA7C]">Client Portal • {data.organization.name}</span>
          </div>
          <span className="text-xs text-white/70">{data.companyName || data.name}</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
        <div className="evz-card rounded-3xl p-6 sm:p-8">
          <div className="text-xs uppercase tracking-wider text-[#CFAA7C] font-semibold">
            Restricted Client Workspace
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">
            Welcome, {data.name}
          </h1>
          <p className="text-xs sm:text-sm text-white/65 mt-1">
            Track your event milestones, review and approve agency proposals, and inspect invoices.
          </p>
        </div>

        {/* Assigned Events Progress */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#CFAA7C]">Your Events & Milestone Progress</h2>
          {data.events.length === 0 ? (
            <div className="evz-card rounded-2xl p-6 text-xs text-white/55">
              No active events linked yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.events.map((ev) => {
                const done = ev.tasks.filter((t) => t.status === 'DONE').length;
                const pct = ev.tasks.length > 0 ? Math.round((done / ev.tasks.length) * 100) : 0;
                return (
                  <div key={ev.id} className="evz-card rounded-2xl p-5 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#165788]/30 text-[#9fd1f5]">
                          {ev.status}
                        </span>
                        <h3 className="font-bold text-base mt-1.5">{ev.title}</h3>
                      </div>
                      <Link
                        href={`/e/${ev.slug}`}
                        target="_blank"
                        className="text-xs text-[#CFAA7C] hover:underline"
                      >
                        Guest Page
                      </Link>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-white/65">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} /> {ev.venue}, {ev.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} /> {new Date(ev.startDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-white/60">Readiness Progress</span>
                        <span className="font-semibold text-[#CFAA7C]">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full bg-[#165788]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Proposals + Invoices */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="evz-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-2 text-[#CFAA7C]">
              <FileText size={15} />
              <span>Proposals & Quotations</span>
            </h2>
            {data.proposals.map((p) => (
              <div key={p.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2 text-xs">
                <div className="flex justify-between font-bold">
                  <span>{p.title}</span>
                  <span className="text-[#CFAA7C]">{formatMoney(p.amount, p.currency)}</span>
                </div>
                {p.summary && <p className="text-white/60">{p.summary}</p>}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold">Status: {p.status}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openBrandedPdfPrint({
                          documentType: 'PROPOSAL',
                          title: p.title,
                          agencyName: data.organization.name,
                          logoUrl: data.organization.logoUrl
                            ? data.organization.logoUrl.startsWith('http')
                              ? data.organization.logoUrl
                              : `${ASSET_BASE}${data.organization.logoUrl}`
                            : null,
                          issuedTo: data.companyName ? `${data.name} (${data.companyName})` : data.name,
                          status: p.status,
                          summaryText: p.summary || undefined,
                          rows: [{ label: p.title, value: formatMoney(p.amount, p.currency) }],
                          totalLabel: 'PROPOSED QUOTE',
                          totalValue: formatMoney(p.amount, p.currency),
                        })
                      }
                      className="px-2 py-1 rounded border border-white/15 text-[11px] text-white/70 hover:text-[#CFAA7C] inline-flex items-center gap-1"
                    >
                      <Download size={11} /> PDF
                    </button>
                    {p.status === 'SENT' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => respondProposal(p.id, 'APPROVED')}
                          className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 inline-flex items-center gap-1"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                        <button
                          onClick={() => respondProposal(p.id, 'REJECTED')}
                          className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 inline-flex items-center gap-1"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="evz-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-2 text-[#CFAA7C]">
              <Receipt size={15} />
              <span>Invoices & Payments</span>
            </h2>
            {data.clientInvoices.map((inv) => {
              const balance = Math.max(0, inv.amount - inv.paidAmount);
              return (
                <div key={inv.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs space-y-1">
                  <div className="flex justify-between items-center font-bold">
                    <span className="font-mono">{inv.invoiceNo}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#CFAA7C]">{inv.status}</span>
                      <button
                        type="button"
                        onClick={() =>
                          openBrandedPdfPrint({
                            documentType: 'CLIENT INVOICE',
                            title: inv.title,
                            referenceNo: inv.invoiceNo,
                            agencyName: data.organization.name,
                            logoUrl: data.organization.logoUrl
                              ? data.organization.logoUrl.startsWith('http')
                                ? data.organization.logoUrl
                                : `${ASSET_BASE}${data.organization.logoUrl}`
                              : null,
                            issuedTo: data.companyName ? `${data.name} (${data.companyName})` : data.name,
                            status: inv.status,
                            rows: [
                              { label: inv.title, value: formatMoney(inv.amount, inv.currency) },
                              { label: 'Amount Paid to Date', value: formatMoney(inv.paidAmount, inv.currency) },
                            ],
                            totalLabel: 'BALANCE DUE',
                            totalValue: formatMoney(balance, inv.currency),
                          })
                        }
                        className="px-2 py-0.5 rounded border border-white/15 text-[10px] text-white/70 hover:text-[#CFAA7C] inline-flex items-center gap-1"
                      >
                        <Download size={10} /> PDF
                      </button>
                    </div>
                  </div>
                  <div>{inv.title}</div>
                  <div className="text-white/60">
                    Paid {formatMoney(inv.paidAmount, inv.currency)} of{' '}
                    {formatMoney(inv.amount, inv.currency)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
