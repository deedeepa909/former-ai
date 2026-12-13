import { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  Menu,
  MessageSquare,
  Scale,
  Store,
  X,
} from 'lucide-react';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { AiAssistantShowcase } from '@/components/hero/AiAssistantShowcase';
import { SmarterDecisionsSection } from '@/components/hero/SmarterDecisionsSection';
import { useAssistantContext } from '@/context/AssistantContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FarmStory } from './FarmStory';
import { ProjectFocus, ProjectMethod } from './ProjectFocus';
import './landing.css';

export function LandingPage() {
  const { t } = useLanguage();
  const { setIsOpen, setIsMinimized } = useAssistantContext();
  const [reading, setReading] = useState(false);
  const [menu, setMenu] = useState(false);
  const guide = useRef<HTMLDialogElement>(null);

  const visit = (id: string) => {
    setMenu(false);
    guide.current?.close();
    const section = document.getElementById(id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  };

  const openAssistant = () => {
    setMenu(false);
    guide.current?.close();
    setIsMinimized(false);
    setIsOpen(true);
  };

  const quickTools = [
    { icon: Store, title: t('landing.tool.mandi.title'), text: t('landing.tool.mandi.text'), href: '#overview' },
    { icon: ChartNoAxesCombined, title: t('landing.tool.forecast.title'), text: t('landing.tool.forecast.text'), href: '#price-forecasting' },
    { icon: Scale, title: t('landing.tool.supply.title'), text: t('landing.tool.supply.text'), href: '#supply-demand' },
    { icon: MessageSquare, title: t('landing.tool.assistant.title'), text: t('landing.tool.assistant.text'), href: '#explore', scrollTo: 'explore' },
  ];

  const guideSteps = [
    { title: t('landing.tool.mandi.title'), text: t('aiShowcase.feat.mandi.desc'), href: '#overview' },
    { title: t('landing.tool.forecast.title'), text: t('aiShowcase.feat.forecast.desc'), href: '#price-forecasting' },
    { title: t('landing.tool.supply.title'), text: t('aiShowcase.feat.insights.desc'), href: '#supply-demand' },
    { title: t('landing.tool.assistant.title'), text: t('aiShowcase.feat.voice.desc'), href: '#explore', isAssistant: true },
  ];

  const links = (
    <>
      <a href="#home" aria-current="page" onClick={() => setMenu(false)}>
        {t('nav.home')}
      </a>
      <a
        href="#focus"
        onClick={(e) => {
          e.preventDefault();
          visit('focus');
        }}
      >
        {t('nav.focus')}
      </a>
      <a
        href="#explore"
        onClick={(e) => {
          e.preventDefault();
          visit('explore');
        }}
      >
        {t('nav.assistant')}
      </a>
    </>
  );

  return (
    <div
      className="ag-home"
      id="home"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false);
      }}
    >
      <div className="ag-shell">
        <header className="ag-nav">
          <a className="ag-brand" href="#home" aria-label="AgriPulse AI home">
            <AnimatedLogo size={43} />
            <span>
              AgriPulse <b>AI</b>
            </span>
          </a>
          <nav aria-label="Main" className="ag-links">
            {links}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSelector compact />
            <a className="ag-open" href="#overview">
              {t('nav.openDashboard')} <ArrowUpRight size={18} />
            </a>
          </div>
          <button
            aria-label="Toggle navigation"
            className="ag-menu"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          {menu && (
            <nav className="ag-pop" aria-label="Mobile">
              {links}
            </nav>
          )}
        </header>

        <FarmStory
          showFocus={() => visit('focus')}
          explore={() => visit('explore')}
          reading={reading || menu}
          showGuide={() => {
            setReading(true);
            guide.current?.showModal();
          }}
        />

        <nav className="ag-tools" aria-label="Explore market tools">
          {quickTools.map(({ icon: Icon, title, text, href, scrollTo }) => (
            <a
              href={href}
              onClick={
                scrollTo
                  ? (e) => {
                      e.preventDefault();
                      visit(scrollTo);
                    }
                  : undefined
              }
              key={title}
            >
              <i>
                <Icon size={24} strokeWidth={1.7} />
              </i>
              <span>
                {title}
                <small>{text}</small>
              </span>
            </a>
          ))}
        </nav>
      </div>

      <ProjectFocus explore={() => { window.location.hash = 'supply-demand'; }} />
      <SmarterDecisionsSection />
      <AiAssistantShowcase />
      <ProjectMethod />

      <footer className="ag-end">
        <span>AgriPulse AI · HACKIGNITE 1.0</span>
        <button
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
            })
          }
        >
          {t('nav.backToTop')}
        </button>
      </footer>

      <dialog
        onClose={() => setReading(false)}
        className="ag-guide"
        ref={guide}
        aria-labelledby="guide-title"
        onClick={(e) => {
          if (e.target === guide.current) guide.current?.close();
        }}
      >
        <div>
          <button aria-label="Close guide" onClick={() => guide.current?.close()}>
            <X />
          </button>
          <h2 id="guide-title">{t('landing.howItWorks')}</h2>
          {guideSteps.map(({ title, text, href, isAssistant }, i) => (
            <section key={title}>
              <a
                href={href}
                onClick={(e) => {
                  if (isAssistant) {
                    e.preventDefault();
                    openAssistant();
                  } else {
                    guide.current?.close();
                  }
                }}
              >
                {i + 1}. {title} <ArrowUpRight size={16} />
              </a>
              <p>{text}</p>
            </section>
          ))}
          <button type="button" className="ag-cta" onClick={openAssistant}>
            {t('aiShowcase.talkBtn')} <ArrowRight size={18} />
          </button>
        </div>
      </dialog>
    </div>
  );
}
