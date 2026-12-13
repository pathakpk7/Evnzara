'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  CheckSquare,
  Compass,
  CreditCard,
  LogOut,
  Menu,
  Smartphone,
  Sparkles,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import { EvnzaraMark } from './EvnzaraMark';
import {
  apiFetch,
  getActiveOrgId,
  setActiveOrgId,
  setStoredToken,
} from '@/lib/api';
import type { MembershipItem, UserProfile } from '@/lib/types';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  linkHref?: string | null;
  createdAt: string;
}

interface AppShellProps {
  children: (ctx: {
    user: UserProfile;
    activeMembership: MembershipItem;
    refreshUser: () => Promise<void>;
  }) => React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeOrgId, setActiveOrgState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUser = async () => {
    try {
      const data = await apiFetch<{ user: UserProfile }>('/auth/me');
      setUser(data.user);
      const savedOrg = getActiveOrgId();
      const matched =
        data.user.memberships.find((m) => m.organizationId === savedOrg) ||
        data.user.memberships[0];
      if (matched) {
        setActiveOrgState(matched.organizationId);
        setActiveOrgId(matched.organizationId);
      }
    } catch {
      setStoredToken(null);
      router.push('/auth');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeOrgId) return;
    apiFetch<{ unreadCount: number; items: NotificationItem[] }>(
      `/orgs/${activeOrgId}/notifications`,
    )
      .then((res) => {
        setNotifications(res.items);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
  }, [activeOrgId, pathname]);

  const markAllRead = async () => {
    if (!activeOrgId) return;
    await apiFetch(`/orgs/${activeOrgId}/notifications/read-all`, { method: 'POST' });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setActiveOrgId(null);
    router.push('/auth');
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <EvnzaraMark size={40} className="text-white animate-pulse" />
          <p className="text-sm text-white/60 tracking-wide">
            Initializing EVNZARA EventOS...
          </p>
        </div>
      </div>
    );
  }

  const activeMembership =
    user.memberships.find((m) => m.organizationId === activeOrgId) ||
    user.memberships[0];

