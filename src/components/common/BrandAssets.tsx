import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export const AgriPulseLogo: React.FC<{ collapsed?: boolean }> = ({
  collapsed = false,
}) => {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#174D35] to-[#103D29] shadow-sm ring-1 ring-[#FFE2AD]/30"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 28 28"
          className="h-6 w-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Sprout stem & leaves */}
          <path
            d="M14 22V10"
            stroke="#FFE2AD"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M14 14C14 10.2 10.6 7 6.5 7C6.5 11.2 9.8 14 14 14Z"
            fill="#63B77A"
          />
          <path
            d="M14 12C14 8.2 17.4 5 21.5 5C21.5 9.2 18.2 12 14 12Z"
            fill="#E9A23B"
          />
          {/* Pulse / Market trend line */}
          <path
            d="M4.5 22.5H9L11.5 19.5L14.5 23.5L17.5 18L20 21H23.5"
            stroke="#FFE2AD"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="text-base font-bold tracking-tight text-[#192C22]">
            AgriPulse <span className="text-[#247A4B]">AI</span>
          </div>
          <div className="text-[10px] font-semibold tracking-wider text-[#658000] uppercase">
            Market Intelligence
          </div>
        </div>
      )}
    </div>
  );
};

export const RollingFieldIllustration: React.FC = () => {
  const prefersReduced = useReducedMotion();

  return (
    <div className="overflow-hidden rounded-2xl border border-[#FFE2AD] bg-[#FFF8ED] p-3 shadow-xs">
      <svg
        viewBox="0 0 230 90"
        className="h-20 w-full rounded-xl"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="skyWarm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE2AD" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFF8ED" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <rect width="230" height="90" rx="12" fill="url(#skyWarm)" />

        {/* Subtle Rising Sun Glow */}
        <motion.circle
          cx="178"
          cy="26"
          r="17"
          fill="#E9A23B"
          fillOpacity="0.28"
          animate={prefersReduced ? undefined : { scale: [1, 1.12, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx="178" cy="26" r="9.5" fill="#E9A23B" fillOpacity="0.9" />

        {/* Slowly Drifting Clouds */}
        <motion.g
          animate={prefersReduced ? undefined : { x: [-4, 8, -4] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M36 24H64C67 24 69 21.5 68 19C67 16.5 64 16 62 17C60 13.5 54 13.5 52 17C49 16 45 18 45 21H36C34 21 34 24 36 24Z"
            fill="#FFFFFF"
            fillOpacity="0.72"
          />
          <path
            d="M104 18H126C128 18 129 16 128 14.5C127 13 125 13 123 13.5C121 11 117 11 115 13.5C113 13 110 14.5 110 16.5H104C102.5 16.5 102.5 18 104 18Z"
            fill="#FFFFFF"
            fillOpacity="0.58"
          />
        </motion.g>

        {/* Distant Hills */}
        <path
          d="M0 54 C48 34, 118 40, 230 52 L230 90 L0 90 Z"
          fill="#63B77A"
          fillOpacity="0.45"
        />
        {/* Mid Olive Ridge */}
        <path
          d="M0 62 C68 46, 152 50, 230 62 L230 90 L0 90 Z"
          fill="#247A4B"
          fillOpacity="0.75"
        />
        {/* Farm Trees */}
        <circle cx="42" cy="52" r="6" fill="#174D35" />
        <rect x="41" y="57" width="2" height="6" fill="#B87520" />
        <circle cx="53" cy="54" r="4.5" fill="#247A4B" />
        {/* Front Forest Field */}
        <path
          d="M0 70 C74 60, 154 64, 230 72 L230 90 L0 90 Z"
          fill="#174D35"
        />
        {/* Wheat Stalks Foreground */}
        <path d="M196 84V64M202 84V67M208 84V65" stroke="#FFE2AD" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="196" cy="63" r="1.8" fill="#E9A23B" />
        <circle cx="202" cy="66" r="1.8" fill="#E9A23B" />
        <circle cx="208" cy="64" r="1.8" fill="#E9A23B" />
      </svg>

      <div className="mt-2.5">
        <div className="inline-flex items-center rounded-full bg-[#FFE2AD]/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#B87520]">
          HACKIGNITE 1.0
        </div>
        <p className="mt-1.5 text-[11px] leading-snug font-medium text-[#192C22]">
          Predict the Market.
          <br />
          Reduce the Loss.
          <br />
          Maximize Farmer Revenue.
        </p>
      </div>
    </div>
  );
};
