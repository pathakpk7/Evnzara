'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Download,
  ExternalLink,
  FileText,
  MessageSquare,
  Plus,
  Receipt,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatMoney } from '@/lib/api';
import { openBrandedPdfPrint } from '@/lib/printPdf';

const LEAD_STAGES = [
  'NEW_LEAD',
  'CONTACTED',
  'REQUIREMENTS_COLLECTED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'WON',
  'LOST',
] as const;

interface ClientSummary {
  id: string;
  name: string;
  companyName?: string | null;
  email?: string | null;
  phone: string;
  city?: string | null;
  leadStage: string;
  portalToken: string;
  _count?: { events: number; proposals: number; clientInvoices: number; communications: number };
}

interface ClientDetail extends ClientSummary {
  requirements?: string | null;
  events: Array<{ id: string; title: string; status: string; startDate: string }>;
  communications: Array<{ id: string; channel: string; summary: string; loggedBy: string; createdAt: string }>;
  proposals: Array<{ id: string; title: string; amount: number; currency: string; status: string; summary?: string | null }>;
  clientInvoices: Array<{
    id: string;
    invoiceNo: string;
    title: string;
    amount: number;
    paidAmount: number;
    currency: string;
    status: string;
    event: { id: string; title: string };
  }>;
}

function ClientsCrmContent({ orgId, currency }: { orgId: string; currency: string }) {
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [selected, setSelected] = useState<ClientDetail | null>(null);
  const [eventsList, setEventsList] = useState<Array<{ id: string; title: string }>>([]);

  // New Client form
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [requirements, setRequirements] = useState('');

  // Communication / Proposal / Invoice forms
  const [commChannel, setCommChannel] = useState('CALL');
  const [commSummary, setCommSummary] = useState('');
  const [propTitle, setPropTitle] = useState('');
  const [propAmount, setPropAmount] = useState('');
  const [invEventId, setInvEventId] = useState('');
  const [invTitle, setInvTitle] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    const [cls, evs] = await Promise.all([
      apiFetch<ClientSummary[]>(`/orgs/${orgId}/clients`),
      apiFetch<Array<{ id: string; title: string }>>(`/orgs/${orgId}/events`),
    ]);
    setClients(cls);
    setEventsList(evs);
    if (evs[0] && !invEventId) setInvEventId(evs[0].id);
    if (cls[0] && !selected) {
      const detail = await apiFetch<ClientDetail>(`/orgs/${orgId}/clients/${cls[0].id}`);
      setSelected(detail);
    }
  }, [orgId, invEventId, selected]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const selectClient = async (clientId: string) => {
    const detail = await apiFetch<ClientDetail>(`/orgs/${orgId}/clients/${clientId}`);
    setSelected(detail);
  };

  const createClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await apiFetch<ClientSummary>(`/orgs/${orgId}/clients`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          companyName: companyName || undefined,
          phone,
          email: email || undefined,
          city: city || undefined,
          requirements: requirements || undefined,
        }),
      });
      setName('');
      setCompanyName('');
      setPhone('');
      setEmail('');
      setCity('');
      setRequirements('');
      await loadList();
      await selectClient(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create client');
    }
  };

  const updateStage = async (leadStage: string) => {
    if (!selected) return;
    await apiFetch(`/orgs/${orgId}/clients/${selected.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ leadStage }),
    });
    await selectClient(selected.id);
    const cls = await apiFetch<ClientSummary[]>(`/orgs/${orgId}/clients`);
    setClients(cls);
  };

  const addCommunication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await apiFetch(`/orgs/${orgId}/clients/${selected.id}/communications`, {
      method: 'POST',
      body: JSON.stringify({ channel: commChannel, summary: commSummary }),
    });
    setCommSummary('');
    await selectClient(selected.id);
  };

  const addProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await apiFetch(`/orgs/${orgId}/clients/${selected.id}/proposals`, {
      method: 'POST',
      body: JSON.stringify({
        title: propTitle,
        amount: Number(propAmount) || 0,
        eventId: invEventId || undefined,
      }),
    });
    setPropTitle('');
    setPropAmount('');
    await selectClient(selected.id);
  };

  const issueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !invEventId) return;
    await apiFetch(`/orgs/${orgId}/clients/${selected.id}/invoices`, {
      method: 'POST',
      body: JSON.stringify({
        eventId: invEventId,
        title: invTitle,
        amount: Number(invAmount) || 0,
      }),
    });
    setInvTitle('');
    setInvAmount('');
    await selectClient(selected.id);
  };

  const recordPayment = async (invoiceId: string, balance: number) => {
    await apiFetch(`/orgs/${orgId}/client-invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify({
        amount: balance,
        method: 'UPI',
        referenceNo: `UPI-${Date.now().toString().slice(-6)}`,
      }),
    });
    if (selected) await selectClient(selected.id);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Client CRM & Lead Pipeline</h1>
        <p className="text-sm text-white/60 mt-1">
          Manage leads, requirements, proposals, client invoices, and restricted Client Portal links.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Pipeline Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {LEAD_STAGES.map((st) => {
          const count = clients.filter((c) => c.leadStage === st).length;
          return (
            <div key={st} className="evz-card rounded-xl p-3 text-center">
              <div className="text-[9px] uppercase tracking-wider text-white/50 truncate">
                {st.replace(/_/g, ' ')}
              </div>
              <div className="text-lg font-bold text-[#CFAA7C] mt-1">{count}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Add Client + List */}
        <div className="space-y-4">
          <form onSubmit={createClient} className="evz-card rounded-2xl p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
              Add Client / Lead
            </div>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Client Contact Name"
              className="evz-input w-full"
            />
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company / Family Name"
              className="evz-input w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="evz-input w-full"
              />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="evz-input w-full"
              />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="evz-input w-full"
            />
            <textarea
              rows={2}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Event requirements & brief..."
              className="evz-input w-full"
            />
            <button type="submit" className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5">
              <Plus size={14} />
              <span>Save Client</span>
            </button>
          </form>

          <div className="evz-card rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold text-white/60 uppercase px-1">
              Clients ({clients.length})
            </div>
            {clients.map((c) => (
              <button
                key={c.id}
                onClick={() => selectClient(c.id)}
                className={`w-full text-left p-3 rounded-xl border transition text-xs ${
                  selected?.id === c.id
                    ? 'bg-[#165788]/30 border-[#165788]'
                    : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="font-bold">{c.name}</div>
                <div className="text-[11px] text-white/55">
                  {c.companyName || c.phone} •{' '}
                  <span className="text-[#CFAA7C]">{c.leadStage.replace(/_/g, ' ')}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Selected Client Workspace */}
        <div className="lg:col-span-2 space-y-4">
          {!selected ? (
            <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
              Select or create a client to view pipeline, proposals, communications, and portal link.
            </div>
          ) : (
            <>
              <div className="evz-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Briefcase size={15} className="text-[#CFAA7C]" />
                    <h2 className="text-lg font-bold">{selected.name}</h2>
                  </div>
                  <p className="text-xs text-white/60 mt-0.5">
                    {selected.companyName ? `${selected.companyName} • ` : ''}
                    {selected.phone} {selected.email ? `• ${selected.email}` : ''}
                  </p>
                  {selected.requirements && (
                    <p className="text-xs text-white/75 mt-2">{selected.requirements}</p>
                  )}
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <select
                    value={selected.leadStage}
                    onChange={(e) => updateStage(e.target.value)}
                    className="evz-input text-xs"
                  >
                    {LEAD_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <Link
                    href={`/client-portal/${selected.portalToken}`}
                    target="_blank"
                    className="evz-btn-gold px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink size={12} />
                    <span>Open Client Portal</span>
                  </Link>
                </div>
              </div>

              {/* Proposals + Client Invoices */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="evz-card rounded-2xl p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C] flex items-center gap-1.5">
                    <FileText size={14} />
                    <span>Proposals ({selected.proposals.length})</span>
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selected.proposals.map((p) => (
                      <div key={p.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 font-semibold">
                            <span>{p.title}</span>
                            <span className="text-[#CFAA7C]">{formatMoney(p.amount, p.currency)}</span>
                          </div>
                          <div className="text-[10px] text-white/55 mt-0.5">Status: {p.status}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openBrandedPdfPrint({
                              documentType: 'PROPOSAL',
                              title: p.title,
                              issuedTo: selected.companyName
                                ? `${selected.name} (${selected.companyName})`
                                : selected.name,
                              status: p.status,
                              rows: [{ label: p.title, value: formatMoney(p.amount, p.currency) }],
                              totalLabel: 'PROPOSED QUOTE',
                              totalValue: formatMoney(p.amount, p.currency),
                            })
                          }
                          className="p-1.5 rounded-lg border border-white/15 hover:border-[#CFAA7C]/60 text-white/70 hover:text-[#CFAA7C]"
                          title="Download Proposal PDF"
                        >
                          <Download size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={addProposal} className="pt-2 border-t border-white/10 space-y-2">
                    <input
                      required
                      value={propTitle}
                      onChange={(e) => setPropTitle(e.target.value)}
                      placeholder="Proposal title"
                      className="evz-input w-full"
                    />
                    <input
                      type="number"
                      required
                      value={propAmount}
                      onChange={(e) => setPropAmount(e.target.value)}
                      placeholder={`Quote Amount (${currency})`}
                      className="evz-input w-full"
                    />
                    <button type="submit" className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold">
                      Send Proposal to Client Portal
                    </button>
                  </form>
                </div>

                <div className="evz-card rounded-2xl p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C] flex items-center gap-1.5">
                    <Receipt size={14} />
                    <span>Client Invoices ({selected.clientInvoices.length})</span>
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selected.clientInvoices.map((inv) => {
                      const balance = Math.max(0, inv.amount - inv.paidAmount);
                      return (
                        <div key={inv.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs space-y-1">
                          <div className="flex justify-between items-center font-semibold">
                            <span>{inv.invoiceNo}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[#CFAA7C]">{inv.status}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  openBrandedPdfPrint({
                                    documentType: 'CLIENT INVOICE',
                                    title: inv.title,
                                    referenceNo: inv.invoiceNo,
                                    issuedTo: selected.companyName
                                      ? `${selected.name} (${selected.companyName})`
                                      : selected.name,
                                    status: inv.status,
                                    rows: [
                                      { label: inv.title, value: formatMoney(inv.amount, inv.currency) },
                                      { label: 'Amount Paid to Date', value: formatMoney(inv.paidAmount, inv.currency) },
                                    ],
                                    totalLabel: 'BALANCE DUE',
                                    totalValue: formatMoney(balance, inv.currency),
                                  })
                                }
                                className="p-1 rounded border border-white/15 hover:border-[#CFAA7C]/60 text-white/70 hover:text-[#CFAA7C]"
                                title="Download Invoice PDF"
                              >
                                <Download size={11} />
                              </button>
                            </div>
                          </div>
                          <div className="text-[11px] text-white/65">
                            {inv.title} • Paid {formatMoney(inv.paidAmount, inv.currency)} /{' '}
                            {formatMoney(inv.amount, inv.currency)}
                          </div>
                          {balance > 0 && (
                            <button
                              onClick={() => recordPayment(inv.id, balance)}
                              className="evz-btn-primary px-2.5 py-1 rounded text-[10px] font-semibold"
                            >
                              Record Balance ({formatMoney(balance, inv.currency)})
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={issueInvoice} className="pt-2 border-t border-white/10 space-y-2">
                    <select
                      value={invEventId}
                      onChange={(e) => setInvEventId(e.target.value)}
                      className="evz-input w-full"
                    >
                      {eventsList.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={invTitle}
                        onChange={(e) => setInvTitle(e.target.value)}
                        placeholder="Invoice title"
                        className="evz-input"
                      />
                      <input
                        type="number"
                        required
                        value={invAmount}
                        onChange={(e) => setInvAmount(e.target.value)}
                        placeholder="Amount"
                        className="evz-input"
                      />
                    </div>
                    <button type="submit" className="evz-btn-primary w-full py-2 rounded-xl text-xs font-semibold">
                      Issue Client Invoice
                    </button>
                  </form>
                </div>
              </div>

              {/* Communication History */}
              <div className="evz-card rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C] flex items-center gap-1.5">
                  <MessageSquare size={14} />
                  <span>Communication Log ({selected.communications.length})</span>
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selected.communications.map((cm) => (
                    <div key={cm.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs">
                      <span className="text-[#CFAA7C] font-semibold mr-2">[{cm.channel}]</span>
                      <span>{cm.summary}</span>
                      <span className="text-white/40 ml-2">— {cm.loggedBy}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={addCommunication} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
                  <select
                    value={commChannel}
                    onChange={(e) => setCommChannel(e.target.value)}
                    className="evz-input sm:w-36"
                  >
                    <option value="CALL">CALL</option>
                    <option value="WHATSAPP">WHATSAPP</option>
                    <option value="EMAIL">EMAIL</option>
                    <option value="MEETING">MEETING</option>
                    <option value="NOTE">NOTE</option>
                  </select>
                  <input
                    required
                    value={commSummary}
                    onChange={(e) => setCommSummary(e.target.value)}
                    placeholder="Log meeting notes, requirements, or follow-up..."
                    className="evz-input flex-1"
                  />
                  <button type="submit" className="evz-btn-gold px-4 py-2 rounded-xl text-xs font-semibold">
                    Log Note
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  return (
    <AppShell>
      {({ activeMembership }) => (
        <ClientsCrmContent
          orgId={activeMembership.organizationId}
          currency={activeMembership.organization.currency}
        />
      )}
    </AppShell>
  );
}
