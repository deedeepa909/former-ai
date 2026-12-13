import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Database,
  Globe,
  MapPin,
  MessageSquare,
  Mic,
  Sparkles,
  Store,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { useAssistantContext } from '@/context/AssistantContext';
import { useLanguage } from '@/i18n/LanguageContext';

export const AiAssistantShowcase: React.FC = () => {
  const { t } = useLanguage();
  const { setIsOpen, setIsMinimized, setAutoStartVoice } = useAssistantContext();
  const reduced = useReducedMotion();

  const openChat = (withVoice = false) => {
    setIsMinimized(false);
    setIsOpen(true);
    if (withVoice) {
      setAutoStartVoice(true);
    }
  };

  const capabilities = [
    { icon: Mic, title: t('aiShowcase.feat.voice.title'), desc: t('aiShowcase.feat.voice.desc') },
    { icon: Globe, title: t('aiShowcase.feat.multi.title'), desc: t('aiShowcase.feat.multi.desc') },
    { icon: Store, title: t('aiShowcase.feat.mandi.title'), desc: t('aiShowcase.feat.mandi.desc') },
    { icon: TrendingUp, title: t('aiShowcase.feat.forecast.title'), desc: t('aiShowcase.feat.forecast.desc') },
    { icon: MapPin, title: t('aiShowcase.feat.recommend.title'), desc: t('aiShowcase.feat.recommend.desc') },
    { icon: Database, title: t('aiShowcase.feat.insights.title'), desc: t('aiShowcase.feat.insights.desc') },
  ];

  return (
    <section
      id="explore"
      tabIndex={-1}
      className="ag-explore"
      aria-labelledby="ai-showcase-title"
    >
      <div className="ag-story">
        <div className="ag-intro">
          <Sparkles size={18} /> {t('aiShowcase.badge')}
        </div>
        <h2 id="ai-showcase-title">{t('aiShowcase.title')}</h2>
        <p>{t('aiShowcase.subtitle')}</p>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {capabilities.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-[#192C22]/10 bg-white/80 p-3.5 shadow-2xs"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[#174D35]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#247A4B]">
                  <Icon size={15} />
                </span>
                <span>{title}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#65756B]">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => openChat(false)}
            className="ag-cta cursor-pointer"
          >
            <MessageSquare size={18} />
            {t('aiShowcase.talkBtn')}
          </button>

          <button
            type="button"
            onClick={() => openChat(true)}
            aria-label={t('aiShowcase.micBtn')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#174D35]/25 bg-[#EEF7F1] px-5 py-3 text-sm font-semibold text-[#174D35] transition-colors hover:bg-[#C6E6D0]/60"
          >
            <Mic size={17} className="text-[#247A4B]" />
            {t('aiShowcase.micBtn')}
          </button>
        </div>
      </div>

      <motion.div
        className="ag-demo"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <div className="rounded-[24px] border border-[#192C22]/10 bg-white/95 p-5 shadow-[0_18px_45px_rgba(23,77,53,0.1)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#192C22]/8 pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#174D35] text-[#FFE2AD]">
                <Sparkles size={18} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#192C22]">
                  {t('aiShowcase.previewTitle')}
                </h3>
                <p className="text-[11px] text-[#65756B]">{t('aiShowcase.previewSub')}</p>
              </div>
            </div>
            <span className="rounded-full bg-[#EEF7F1] px-2.5 py-1 text-[11px] font-semibold text-[#174D35]">
              EN · ಕನ್ನಡ · हिन्दी
            </span>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-[#174D35] px-3.5 py-2.5 text-white shadow-xs">
              {t('aiShowcase.previewQ1')}
            </div>

            <div className="mr-auto max-w-[92%] rounded-2xl rounded-tl-sm border border-[#192C22]/8 bg-[#FFF8ED] px-3.5 py-3 text-[#192C22]">
              <p className="leading-relaxed">{t('aiShowcase.previewA1')}</p>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#174D35] shadow-2xs">
                <Volume2 size={12} className="text-[#247A4B]" />
                {t('chat.readAloud')}
              </div>
            </div>

            <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-[#247A4B] px-3.5 py-2.5 text-white shadow-xs">
              {t('aiShowcase.previewQ2')}
            </div>

            <div className="mr-auto max-w-[92%] rounded-2xl rounded-tl-sm border border-[#192C22]/8 bg-[#F5F8F5] px-3.5 py-2.5 text-[#192C22]">
              {t('aiShowcase.previewA2')}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#192C22]/8 pt-3.5">
            <span className="text-[11px] text-[#65756B]">
              {t('chat.footerHint')}
            </span>
            <button
              type="button"
              onClick={() => openChat(false)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#174D35] px-3.5 py-1.5 text-xs font-semibold text-[#FFE2AD] hover:bg-[#103D29]"
            >
              <MessageSquare size={13} />
              {t('aiShowcase.talkBtn')}
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
};
