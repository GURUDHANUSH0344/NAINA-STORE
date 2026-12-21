import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { authService } from '../../services/authService';
import { analyticsService } from '../../services/analyticsService';
import { useAuthStore } from '../../store/authStore';
import { formatDateTime } from '../../utils/format';
import type { AdminActivityLog } from '../../types';

export const AdminSecurityPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const navigate = useNavigate();
  const { user, profile, session, signOut } = useAuthStore();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updating, setUpdating] = useState(false);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);

  useEffect(() => {
    analyticsService
      .getActivityLogs(50)
      .then(setLogs)
      .catch(() => {});
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setUpdating(true);
    try {
      await authService.updatePassword(newPassword);
      toast.success('Admin password updated successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login');
  };

  return (
    <AdminLayout
      title={t('security.title')}
      subtitle={t('security.subtitle')}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Session Details */}
          <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-[#234B36]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold">Current Admin Session</h2>
            </div>
            <div className="space-y-2 text-sm">
              <p>
                <strong>Name:</strong> {profile?.full_name || 'Primary Store Admin'}
              </p>
              <p>
                <strong>Email:</strong> {user?.email}
              </p>
              <p>
                <strong>Verified Role:</strong>{' '}
                <span className="rounded-full bg-[#DCE8D9] px-2.5 py-0.5 text-xs font-bold text-[#234B36]">
                  {profile?.role?.toUpperCase()}
                </span>
              </p>
              <p className="text-xs text-[#26352B]/65">
                Last Sign-In: {user?.last_sign_in_at ? formatDateTime(user.last_sign_in_at) : 'Active'}
              </p>
              <p className="text-xs text-[#26352B]/65">
                Session Expires:{' '}
                {session?.expires_at
                  ? formatDateTime(new Date(session.expires_at * 1000).toISOString())
                  : 'Managed by Supabase'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Sign Out of Admin Session
            </button>
          </section>

          {/* Change Password */}
          <form
            onSubmit={handlePasswordChange}
            className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2 text-[#234B36]">
              <KeyRound className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold">Change Admin Password</h2>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={updating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
            >
              {updating && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </div>

        {/* Admin Activity Logs */}
        <section className="min-w-0 rounded-2xl bg-white p-4 sm:p-6 border border-[#234B36]/10 shadow-xs">
          <h2 className="font-display text-lg font-semibold text-[#234B36] mb-4">
            Admin Activity Audit Logs
          </h2>
          <div className="md:hidden space-y-2.5">
            {logs.length === 0 ? (
              <p className="text-xs text-center text-[#26352B]/60 py-4">No activity logged yet.</p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-gray-100 bg-[#F1E8D5]/25 p-3 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#234B36]">{log.action}</span>
                    <span className="text-[11px] text-[#26352B]/60">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  <p className="text-[#26352B]/75 break-words">
                    {log.entity_type} ({log.entity_id})
                  </p>
                </div>
              ))
            )}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F1E8D5]/60 uppercase text-[#26352B]/70">
                <tr>
                  <th className="px-3 py-2.5">Timestamp</th>
                  <th className="px-3 py-2.5">Admin</th>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Entity</th>
                  <th className="px-3 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-[#26352B]/60">
                      No activity logged yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-3 py-2.5">{log.admin_email || 'Admin'}</td>
                      <td className="px-3 py-2.5 font-semibold text-[#234B36]">{log.action}</td>
                      <td className="px-3 py-2.5">
                        {log.entity_type} ({log.entity_id})
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#26352B]/70 max-w-xs truncate">
                        {JSON.stringify(log.details)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
