'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Calendar, CheckCircle2, MapPin, Receipt, Store } from 'lucide-react';
import { EvnzaraMark } from '@/components/EvnzaraMark';
import { apiFetch, formatMoney } from '@/lib/api';

interface VendorPortalData {
  id: string;
  name: string;
  category: string;
  city: string;
  contactName: string;
  verified: boolean;
  organization: { name: string; currency: string };
  assignments: Array<{
    id: string;
    roleLabel: string;
    quotedAmount: number;
    agreedAmount: number;
    availabilityStatus: string;
    serviceSpecs?: string | null;
    status: string;
    event: {
      id: string;
      title: string;
      venue: string;
      city: string;
      startDate: string;
      currency: string;
    };
  }>;
  expenses: Array<{
    id: string;
    title: string;
    amount: number;
    paymentStatus: string;
    receiptRef?: string | null;
  }>;
}

export default function VendorPortalPage() {
  const params = useParams<{ token: string }>();
  const [data, setData] = useState<VendorPortalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quoteMap, setQuoteMap] = useState<
    Record<string, { quotedAmount: string; availabilityStatus: string; serviceSpecs: string }>
  >({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<VendorPortalData>(`/public/vendor-portal/${params.token}`);
      setData(res);
      const map: Record<
        string,
        { quotedAmount: string; availabilityStatus: string; serviceSpecs: string }
      > = {};
      for (const a of res.assignments) {
        map[a.id] = {
          quotedAmount: String(a.quotedAmount),
          availabilityStatus: a.availabilityStatus,
          serviceSpecs: a.serviceSpecs || '',
        };
      }
      setQuoteMap(map);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Vendor portal link invalid');
    }
  }, [params.token]);

  useEffect(() => {
    load();
  }, [load]);

  const submitQuote = async (assignmentId: string) => {
    const q = quoteMap[assignmentId];
    if (!q) return;
    await apiFetch(`/public/vendor-portal/${params.token}/assignments/${assignmentId}/quote`, {
      method: 'POST',
      body: JSON.stringify({
        quotedAmount: Number(q.quotedAmount) || 0,
        availabilityStatus: q.availabilityStatus,
        serviceSpecs: q.serviceSpecs,
      }),
    });
    setSavedId(assignmentId);
    await load();
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="evz-card rounded-2xl p-8 max-w-md text-center space-y-3">
          <EvnzaraMark size={30} className="mx-auto text-white" />
          <h1 className="text-lg font-bold">Vendor Portal Unavailable</h1>
          <p className="text-xs text-white/60">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-white/60">
        Loading Vendor Portal...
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
            <span className="text-xs text-[#CFAA7C]">Vendor Portal • {data.organization.name}</span>
          </div>
          <span className="text-xs text-white/70">{data.name}</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
        <div className="evz-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#CFAA7C] font-semibold">
              Restricted Vendor Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">{data.name}</h1>
            <p className="text-xs sm:text-sm text-white/65 mt-1">
              {data.category} • {data.city} • Primary Contact: {data.contactName}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#165788]/30 text-[#9fd1f5] self-start">
            {data.assignments.length} Assigned Engagements
          </span>
        </div>

        {/* Engagements & Quotations */}
        <section className="space-y-4">
          <h2 className="text-base font-bold text-[#CFAA7C] flex items-center gap-2">
            <Store size={16} />
            <span>Quotation Requests & Bookings</span>
          </h2>
          {data.assignments.length === 0 ? (
            <div className="evz-card rounded-2xl p-6 text-xs text-white/55">
              No event engagements assigned yet.
            </div>
          ) : (
            <div className="space-y-4">
              {data.assignments.map((a) => {
                const draft = quoteMap[a.id] || {
                  quotedAmount: String(a.quotedAmount),
                  availabilityStatus: a.availabilityStatus,
                  serviceSpecs: a.serviceSpecs || '',
                };
                return (
                  <div key={a.id} className="evz-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#CFAA7C]">{a.status}</div>
                        <h3 className="text-base font-bold">{a.event.title}</h3>
                        <div className="flex flex-wrap gap-3 text-xs text-white/60 mt-1">
                          <span>Scope: {a.roleLabel}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} /> {a.event.venue}, {a.event.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} /> {new Date(a.event.startDate).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right text-xs">
                        <div className="text-white/50">Agreed Value</div>
                        <div className="font-mono font-bold text-sm text-[#CFAA7C]">
                          {formatMoney(a.agreedAmount, a.event.currency)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10">
                      <input
                        type="number"
                        value={draft.quotedAmount}
                        onChange={(e) =>
                          setQuoteMap((prev) => ({
                            ...prev,
                            [a.id]: { ...draft, quotedAmount: e.target.value },
                          }))
                        }
                        placeholder="Quoted Amount"
                        className="evz-input text-xs"
                      />
                      <select
                        value={draft.availabilityStatus}
                        onChange={(e) =>
                          setQuoteMap((prev) => ({
                            ...prev,
                            [a.id]: { ...draft, availabilityStatus: e.target.value },
                          }))
                        }
                        className="evz-input text-xs"
                      >
                        <option value="CONFIRMED">Available</option>
                        <option value="PENDING">Checking</option>
                        <option value="UNAVAILABLE">Unavailable</option>
                      </select>
                      <input
                        value={draft.serviceSpecs}
                        onChange={(e) =>
                          setQuoteMap((prev) => ({
                            ...prev,
                            [a.id]: { ...draft, serviceSpecs: e.target.value },
                          }))
                        }
                        placeholder="Deliverables / Specs"
                        className="evz-input text-xs sm:col-span-2"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      {savedId === a.id ? (
                        <span className="text-xs text-emerald-300 inline-flex items-center gap-1">
                          <CheckCircle2 size={13} /> Quotation updated for agency review.
                        </span>
                      ) : (
                        <span className="text-[11px] text-white/45">
                          Update your availability or quote directly for the agency team.
                        </span>
                      )}
                      <button
                        onClick={() => submitQuote(a.id)}
                        className="evz-btn-primary px-4 py-2 rounded-xl text-xs font-semibold"
                      >
                        Submit / Update Quote
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Payout Visibility */}
        <section className="evz-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2 text-[#CFAA7C]">
            <Receipt size={15} />
            <span>Invoices & Payout Status</span>
          </h2>
          {data.expenses.length === 0 ? (
            <p className="text-xs text-white/50">No payouts recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {data.expenses.map((ex) => (
                <div
                  key={ex.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex justify-between items-center"
                >
                  <div>
                    <div className="font-semibold">{ex.title}</div>
                    {ex.receiptRef && (
                      <div className="text-[10px] font-mono text-white/50">Ref: {ex.receiptRef}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-mono">
                      {formatMoney(ex.amount, data.organization.currency)}
                    </div>
                    <div className="text-[10px] text-[#CFAA7C]">{ex.paymentStatus}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