  if (!activeMembership) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="evz-card rounded-2xl p-8 max-w-md text-center">
          <EvnzaraMark size={36} className="mx-auto mb-4 text-white" />
          <h2 className="text-xl font-semibold mb-2">No Workspace Found</h2>
          <p className="text-sm text-white/60 mb-6">
            Sign out and register an organization workspace to start using EVNZARA.
          </p>
          <button
            onClick={handleLogout}
            className="evz-btn-primary px-5 py-2.5 rounded-lg text-sm font-medium"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  const navGroups = [
    {
      label: 'Workspace',
      items: [
        { href: '/dashboard', label: 'Events Studio', icon: CalendarDays },
        { href: '/calendar', label: 'Event Calendar', icon: Calendar },
      ],
    },
    {
      label: 'Management',
      items: [
        { href: '/clients', label: 'Client CRM & Portal', icon: Briefcase },
        { href: '/vendors', label: 'Vendor Directory', icon: Store },
        { href: '/marketplace', label: 'Evnzara Market', icon: Compass },
      ],
    },
    {
      label: 'Operations',
      items: [
        { href: '/tasks', label: 'Task Board', icon: CheckSquare },
        { href: '/finance', label: 'Finance Ledger', icon: Wallet },
        { href: '/discover', label: 'Public Discover Feed', icon: Sparkles },
        { href: '/app', label: 'Pocket App Mode', icon: Smartphone },
      ],
    },
    {
      label: 'Insights & Admin',
      items: [
        { href: '/insights', label: 'Insights & AI Query', icon: BarChart3 },
        { href: '/settings', label: 'Org, Team & Billing', icon: CreditCard },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#050D16]/90 backdrop-blur sticky top-0 z-40">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <EvnzaraMark size={22} className="text-white" />
          <span className="font-bold tracking-[0.18em] text-sm">EVNZARA</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative p-2 rounded-lg border border-white/10 text-white/80"
            aria-label="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#CFAA7C] text-[#050D16] text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="p-2 rounded-lg border border-white/10 text-white/80"
            aria-label="Toggle Menu"
          >
            {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'fixed inset-0 z-30 flex' : 'hidden'
        } lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/10 bg-[#050D16]/95 backdrop-blur-xl`}
      >
        <div className="flex flex-col flex-1 p-5 gap-5 overflow-y-auto">
          <div className="hidden lg:flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-3">
              <EvnzaraMark size={26} className="text-white" />
              <div>
                <div className="font-bold tracking-[0.2em] text-sm leading-none">
                  EVNZARA
                </div>
                <div className="text-[10px] text-[#CFAA7C] tracking-widest uppercase mt-1">
                  EventOS v1.0
                </div>
              </div>
            </Link>
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2 rounded-lg border border-white/10 text-white/70 hover:text-white"
              title="Notifications"
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#CFAA7C] text-[#050D16] text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Organization Switcher */}
          <div className="rounded-xl p-3 bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-white/50 mb-1">
              <Building2 size={12} className="text-[#CFAA7C]" />
              <span>Workspace</span>
            </div>
            <select
              value={activeMembership.organizationId}
              onChange={(e) => {
                setActiveOrgState(e.target.value);
                setActiveOrgId(e.target.value);
              }}
              className="w-full bg-transparent text-sm font-semibold text-white focus:outline-none cursor-pointer"
            >
              {user.memberships.map((m) => (
                <option
                  key={m.organizationId}
                  value={m.organizationId}
                  className="bg-[#050D16] text-white"
                >
                  {m.organization.name} ({m.role})
                </option>
              ))}
            </select>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-white/55">
              <span>{activeMembership.organization.plan.replace('_', ' ')}</span>
              <span className="text-[#CFAA7C]">{activeMembership.organization.currency}</span>
            </div>
          </div>

          {/* Grouped Navigation */}
          <nav className="flex flex-col gap-4">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-2 text-[10px] uppercase tracking-widest text-white/40 font-semibold">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(item.href + '/');
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
                        active
                          ? 'bg-[#165788]/30 text-white border border-[#165788]/70 shadow-sm'
                          : 'text-white/65 hover:text-white hover:bg-white/[0.05]'
                      }`}
                    >
                      <Icon size={16} className={active ? 'text-[#CFAA7C]' : 'text-white/50'} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Brand Callout + User */}
          <div className="mt-auto space-y-3">
            <div className="rounded-xl p-3 evz-card-charcoal">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#CFAA7C] mb-1">
                <Sparkles size={12} />
                <span>Every Event. Beyond Expectations.</span>
              </div>
              <p className="text-[11px] text-white/65 leading-relaxed">
                Agency CRM, Finance Ledger, Studio, Connect, Command QR & AI in one workspace.
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{user.name}</div>
                <div className="text-[11px] text-white/45 truncate">{user.email}</div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-lg text-white/55 hover:text-white hover:bg-white/10 transition"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={() => setNotifOpen(false)}>
          <div
            className="w-full max-w-sm bg-[#050D16] border-l border-white/15 h-full p-5 flex flex-col gap-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Bell size={15} className="text-[#CFAA7C]" />
                <span>Notifications ({unreadCount} unread)</span>
              </h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-[11px] text-[#CFAA7C] hover:underline">
                    Mark all read
                  </button>
                )}
                <button onClick={() => setNotifOpen(false)} className="text-white/50 hover:text-white">
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="space-y-2.5">
              {notifications.length === 0 ? (
                <p className="text-xs text-white/50">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-xl border text-xs ${
                      n.isRead
                        ? 'bg-white/[0.02] border-white/10 text-white/65'
                        : 'bg-[#165788]/20 border-[#165788]/50 text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{n.title}</span>
                      <span className="text-[10px] text-[#CFAA7C]">{n.category}</span>
                    </div>
                    <p className="text-[11px] text-white/65 mt-1">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children({ user, activeMembership, refreshUser: loadUser })}
        </div>
      </main>
    </div>
  );
}
