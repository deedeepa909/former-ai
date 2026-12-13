import { useState } from 'react';
import { ArrowRight, MapPin, Truck } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '@/i18n/LanguageContext';

const rupees = (value: number) => '₹' + value.toLocaleString('en-IN');

export function ProjectFocus({ explore }: { explore: (index: number) => void }) {
  const { t } = useLanguage();
  const [cost, setCost] = useState(150);
  const reduced = useReducedMotion();
  const difference = (2100 - cost - 2000) * 10;

  return (
    <section id="focus" tabIndex={-1} className="ag-focus" aria-labelledby="focus-title">
      <div className="ag-story">
        <div className="ag-intro">
          <MapPin size={16} /> {t('focus.intro')}
        </div>
        <h2 id="focus-title">{t('focus.title')}</h2>
        <p>{t('focus.p1')}</p>
        <p>{t('focus.p2')}</p>
        <button className="ag-focus-link" onClick={() => explore(2)}>
          {t('focus.cta')} <ArrowRight size={17} />
        </button>
      </div>

      <motion.div
        className="ag-trade"
        initial={reduced ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.55 }}
      >
        <div className="ag-trade-top">
          <Truck size={20} /> {t('focus.tripTitle')}
        </div>
        <h3>{t('focus.tripHeading')}</h3>
        <p>{t('focus.tripSub')}</p>

        {[t('focus.localMandi'), t('focus.distantMandi')].map((name, i) => {
          const net = i ? (2100 - cost) * 10 : 20000;
          return (
            <div key={name} className="ag-trip">
              <div>
                <span>{name}</span>
                <strong>{rupees(net)}</strong>
              </div>
              <small>
                {i
                  ? `₹2,100/q − ${rupees(cost)}/q`
                  : '₹2,000/q · ₹0'}
              </small>
              <div className="ag-track">
                <div style={{ width: `${(net / 21000) * 100}%` }} />
              </div>
            </div>
          );
        })}

        <label>
          {t('focus.transportLabel')} <b>{rupees(cost)}/q</b>
          <input
            type="range"
            aria-label={t('focus.transportLabel')}
            min="0"
            max="300"
            step="10"
            value={cost}
            onChange={(e) => setCost(+e.target.value)}
          />
        </label>
        <output aria-live="polite">
          {difference === 0
            ? '₹0'
            : `${difference > 0 ? t('focus.distantMandi') : t('focus.localMandi')}: +${rupees(Math.abs(difference))}`}
        </output>
        <small>{t('focus.disclaimer')}</small>
      </motion.div>
    </section>
  );
}

export function ProjectMethod() {
  const { t } = useLanguage();
  return (
    <section className="ag-method" aria-labelledby="method-title">
      <div className="ag-method-head">
        <h2 id="method-title">{t('method.title')}</h2>
        <p>{t('method.sub')}</p>
      </div>
      <ol>
        <li>
          <b>01</b>
          <h3>{t('method.s1.title')}</h3>
          <p>{t('method.s1.text')}</p>
        </li>
        <li>
          <b>02</b>
          <h3>{t('method.s2.title')}</h3>
          <p>{t('method.s2.text')}</p>
        </li>
        <li>
          <b>03</b>
          <h3>{t('method.s3.title')}</h3>
          <p>{t('method.s3.text')}</p>
        </li>
      </ol>
      <div className="ag-method-end">
        <p>{t('method.end')}</p>
        <a className="ag-open" href="#overview">
          {t('nav.openDashboard')} <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}
