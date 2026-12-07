'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, MapPin, Search, Send, Store, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

interface MarketVendor {
  id: string;
  name: string;
  category: string;
  city: string;
  serviceDescription?: string | null;
  pricingInfo?: string | null;
  verified: boolean;
  organization: { name: string };
  _count: { assignments: number };
}

function MarketplaceContent({ orgName }: { orgName: string }) {
  const [vendors, setVendors] = useState<MarketVendor[]>([]);
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [q, setQ] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<MarketVendor | null>(null);

  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    if (q) params.set('q', q);
    const data = await apiFetch<MarketVendor[]>(`/public/marketplace?${params.toString()}`);
    setVendors(data);
  }, [category, city, q]);

  useEffect(() => {
    load();
  }, [load]);

  const sendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;
    await apiFetch(`/public/marketplace/${selectedVendor.id}/enquire`, {
      method: 'POST',
      body: JSON.stringify({
        requesterOrg: orgName,
        requesterName: reqName,
        requesterEmail: reqEmail,
        eventDate: eventDate || undefined,
        message,
      }),
    });
    setSentNotice(`Enquiry sent to ${selectedVendor.name}!`);
    setSelectedVendor(null);
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-widest text-[#CFAA7C]">
          Evnzara Market (Verified Discovery Layer)
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
          Event Vendor & Venue Marketplace
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Discover verified suppliers opted into EVNZARA network discovery and send direct quotation enquiries.
        </p>
      </div>

      {sentNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {sentNotice}
        </div>
      )}

      {/* Search & Filters */}
      <div className="evz-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search size={14} className="absolute left-3 top-3 text-white/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search vendor name..."
            className="evz-input w-full pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="evz-input"
        >
          <option value="">All Categories</option>
          <option value="CATERING">Catering</option>
          <option value="AV_TECH">AV & Stage Tech</option>
          <option value="DECORATION">Decoration</option>
          <option value="PHOTOGRAPHY">Photography</option>
          <option value="VIDEOGRAPHY">Videography</option>
          <option value="LIGHTING">Lighting</option>
          <option value="SOUND">Sound</option>
          <option value="VENUE">Venue Providers</option>
          <option value="ENTERTAINMENT">Entertainment</option>
        </select>
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Filter city (e.g., Mumbai)"
          className="evz-input"
        />
      </div>

      {/* Results */}
      {vendors.length === 0 ? (
        <div className="evz-card rounded-2xl p-10 text-center text-sm text-white/55">
          No marketplace vendors match your filter. Enable &quot;List on Evnzara Market&quot; in your Vendor Directory to publish verified suppliers.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendors.map((v) => (
            <div key={v.id} className="evz-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#165788]/30 text-[#9fd1f5]">
                    {v.category}
                  </span>
                  {v.verified && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                      <BadgeCheck size={12} /> Verified
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold">{v.name}</h3>
                <div className="flex items-center gap-2 text-xs text-white/60">
                  <MapPin size={12} className="text-[#CFAA7C]" />
                  <span>{v.city}</span>
                  <span>•</span>
                  <span>{v._count.assignments} recorded engagements</span>
                </div>
                {v.serviceDescription && (
                  <p className="text-xs text-white/70">{v.serviceDescription}</p>
                )}
                {v.pricingInfo && (
                  <div className="text-xs font-semibold text-[#CFAA7C]">{v.pricingInfo}</div>
                )}
              </div>

              <button
                onClick={() => setSelectedVendor(v)}
                className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Store size={13} />
                <span>Request Availability & Quote</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedVendor && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="evz-card rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Enquire: {selectedVendor.name}</h3>
              <button onClick={() => setSelectedVendor(null)} className="text-white/50 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={sendEnquiry} className="space-y-3">
              <input
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="Your Name"
                className="evz-input w-full"
              />
              <input
                type="email"
                required
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder="Your Work Email"
                className="evz-input w-full"
              />
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="evz-input w-full"
              />
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Event city, guest count, and scope needed..."
                className="evz-input w-full"
              />
              <button type="submit" className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5">
                <Send size={13} /> Send Quote Enquiry
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <AppShell>
      {({ activeMembership }) => (
        <MarketplaceContent orgName={activeMembership.organization.name} />
      )}
    </AppShell>
  );
}
