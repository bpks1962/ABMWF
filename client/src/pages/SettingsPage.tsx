import React, { useState } from 'react';
import { authService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Lock, User, Loader2, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { admin } = useAuth();
  const { success, error } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword.length < 8) {
      error('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      error('New password and confirmation do not match.');
      return;
    }

    try {
      setIsSubmitting(true);
      await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      success('Administrator password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-white p-6 rounded-xl border border-[#E3E3E3] shadow-2xs">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E3E3E3]">
          <div className="p-2 rounded-lg bg-[#FBE9E6] text-[#C92812]">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">Administrator Account</h3>
            <p className="text-xs text-[#777777]">Authenticated via Supabase Auth</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs font-semibold text-[#777777] uppercase block">Email</span>
            <span className="font-semibold text-[#171717]">{admin?.email || '—'}</span>
          </div>
          <div>
            <span className="text-xs font-semibold text-[#777777] uppercase block">Role</span>
            <span className="inline-flex items-center gap-1 mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F5EF] text-[#16845B]">
              <ShieldCheck className="w-3.5 h-3.5" />
              {admin?.role || 'admin'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-[#E3E3E3] shadow-2xs">
        <div className="flex items-center justify-between pb-4 border-b border-[#E3E3E3]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FBE9E6] text-[#C92812]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#171717]">Change Password</h3>
              <p className="text-xs text-[#777777]">Update your ABMWF administrator login credentials</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="text-xs font-semibold text-[#555555] hover:text-[#171717] inline-flex items-center gap-1"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Hide' : 'Show'}</span>
          </button>
        </div>

        <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#171717] uppercase mb-1.5">
              Current Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
              placeholder="Enter current password"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#171717] uppercase mb-1.5">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#171717] uppercase mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                placeholder="Re-enter new password"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={isSubmitting} className="btn-primary text-xs">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
