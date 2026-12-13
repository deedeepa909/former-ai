export type AppLanguage = 'en' | 'kn' | 'hi';

export const APP_LANGUAGES: { code: AppLanguage; label: string; nativeLabel: string; speechLocale: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechLocale: 'en-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechLocale: 'kn-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLocale: 'hi-IN' },
];

export const SPEECH_LOCALE_MAP: Record<AppLanguage, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
};
