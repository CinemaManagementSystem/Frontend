import React, { useRef, useState } from 'react';
import { Palette, Shield, Bell, Camera, Globe, Trash2, CheckCircle2, LoaderCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { PageContainer } from '@/components/layout/PageContainer';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { useToast } from '@/components/ui/Toast/Toast';

interface SettingRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}

function resizeImageToAvatar(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(e.target?.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = String(e.target?.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, title, description, children }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-5 first:pt-0 border-b border-border last:border-0">
      <div className="flex items-start gap-3 flex-1">
        <div className="w-10 h-10 rounded-xl bg-accent/10 border border-border flex items-center justify-center text-[#E50914] shrink-0">
          {icon}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-md">{description}</p>
        </div>
      </div>
      <div className="pl-13 sm:pl-0">{children}</div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const { user, updateProfile } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(user?.name ?? user?.username ?? '');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  React.useEffect(() => {
    if (user) {
      setDisplayName(user.name || user.username || '');
    }
  }, [user?.name, user?.username]);

  const handleAvatarFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || !user) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image (PNG, JPG, or WEBP)');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('File size exceeds 8 MB. Please select a smaller photo.');
      return;
    }

    try {
      setAvatarBusy(true);
      const dataUrl = await resizeImageToAvatar(file, 256);
      updateProfile(displayName.trim() || user.name || user.username, user.email, dataUrl);
      toast.success('Profile photo updated and saved');
    } catch {
      toast.error('Could not process the selected image file');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = () => {
    if (!user) return;
    updateProfile(displayName.trim() || user.name || user.username, user.email, null);
    toast.info('Profile picture reset to default avatar');
  };

  const handleApplyUrl = () => {
    if (!user) return;
    const trimmed = imageUrl.trim();
    if (!trimmed) {
      toast.error('Please enter an image URL');
      return;
    }
    updateProfile(displayName.trim() || user.name || user.username, user.email, trimmed);
    setShowUrlInput(false);
    setImageUrl('');
    toast.success('Profile photo updated with custom URL');
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      toast.error('Display name cannot be empty');
      return;
    }
    setIsSaving(true);
    try {
      updateProfile(trimmedName, user.email, user.avatar);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
      toast.success('Profile details saved successfully');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageContainer className="py-12 space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[#E50914]">
          <Palette className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-widest">{t('settings.preferences', 'Preferences')}</span>
        </div>
        <h1 className="text-3xl font-black text-foreground tracking-tight">{t('settings.profile', 'Settings')}</h1>
        <p className="text-sm text-muted-foreground">
          {t('admin.headerSubtitle', 'Customize your profile, language, and notification preferences.')}
        </p>
      </div>

      {/* Profile Section (If user is authenticated) */}
      {user && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-card border border-border rounded-2xl shadow-sm p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h2 className="text-sm font-bold text-foreground uppercase tracking-wide">
                {t('settings.profile', 'User Profile')}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage your avatar photo and account display details.
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/25">
              {user.role}
            </span>
          </div>

          {/* Avatar Section */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative group shrink-0">
              <Avatar
                src={user.avatar}
                alt={user.username}
                className="w-24 h-24 rounded-full border-2 border-[#E50914] shadow-md object-cover"
              />
            </div>

            <div className="space-y-3 flex-1 text-center sm:text-left">
              <div>
                <p className="text-base font-bold text-foreground">{user.name ?? user.username}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-[#E50914] text-white hover:bg-[#ff1f2d] transition-all cursor-pointer shadow-sm disabled:opacity-60"
                >
                  {avatarBusy ? (
                    <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  {avatarBusy ? t('common.loading', 'Loading...') : t('settings.uploadNew', 'Upload New')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrlInput((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-muted/50 text-foreground hover:bg-muted transition-all cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  {showUrlInput ? 'Hide URL' : t('settings.pasteImageUrl', 'Image URL')}
                </button>
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-500/20 text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('settings.remove', 'Remove')}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarFile}
                />
              </div>

              {showUrlInput && (
                <div className="flex items-center gap-2 max-w-md pt-1">
                  <input
                    type="url"
                    placeholder="https://example.com/avatar.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 bg-muted/60 text-foreground text-xs rounded-lg border border-border px-3 py-2 outline-none focus:border-[#E50914]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="px-3 py-2 text-xs font-bold rounded-lg bg-[#E50914] text-white hover:bg-[#ff1f2d] transition-colors cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Display Name Input */}
          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t('settings.displayName', 'Display Name')}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-muted/60 text-foreground text-xs rounded-lg border border-border px-3 py-2.5 outline-none focus:border-[#E50914]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t('settings.emailAddress', 'Email Address')}
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full bg-muted/30 text-muted-foreground text-xs rounded-lg border border-border px-3 py-2.5 cursor-not-allowed opacity-80"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E50914] text-white font-bold text-xs hover:bg-[#ff1f2d] shadow-md shadow-[#E50914]/25 transition-all cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <LoaderCircle className="w-4 h-4 animate-spin" />
              ) : isSaved ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              ) : null}
              {isSaving ? t('common.loading', 'Saving...') : isSaved ? 'Saved!' : t('settings.saveChanges', 'Save Changes')}
            </button>
          </div>
        </motion.div>
      )}

      {/* Preferences & Language */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.05 }}
        className="bg-card border border-border rounded-2xl shadow-sm p-6 sm:p-8 space-y-2"
      >
        <h2 className="text-sm font-bold text-foreground uppercase tracking-wide mb-2">
          {t('settings.preferences', 'General Preferences')}
        </h2>

        {/* Language Row */}
        <SettingRow
          icon={<Globe className="w-5 h-5" />}
          title={t('settings.displayLanguage', 'Display Language')}
          description="Choose your preferred language for navigating the site (English or ភាសាខ្មែរ)."
        >
          <LanguageSwitcher />
        </SettingRow>

        <SettingRow
          icon={<Bell className="w-5 h-5" />}
          title="Notifications"
          description="Receive email alerts about new releases, exclusive premiere events, and member deals."
        >
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="w-4 h-4 rounded border-border accent-[#E50914]"
            />
            <span className="ml-2 text-xs text-muted-foreground">Enabled</span>
          </label>
        </SettingRow>

        <SettingRow
          icon={<Shield className="w-5 h-5" />}
          title="Account Security"
          description="Protected with multi-device authentication and Google OAuth sign-in."
        >
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active
          </span>
        </SettingRow>
      </motion.div>
    </PageContainer>
  );
};
