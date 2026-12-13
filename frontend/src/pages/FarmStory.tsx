import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Pause, Play, Sprout } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import field from '@/assets/field-sunrise.webp';
import tomato from '@/assets/tomato-hero.jpg';
import onion from '@/assets/onion-hero.jpg';
import { useLanguage } from '@/i18n/LanguageContext';

export function FarmStory({ explore, showGuide, reading, showFocus }: {
  showFocus: () => void;
  explore: (index: number) => void;
  showGuide: () => void;
  reading: boolean;
}) {
  const { t } = useLanguage();
  const scenes = [
    { image: field, title: t('landing.scene1.title'), accent: t('landing.scene1.accent'), name: 'First light',
      text: t('landing.scene1.text'), action: t('landing.scene1.action'), tab: 'focus' as const },
    { image: tomato, title: t('landing.scene2.title'), accent: t('landing.scene2.accent'), name: 'On the vine',
      text: t('landing.scene2.text'), action: t('landing.scene2.action'), tab: 1 },
    { image: onion, title: t('landing.scene3.title'), accent: t('landing.scene3.accent'), name: 'After harvest',
      text: t('landing.scene3.text'), action: t('landing.scene3.action'), tab: 2 },
  ];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const scene = scenes[index];
  const step = (delta: number) => setIndex(i => (i + delta + scenes.length) % scenes.length);
  const stopped = paused || reading || offscreen || focused || !!reduced;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer.observe(el);
    const hide = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  return (
    <main className="farm-film" ref={root} aria-label="AgriPulse introduction"
      data-stopped={stopped} data-scene={index}>
      <div className="farm-stage" aria-hidden="true">
        {scenes.map((item,i) => <div className="farm-shot" data-active={i===index} key={item.name}>
          <img src={item.image} loading={i===0?'eager':'lazy'} decoding="async" alt=""/>
        </div>)}
        <div className="farm-mist"/>
        <div className="farm-sun"/>
        <div className="farm-dust">
          {Array.from({length:28},(_,i)=><i key={i} style={{
            left:(35+(i*29)%64)+'%', top:(18+(i*17)%80)+'%',
            animationDelay:-(i*1.83)+'s', animationDuration:6+(i%8)+'s',
            width:2+i%4, filter:i%4===0?'blur(2px)':undefined,
          }}/>)}
        </div>
      </div>
      <div className="farm-copy">
        <div className="farm-eyebrow"><Sprout size={19}/> {t('landing.eyebrow')}</div>
        <h1 key={index}><span><b>{scene.title}</b></span><span><em>{scene.accent}</em></span></h1>
        <p key={scene.name}>{scene.text}</p>
        <div className="ag-actions" onMouseEnter={()=>setFocused(true)} onMouseLeave={()=>setFocused(false)}
          onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}>
          <button type="button" className="ag-cta" onClick={()=>scene.tab === "focus" ? showFocus() : explore(scene.tab)}>{scene.action}<ArrowRight size={19}/></button>
          <button type="button" onClick={showGuide}><Play size={15} fill="currentColor"/> {t('landing.howItWorks')}</button>
        </div>
        <div className="ag-region"><MapPin size={16}/> {t('landing.region')} <span/> <strong>AGMARKNET</strong> {t('landing.agmarknetReports')}</div>
      </div>
      <div className="farm-controls" role="group" aria-label="Scene controls">
        {!reduced && <button aria-label={paused?'Play scenes':'Pause scenes'} onClick={()=>setPaused(!paused)}>
          {paused?<Play size={15} fill="currentColor"/>:<Pause size={15} fill="currentColor"/>}
        </button>}
        <div className="farm-chapter">
          <span>0{index+1} &nbsp; / &nbsp; 03</span> {scene.name}
          <div className="farm-track"><i key={index} onAnimationEnd={e=>{
            if(e.animationName==='farm-progress' && !reduced) step(1);
          }}/></div>
        </div>
        <button onClick={()=>step(-1)} aria-label="Previous scene"><ArrowLeft size={18}/></button>
        <button onClick={()=>step(1)} aria-label="Next scene"><ArrowRight size={18}/></button>
      </div>
    </main>
  );
}
