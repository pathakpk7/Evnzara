'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, QrCode, ShieldAlert } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { QrCameraScanner } from '@/components/QrCameraScanner';

interface CommandStats {
  capacity: number;
  totalPasses: number;
  checkedInCount: number;
  remainingPasses: number;
  occupancyPercent: number;
  passes: Array<{
    id: string;
    holderName: string;
    passCode: string;
    tierName: string;
    status: string;
    checkedInAt?: string | null;
    checkedInChapter?: string | null;
  }>;
  incidents: Array<{
    id: string;
    title: string;
    description: string;
    severity: string;
    status: string;
    reportedBy: string;
    assignedTo?: string | null;
    createdAt: string;
  }>;
}

export function CommandTab({ eventId }: { eventId: string }) {
  const [stats, setStats] = useState<CommandStats | null>(null);
  const [passCode, setPassCode] = useState('');
  const [chapterTitle, setChapterTitle] = useState('Main Gate');
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [incTitle, setIncTitle] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [incSeverity, setIncSeverity] = useState('MEDIUM');
  const [incAssignee, setIncAssignee] = useState('');

  const load = useCallback(async () => {
    const data = await apiFetch<CommandStats>(`/events/${eventId}/checkin/stats`);
    setStats(data);
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleScan = async (codeToScan: string) => {
    if (!codeToScan.trim()) return;
    try {
      const res = await apiFetch<{ alreadyCheckedIn: boolean; message: string }>(
        `/events/${eventId}/checkin/scan`,
        {
          method: 'POST',
          body: JSON.stringify({ passCode: codeToScan.trim(), chapterTitle }),
        },
      );
      setScanResult({ ok: !res.alreadyCheckedIn, message: res.message });
      setPassCode('');
      await load();
    } catch (err) {
      setScanResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Scan failed',
      });
    }
  };

  const logIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${eventId}/incidents`, {
      method: 'POST',
      body: JSON.stringify({
        title: incTitle,
        description: incDesc,
        severity: incSeverity,
        assignedTo: incAssignee || undefined,
      }),
    });
    setIncTitle('');
    setIncDesc('');
    setIncAssignee('');
    await load();
  };

  const updateIncident = async (incidentId: string, status: string) => {
    await apiFetch(`/events/${eventId}/incidents/${incidentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await load();
  };

  if (!stats) {
    return (
      <div className="evz-card rounded-2xl p-8 text-center text-sm text-white/55">
        Loading Evnzara Command console...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Capacity Telemetry */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Checked In</div>
          <div className="text-2xl font-bold mt-1 text-emerald-300">
            {stats.checkedInCount} / {stats.totalPasses}
          </div>
        </div>
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Remaining Arrivals</div>
          <div className="text-2xl font-bold mt-1">{stats.remainingPasses}</div>
        </div>
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Venue Capacity</div>
          <div className="text-2xl font-bold mt-1">{stats.capacity}</div>
        </div>
        <div className="evz-card rounded-2xl p-4">
          <div className="text-[11px] uppercase text-white/50">Live Occupancy</div>
          <div className="text-2xl font-bold mt-1 text-[#CFAA7C]">{stats.occupancyPercent}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live QR Check-In Desk */}
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <QrCode size={15} className="text-[#CFAA7C]" />
              <span>Live QR Pass Check-In Console</span>
            </h3>
          </div>

          <QrCameraScanner onScan={(code) => handleScan(code)} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleScan(passCode);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={passCode}
                onChange={(e) => setPassCode(e.target.value)}
                placeholder="Enter / Scan EVZ-... pass code"
                className="evz-input sm:col-span-2 font-mono"
              />
              <input
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="Gate / Chapter"
                className="evz-input"
              />
            </div>
            <button type="submit" className="evz-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold">
              Validate & Check In Pass
            </button>
          </form>

          {scanResult && (
            <div
              className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2 ${
                scanResult.ok
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200'
                  : 'bg-amber-500/15 border border-amber-500/40 text-amber-200'
              }`}
            >
              <CheckCircle2 size={15} />
              <span>{scanResult.message}</span>
            </div>
          )}

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 pt-2 border-t border-white/10">
            {stats.passes.map((p) => (
              <div
                key={p.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold">{p.holderName}</div>
                  <div className="text-[11px] font-mono text-white/50">
                    {p.passCode} • {p.tierName}
                  </div>
                </div>
                {p.status === 'CHECKED_IN' ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300">
                    CHECKED IN
                  </span>
                ) : (
                  <button
                    onClick={() => handleScan(p.passCode)}
                    className="evz-btn-gold px-3 py-1 rounded-lg text-[11px] font-semibold"
                  >
                    1-Click Check-In
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Live Incident & Escalation Log */}
        <div className="evz-card rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ShieldAlert size={15} className="text-[#CFAA7C]" />
            <span>Live Incident & Escalation Log ({stats.incidents.length})</span>
          </h3>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {stats.incidents.map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle size={13} className="text-[#CFAA7C]" />
                    <span>{inc.title}</span>
                  </div>
                  <select
                    value={inc.status}
                    onChange={(e) => updateIncident(inc.id, e.target.value)}
                    className="evz-input text-[10px] py-1 px-2"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
                <p className="text-[11px] text-white/60">{inc.description}</p>
                <div className="text-[10px] text-white/45">
                  Severity: {inc.severity} • Reported by {inc.reportedBy}
                  {inc.assignedTo ? ` • Owner: ${inc.assignedTo}` : ''}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={logIncident} className="pt-3 border-t border-white/10 space-y-2">
            <input
              required
              value={incTitle}
              onChange={(e) => setIncTitle(e.target.value)}
              placeholder="Incident summary (e.g., Gate 2 power drop)"
              className="evz-input w-full"
            />
            <textarea
              required
              rows={2}
              value={incDesc}
              onChange={(e) => setIncDesc(e.target.value)}
              placeholder="Action needed / live details..."
              className="evz-input w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={incSeverity}
                onChange={(e) => setIncSeverity(e.target.value)}
                className="evz-input"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
              <input
                value={incAssignee}
                onChange={(e) => setIncAssignee(e.target.value)}
                placeholder="Assign owner"
                className="evz-input"
              />
            </div>
            <button type="submit" className="evz-btn-gold w-full py-2 rounded-xl text-xs font-semibold">
              Log Live Incident
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
