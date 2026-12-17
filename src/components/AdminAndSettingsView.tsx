import React, { useEffect, useState } from 'react';
import {
  Activity,
  Database,
  Shield,
  Users,
  CheckCircle2,
  Save,
} from 'lucide-react';
import type { AdminOverviewData, DbUser, RecruiterProfile } from '../types/hirewise.ts';
import { authFetch } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface AdminAndSettingsViewProps {
  mode: 'profile' | 'admin';
  user: DbUser | null;
  profile: RecruiterProfile | null;
  adminOverview: AdminOverviewData | null;
  isDemo: boolean;
  onRefreshProfile: () => Promise<void>;
  onRefreshAdmin: () => Promise<void>;
}

export function AdminAndSettingsView({
  mode,
  user,
  profile,
  adminOverview,
  isDemo,
  onRefreshProfile,
  onRefreshAdmin,
}: AdminAndSettingsViewProps) {
  const { pushToast } = useToast();

  // Recruiter Profile Form
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [title, setTitle] = useState(profile?.title || 'Senior Technical Recruiter');
  const [department, setDepartment] = useState(profile?.department || 'Talent Acquisition');
  const [organization, setOrganization] = useState(profile?.organization || 'HireWise Talent Team');
  const [retentionDays, setRetentionDays] = useState(profile?.retentionDays || 90);
  const [savingProfile, setSavingProfile] = useState(false);

  // Health Check
  const [health, setHealth] = useState<{
    status: string;
    database: string;
    geminiConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    setFullName(user?.fullName || '');
    setTitle(profile?.title || 'Senior Technical Recruiter');
    setDepartment(profile?.department || 'Talent Acquisition');
    setOrganization(profile?.organization || 'HireWise Talent Team');
    setRetentionDays(profile?.retentionDays || 90);
  }, [user, profile]);

  useEffect(() => {
    if (mode === 'admin') {
      fetch('/api/health')
        .then((r) => r.json())
        .then(setHealth)
        .catch(() => {});
    }
  }, [mode]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) {
      pushToast({
        type: 'info',
        title: 'Demo Mode',
        message: 'Sign in with Google to persist recruiter profile settings to PostgreSQL.',
      });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          title,
          department,
          organization,
          retentionDays: Number(retentionDays) || 90,
        }),
      });
      if (!res.ok) throw new Error('Profile update failed');
      pushToast({ type: 'success', title: 'Recruiter Profile Updated' });
      await onRefreshProfile();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Save Failed',
        message: err instanceof Error ? err.message : 'Unable to save profile',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUserRoleChange = async (targetUserId: number, role: string) => {
    if (isDemo) {
      pushToast({ type: 'info', title: 'Demo Mode: Role change disabled' });
      return;
    }
    try {
      const res = await authFetch(`/api/admin/users/${targetUserId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error('Failed to update role');
      pushToast({ type: 'success', title: 'User Role Updated' });
      await onRefreshAdmin();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Update Failed',
        message: err instanceof Error ? err.message : 'Error updating role',
      });
    }
  };

  if (mode === 'profile') {
    return (
      <div className="max-w-2xl space-y-6">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Recruiter Profile & Privacy Retention
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Manage your workspace identity, role details, and automated candidate data retention window.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Email (Verified)
              </label>
              <input
                type="text"
                disabled
                value={user?.email || 'demo.recruiter@hirewise.ai'}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-3 py-2 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Organization
              </label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Resume Retention Policy (Days)
              </label>
              <input
                type="number"
                min={7}
                max={365}
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500">
              Assigned Role: <strong className="text-indigo-500 uppercase">{user?.role || 'recruiter'}</strong>
            </span>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] text-white text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingProfile ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Admin Governance View
  if (!isDemo && user?.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-10 text-center max-w-lg mx-auto">
        <Shield className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Administrator Role Required
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          Role-based access control restricts system analytics, user management, and audit logs to users with the Admin role.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* System Health & Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Workspace Users</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
            {adminOverview?.totals.users ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total AI Screenings</span>
            <Activity className="w-4 h-4 text-cyan-500" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
            {adminOverview?.totals.screenings ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>PostgreSQL Database</span>
            <Database className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-display text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-2">
            {health?.database === 'connected' ? 'Connected' : health?.database || 'Checking...'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Gemini AI Engine</span>
            <CheckCircle2 className="w-4 h-4 text-violet-500" />
          </div>
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white mt-2">
            {health?.geminiConfigured ? 'Configured' : 'Checking...'}
          </p>
        </div>
      </div>

      {/* User & Role Management Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
          User & Role-Based Access Control
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Recruiter</th>
                <th className="py-2.5 px-3 font-semibold">Email</th>
                <th className="py-2.5 px-3 font-semibold">Role</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(adminOverview?.users || []).map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                    {u.fullName || 'Recruiter'}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td className="py-3 px-3">
                    <select
                      value={u.role}
                      disabled={u.id === user?.id}
                      onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-2 py-1 text-xs"
                    >
                      <option value="recruiter">recruiter</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3 px-3 text-emerald-600 dark:text-emerald-400 font-medium">
                    {u.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
          System Activity & Security Audit Logs
        </h3>
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {(adminOverview?.logs || []).map((log) => (
            <div
              key={log.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/70 text-xs"
            >
              <div>
                <span className="font-mono font-semibold text-indigo-600 dark:text-cyan-400 mr-2">
                  {log.action}
                </span>
                <span className="text-slate-700 dark:text-slate-300">{log.details}</span>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
