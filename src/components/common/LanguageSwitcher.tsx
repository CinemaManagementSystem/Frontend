import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

interface LanguageSwitcherProps {
  className?: string;
  showDemoText?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  className = '',
  showDemoText = false,
}) => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language || 'en';

  const handleLanguageChange = (lng: 'en' | 'km') => {
    i18n.changeLanguage(lng);
    localStorage.setItem('i18nextLng', lng);
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
        <Globe className="w-4 h-4 text-muted-foreground ml-1.5 mr-1" />
        
        {/* English Button */}
        <button
          type="button"
          onClick={() => handleLanguageChange('en')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            currentLang.startsWith('en')
              ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/30'
              : 'text-muted-foreground hover:text-white hover:bg-white/5'
          }`}
          aria-label="Switch to English"
        >
          <span>🇬🇧</span>
          <span>English</span>
        </button>

        {/* Khmer Button */}
        <button
          type="button"
          onClick={() => handleLanguageChange('km')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            currentLang.startsWith('km')
              ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/30'
              : 'text-muted-foreground hover:text-white hover:bg-white/5'
          }`}
          aria-label="ប្តូរទៅភាសាខ្មែរ"
        >
          <span>🇰🇭</span>
          <span>ភាសាខ្មែរ</span>
        </button>
      </div>

      {showDemoText && (
        <div className="text-xs text-muted-foreground p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
          <p className="font-bold text-foreground">{t('welcome')}</p>
          <p>{t('login')} · {t('register')} · {t('book_now')}</p>
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
