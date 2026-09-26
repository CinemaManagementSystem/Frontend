import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { useSettingsStore, type AppLanguage } from '@/store/settingsStore';
import { cn } from '@/lib/utils';

interface LanguageSwitcherProps {
  className?: string;
  size?: 'sm' | 'md';
  variant?: 'pill' | 'compact' | 'cards';
  showLabel?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  className = '',
  size = 'sm',
  variant = 'pill',
  showLabel = false,
}) => {
  const { i18n } = useTranslation();
  const { language, setLanguage } = useSettingsStore();

  const currentLng = (i18n.resolvedLanguage || i18n.language || language || 'en').startsWith('km')
    ? 'km'
    : 'en';

  const handleLanguageChange = (lng: AppLanguage) => {
    setLanguage(lng);
    i18n.changeLanguage(lng);
    localStorage.setItem('i18nextLng', lng);
  };

  if (variant === 'compact') {
    return (
      <div className={cn('inline-flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border backdrop-blur-sm', className)}>
        <button
          type="button"
          onClick={() => handleLanguageChange('en')}
          className={cn(
            'flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all',
            currentLng === 'en'
              ? 'bg-[#E50914] text-white shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/80',
          )}
          title="Switch to English"
          aria-label="Switch to English"
        >
          <span>🇬🇧</span>
          <span>EN</span>
        </button>
        <button
          type="button"
          onClick={() => handleLanguageChange('km')}
          className={cn(
            'flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all',
            currentLng === 'km'
              ? 'bg-[#E50914] text-white shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/80',
          )}
          title="ប្តូរទៅភាសាខ្មែរ"
          aria-label="ប្តូរទៅភាសាខ្មែរ"
        >
          <span>🇰🇭</span>
          <span>KH</span>
        </button>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      {showLabel && (
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Globe className="w-3.5 h-3.5" />
          <span>Language:</span>
        </span>
      )}
      <div className={cn(
        'inline-flex items-center gap-1 rounded-xl bg-card/80 border border-border p-1 shadow-sm backdrop-blur-md',
        size === 'sm' ? 'h-9' : 'h-10'
      )}>
        <Globe className={cn('text-muted-foreground ml-1.5 mr-0.5 shrink-0', size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4')} />
        
        {/* English Button */}
        <button
          type="button"
          onClick={() => handleLanguageChange('en')}
          className={cn(
            'flex items-center gap-1.5 rounded-lg font-bold transition-all cursor-pointer',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs',
            currentLng === 'en'
              ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/30'
              : 'text-muted-foreground hover:text-foreground hover:bg-accent/10'
          )}
          aria-label="Switch to English"
        >
          <span className="text-sm leading-none">🇬🇧</span>
          <span>English</span>
        </button>

        {/* Khmer Button */}
        <button
          type="button"
          onClick={() => handleLanguageChange('km')}
          className={cn(
            'flex items-center gap-1.5 rounded-lg font-bold transition-all cursor-pointer',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs',
            currentLng === 'km'
              ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/30'
              : 'text-muted-foreground hover:text-foreground hover:bg-accent/10'
          )}
          aria-label="ប្តូរទៅភាសាខ្មែរ"
        >
          <span className="text-sm leading-none">🇰🇭</span>
          <span>ភាសាខ្មែរ</span>
        </button>
      </div>
    </div>
  );
};

export default LanguageSwitcher;
