import { useEffect, useState } from 'react';
import {
  User,
  Lock,
  Bell,
  Sun,
  Moon,
  Save,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Button } from '../components/ui/Button';
import { CURRENCIES, getInitials } from '../utils/format';

function Toggle({ checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
          checked ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  // Profile state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [notifications, setNotifications] = useState(
    user?.notifications || {
      budgetAlerts: true,
      weeklySummary: true,
      goalMilestones: true,
      largeTransactions: false,
    }
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setLocation(user.location || '');
    setBio(user.bio || '');
    setCurrency(user.currency || 'INR');
    if (user.notifications) setNotifications(user.notifications);
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name: name.trim(),
        phone: phone.trim(),
        location: location.trim(),
        bio: bio.trim(),
        currency,
        theme,
        notifications,
      });
      updateUser(data.user);
      toast.success('Profile and preferences saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSelect = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      const { data } = await api.put('/auth/profile', { theme: nextTheme });
      updateUser(data.user);
    } catch {
      // local state updated
    }
  };

  const handleToggleNotification = async (key, value) => {
    const next = { ...notifications, [key]: value };
    setNotifications(next);
    try {
      const { data } = await api.put('/auth/profile', { notifications: next });
      updateUser(data.user);
      toast.success('Notification preference updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Profile Card */}
      <Card>
        <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold text-white shadow-sm">
            {getInitials(user?.name)}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Protected Account
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <User className="h-4 w-4 text-brand-600" />
            Personal Information
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="Email Address" value={user?.email || ''} disabled hint="Email cannot be changed" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Phone Number" placeholder="+1 (555) 123-4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input label="Location" placeholder="City, Country" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>

          <Textarea label="Bio" rows={2} placeholder="A brief note about your financial goals..." value={bio} onChange={(e) => setBio(e.target.value)} />

          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
            <Select
              label="Display Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
            />
            <div className="flex items-end">
              <p className="inline-flex items-center gap-1.5 pb-2.5 text-xs text-slate-500 dark:text-slate-400">
                <Globe className="h-3.5 w-3.5" /> Used across dashboards, budgets &amp; PDF exports.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={savingProfile}>
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* Appearance & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Appearance"
            subtitle="Choose how FinTrack looks on your device"
          />
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'light', label: 'Light Mode', desc: 'Crisp white & soft slate', icon: Sun },
              { id: 'dark', label: 'Dark Mode', desc: 'Calm deep navy surface', icon: Moon },
            ].map(({ id, label, desc, icon: Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleThemeSelect(id)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-brand-600 bg-brand-50/60 ring-2 ring-brand-500/20 dark:border-brand-500 dark:bg-brand-500/10'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      active
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                    {label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Notification Preferences"
            subtitle="Control alerts and summary reminders"
            action={<Bell className="h-4 w-4 text-brand-600" />}
          />
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <Toggle
              checked={Boolean(notifications.budgetAlerts)}
              onChange={(v) => handleToggleNotification('budgetAlerts', v)}
              label="Budget Threshold Alerts"
              description="Notify me when spending approaches or exceeds a monthly budget limit."
            />
            <Toggle
              checked={Boolean(notifications.weeklySummary)}
              onChange={(v) => handleToggleNotification('weeklySummary', v)}
              label="Weekly Cashflow Summary"
              description="Receive a digest of weekly income, spending, and savings rate."
            />
            <Toggle
              checked={Boolean(notifications.goalMilestones)}
              onChange={(v) => handleToggleNotification('goalMilestones', v)}
              label="Savings Goal Milestones"
              description="Celebrate hitting 50%, 75%, and 100% of your savings goals."
            />
            <Toggle
              checked={Boolean(notifications.largeTransactions)}
              onChange={(v) => handleToggleNotification('largeTransactions', v)}
              label="Large Transaction Alerts"
              description="Flag unusually large expenses as soon as they are logged."
            />
          </div>
        </Card>
      </div>

      {/* Password Change */}
      <Card>
        <CardHeader
          title="Security & Password"
          subtitle="Keep your account secure with a strong password"
          action={<Lock className="h-4 w-4 text-brand-600" />}
        />
        <form onSubmit={handleChangePassword} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Input
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New Password"
            type="password"
            placeholder="Min 8 chars, letters & numbers"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          <div className="md:col-span-3 flex justify-end pt-1">
            <Button type="submit" variant="secondary" loading={savingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
