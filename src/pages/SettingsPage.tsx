import React, { useEffect, useState } from 'react';
import { KeyRound, Laptop, LogOut, Moon, Save, Sun, Trash2 } from 'lucide-react';
import { PROJECT_TYPES, type ProjectType } from '../../shared/schemas';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import type { AppRoute } from './LandingPage';

interface SettingsPageProps {
  onNavigate: (route: AppRoute) => void;
  focusProfile?: boolean;
}

export function SettingsPage({ onNavigate, focusProfile = false }: SettingsPageProps) {
  const {
    user,
    settings,
    updateUserProfile,
    updateUserSettings,
    requestPasswordReset,
    logout,
    deleteAccount,
  } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [defaultProjectType, setDefaultProjectType] = useState<ProjectType>(
    settings?.defaultProjectType || 'Website'
  );
  const [preferredLanguage, setPreferredLanguage] = useState(settings?.preferredLanguage || 'English');
  const [emailNotifications, setEmailNotifications] = useState(settings?.emailNotifications ?? true);
  const [defaultDashboardView, setDefaultDashboardView] = useState<'overview' | 'projects' | 'analysis'>(
    settings?.defaultDashboardView || 'overview'
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhotoURL(user.photoURL || '');
    }
  }, [user]);

  useEffect(() => {
    if (settings) {
      setDefaultProjectType(settings.defaultProjectType);
      setPreferredLanguage(settings.preferredLanguage);
      setEmailNotifications(settings.emailNotifications);
      setDefaultDashboardView(settings.defaultDashboardView);
    }
  }, [settings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (fullName.trim().length < 2) {
      showToast('error', 'Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile(fullName, photoURL);
      showToast('success', 'Profile updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeChange = async (next: ThemePreference) => {
    setTheme(next);
    if (user) {
      try {
        await updateUserSettings({
          theme: next,
          defaultProjectType,
          preferredLanguage,
          emailNotifications,
          defaultDashboardView,
        });
      } catch {
        // Keep local theme choice
      }
    }
    showToast('success', `Theme set to ${next}.`);
  };

  const handleSavePreferences = async (nextNotif?: boolean) => {
    if (!user) return;
    setSavingPrefs(true);
    try {
      await updateUserSettings({
        theme,
        defaultProjectType,
        preferredLanguage,
        emailNotifications: nextNotif ?? emailNotifications,
        defaultDashboardView,
      });
      showToast('success', 'Preferences saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    try {
      const msg = await requestPasswordReset(user.email);
      showToast('success', msg);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setSendingReset(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount();
      showToast('success', 'Account deleted.');
      onNavigate('/');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete account.');
    } finally {
      setDeletingAccount(false);
      setConfirmDeleteAccount(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3.5 py-2 text-sm text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
          {focusProfile ? 'Profile' : 'Settings'}
        </h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          {focusProfile
            ? 'Manage your account details and security.'
            : 'Manage your profile, appearance, and workspace preferences.'}
        </p>
      </div>

      {/* 1. My Profile */}
      <section className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">My Profile</h2>
        <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                Full Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className={`${inputClass} opacity-65`}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Photo URL
            </label>
            <input
              type="url"
              maxLength={500}
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-4 py-2 text-xs font-medium text-white hover:bg-[#A16346] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      {/* 2. Account Security */}
      <section className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
          Account Security
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={sendingReset}
            onClick={() => void handlePasswordReset()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E4DDD3] px-4 py-2 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] disabled:opacity-50 dark:border-[#382F29] dark:text-[#F5F0E8] dark:hover:bg-[#2C2520]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {sendingReset ? 'Sending...' : 'Send Password Reset Email'}
          </button>
          <button
            type="button"
            onClick={() => void logout().then(() => onNavigate('/signin'))}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E4DDD3] px-4 py-2 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8] dark:hover:bg-[#2C2520]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteAccount(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#B87555]/40 px-4 py-2 text-xs font-medium text-[#A65343] hover:bg-[#B87555]/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Account
          </button>
        </div>
      </section>

      {/* 3. Appearance */}
      <section className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">Appearance</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: 'light' as const, label: 'Light', icon: Sun },
            { id: 'dark' as const, label: 'Dark', icon: Moon },
            { id: 'system' as const, label: 'System', icon: Laptop },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => void handleThemeChange(opt.id)}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm transition-colors ${
                theme === opt.id
                  ? 'border-[#B87555] bg-[#E6D8C8]/50 font-medium text-[#55443B] dark:bg-[#2C2520] dark:text-[#F5F0E8]'
                  : 'border-[#E4DDD3] bg-[#F5F0E8]/40 text-[#78685F] hover:border-[#B87555]/50 dark:border-[#382F29] dark:bg-[#191512] dark:text-[#B9ABA0]'
              }`}
            >
              <opt.icon className="h-4 w-4 text-[#B87555]" />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Notifications */}
      <section className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
          Notifications
        </h2>
        <label className="mt-4 flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm text-[#3B2F29] dark:text-[#F5F0E8]">
            Email notifications for account activity
          </span>
          <input
            type="checkbox"
            checked={emailNotifications}
            onChange={(e) => {
              const next = e.target.checked;
              setEmailNotifications(next);
              void handleSavePreferences(next);
            }}
            className="h-4 w-4 rounded accent-[#B87555]"
          />
        </label>
      </section>

      {/* 5. Preferences */}
      <section className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
          Preferences
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Default Project Type
            </label>
            <select
              value={defaultProjectType}
              onChange={(e) => setDefaultProjectType(e.target.value as ProjectType)}
              className={inputClass}
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className={inputClass}
            >
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="German">German</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Default View
            </label>
            <select
              value={defaultDashboardView}
              onChange={(e) =>
                setDefaultDashboardView(e.target.value as 'overview' | 'projects' | 'analysis')
              }
              className={inputClass}
            >
              <option value="overview">Overview</option>
              <option value="analysis">New Analysis</option>
              <option value="projects">My Projects</option>
            </select>
          </div>
        </div>
        <button
          type="button"
          disabled={savingPrefs}
          onClick={() => void handleSavePreferences()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-4 py-2 text-xs font-medium text-white hover:bg-[#A16346] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {savingPrefs ? 'Saving...' : 'Save Preferences'}
        </button>
      </section>

      {/* 6. Data & Privacy */}
      <section className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
          Data &amp; Privacy
        </h2>
        <ul className="mt-3 space-y-1.5 text-xs text-[#78685F] dark:text-[#B9ABA0]">
          <li>· Your projects and settings are stored privately per user in MongoDB.</li>
          <li>· Sessions use HTTP-only cookies with bcrypt-hashed passwords.</li>
          <li>· Client requests are processed securely server-side via Gemini AI.</li>
        </ul>
      </section>

      <ConfirmDialog
        open={confirmDeleteAccount}
        title="Delete your account?"
        description="Your profile, settings, and all saved briefs will be permanently removed."
        confirmLabel="Delete Account"
        destructive
        busy={deletingAccount}
        onConfirm={() => void handleDeleteAccount()}
        onCancel={() => setConfirmDeleteAccount(false)}
      />
    </div>
  );
}
