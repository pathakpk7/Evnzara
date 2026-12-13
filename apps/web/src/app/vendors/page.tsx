'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, ExternalLink, Mail, MapPin, Phone, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';
import Folder from '@/components/Folder';

interface VendorItem {
  id: string;
  name: string;
  category: string;
  contactName: string;
  email?: string | null;
  phone: string;
  city: string;
  serviceDescription?: string | null;
  pricingInfo?: string | null;
  verified?: boolean;
  publicListed?: boolean;
  portalToken?: string | null;
  gstNumber?: string | null;
  rating: number;
  _count?: { assignments: number; expenses: number };
}

function VendorsDirectoryContent({ orgId }: { orgId: string }) {
  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('CATERING');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [pricingInfo, setPricingInfo] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [verified, setVerified] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<VendorItem[]>(`/orgs/${orgId}/vendors`);
      setVendors(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load vendors');
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const addVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/orgs/${orgId}/vendors`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          category,
          contactName,
          phone,
          email: email || undefined,
          city,
          serviceDescription: serviceDescription || undefined,
          pricingInfo: pricingInfo || undefined,
          verified,
          gstNumber: gstNumber || undefined,
        }),
      });
      setName('');
      setContactName('');
      setPhone('');
      setEmail('');
      setCity('');
      setServiceDescription('');
      setPricingInfo('');
      setGstNumber('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add vendor');
    }
  };

  const deleteVendor = async (vendorId: string) => {
    try {
      await apiFetch(`/orgs/${orgId}/vendors/${vendorId}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove vendor');
    }
  };

  const toggleMarket = async (vendorId: string, nextVal: boolean) => {
    await apiFetch(`/orgs/${orgId}/vendors/${vendorId}/listing`, {
      method: 'PATCH',
      body: JSON.stringify({ publicListed: nextVal }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Vendor Directory</h1>
        <p className="text-sm text-white/60 mt-1">
          Centralized agency supplier roster with verification, service specs, pricing bands, and internal performance records.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={addVendor} className="evz-card rounded-2xl p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold text-[#CFAA7C] uppercase tracking-wider">
            Onboard New Vendor
          </h2>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Vendor / Company Name"
            className="evz-input w-full"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="evz-input w-full"
          >
            <option value="CATERING">Catering</option>
            <option value="PHOTOGRAPHY">Photography</option>
            <option value="VIDEOGRAPHY">Videography</option>
            <option value="DECORATION">Decoration</option>
            <option value="LIGHTING">Lighting</option>
            <option value="SOUND">Sound</option>
            <option value="AV_TECH">AV & Stage Tech</option>
            <option value="TRANSPORTATION">Transportation</option>
            <option value="ACCOMMODATION">Accommodation</option>
            <option value="ENTERTAINMENT">Entertainment</option>
            <option value="PRINTING">Printing</option>
            <option value="SECURITY">Security</option>
            <option value="VENUE">Venue Providers</option>
          </select>
          <input
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Primary Contact Name"
            className="evz-input w-full"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone / WhatsApp (+91 ...)"
            className="evz-input w-full"
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (optional)"
            className="evz-input w-full"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Service Location"
              className="evz-input w-full"
            />
            <input
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value)}
              placeholder="GST / Tax ID"
              className="evz-input w-full"
            />
          </div>
          <input
            value={pricingInfo}
            onChange={(e) => setPricingInfo(e.target.value)}
            placeholder="Base pricing (e.g., ₹1,200/plate)"
            className="evz-input w-full"
          />
          <textarea
            rows={2}
            value={serviceDescription}
            onChange={(e) => setServiceDescription(e.target.value)}
            placeholder="Service description & deliverables..."
            className="evz-input w-full"
          />
          <label className="flex items-center gap-2 text-xs text-white/75 cursor-pointer">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
            />
            <span>Mark as Agency-Verified Vendor</span>
          </label>
          <button
            type="submit"
            className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus size={14} />
            <span>Add Vendor to Directory</span>
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {vendors.length > 0 && (
            <div className="evz-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#CFAA7C]">
                    Interactive Vendor Dossiers
                  </div>
                  <p className="text-[11px] text-white/55">
                    Click a folder to fan out supplier sheets or drag cards onto your desk.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-around gap-8 py-4">
                {(() => {
                  const verifiedList = vendors.filter((v) => v.verified);
                  const marketList = vendors.filter((v) => v.publicListed);
                  const folders = [
                    {
                      label: `All Suppliers (${vendors.length})`,
                      color: '#165788',
                      list: vendors.slice(0, 6),
                    },
                    {
                      label: `Verified (${verifiedList.length})`,
                      color: '#2e7d6b',
                      list: (verifiedList.length ? verifiedList : vendors).slice(0, 6),
                    },
                    {
                      label: `Marketplace (${marketList.length})`,
                      color: '#9c784d',
                      list: (marketList.length ? marketList : vendors).slice(0, 6),
                    },
                  ];
                  return folders.map((f) => (
                    <Folder
                      key={f.label}
                      label={f.label}
                      variant="glass"
                      mode="flap"
                      color={f.color}
                      size={0.92}
                      items={f.list.map((v) => ({
                        title: v.name,
                        description: `${v.category} • ${v.city}${v.pricingInfo ? ` • ${v.pricingInfo}` : ''}`,
                        portalToken: v.portalToken,
                      }))}
                      onItemClick={(item: { portalToken?: string | null }) => {
                        if (item?.portalToken) {
                          window.open(`/vendor-portal/${item.portalToken}`, '_blank', 'noopener,noreferrer');
                        }
                      }}
                    />
                  ));
                })()}
              </div>
            </div>
          )}

          {loading ? (
            <div className="evz-card rounded-2xl p-8 text-center text-sm text-white/55">
              Loading vendors...
            </div>
          ) : vendors.length === 0 ? (
            <div className="evz-card rounded-2xl p-8 text-center text-sm text-white/55">
              No vendors onboarded yet. Add your first vendor on the left.
            </div>
          ) : (
            vendors.map((v) => (
              <div
                key={v.id}
                className="evz-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#165788]/30 text-[#9fd1f5]">
                      {v.category}
                    </span>
                    {v.verified && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                        <BadgeCheck size={11} /> Verified
                      </span>
                    )}
                    {v.pricingInfo && (
                      <span className="text-[11px] text-[#CFAA7C] font-medium">
                        {v.pricingInfo}
                      </span>
                    )}
                    {v.gstNumber && (
                      <span className="text-[11px] font-mono text-white/45">
                        GST: {v.gstNumber}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold">{v.name}</h3>
                  {v.serviceDescription && (
                    <p className="text-xs text-white/60">{v.serviceDescription}</p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/65">
                    <span>Contact: {v.contactName}</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone size={12} /> {v.phone}
                    </span>
                    {v.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail size={12} /> {v.email}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} /> {v.city}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="text-right text-xs text-white/50">
                    {v._count?.assignments || 0} events • {v._count?.expenses || 0} payouts
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleMarket(v.id, !v.publicListed)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border ${
                        v.publicListed
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-white/[0.04] border-white/10 text-white/60'
                      }`}
                    >
                      {v.publicListed ? 'Listed on Market' : 'List on Market'}
                    </button>
                    {v.portalToken && (
                      <Link
                        href={`/vendor-portal/${v.portalToken}`}
                        target="_blank"
                        className="evz-btn-gold px-2.5 py-1 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1"
                      >
                        <ExternalLink size={11} />
                        <span>Portal</span>
                      </Link>
                    )}
                    <button
                      onClick={() => deleteVendor(v.id)}
                      className="p-1.5 rounded-lg text-white/40 hover:text-red-300 hover:bg-red-500/10 transition"
                      title="Remove vendor"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function VendorsPage() {
  return (
    <AppShell>
      {({ activeMembership }) => <VendorsDirectoryContent orgId={activeMembership.organizationId} />}
    </AppShell>
  );
}
