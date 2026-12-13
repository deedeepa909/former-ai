import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { APP_LANGUAGES, AppLanguage } from '@/i18n/types';

interface LanguageSelectorProps {
  className?: string;
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  compact = false,
}) => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <label htmlFor="global-language-selector" className="sr-only">
        {t('nav.language')}
      </label>
      <div className="relative inline-flex items-center">
        <Globe
          className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#174D35]"
          aria-hidden="true"
        />
        <select
          id="global-language-selector"
          aria-label={t('nav.language')}
          value={language}
          onChange={(e) => setLanguage(e.target.value as AppLanguage)}
          className={`cursor-pointer rounded-full border border-[#192C22]/15 bg-white/90 pl-8 pr-3 text-xs font-semibold text-[#174D35] shadow-2xs transition-colors hover:bg-[#FFF8ED] focus:border-[#174D35] focus:outline-none ${
            compact ? 'h-8 py-1' : 'h-9 py-1.5'
          }`}
        >
          {APP_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeLabel}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
