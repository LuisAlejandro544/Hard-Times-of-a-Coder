/**
 * Logotipos vectoriales SVG retro para los 6 estudios competidores ficticios de Silicio 93.
 * Cada emblema tiene una silueta geométrica propia inspirada en la estética informática de los 90.
 */

import React from 'react';
import type { CompetitorStudioId } from '../types/game';

interface CompetitorLogoProps {
  studioId: CompetitorStudioId;
  size?: number;
}

export const CompetitorLogo: React.FC<CompetitorLogoProps> = ({ studioId, size = 40 }) => {
  switch (studioId) {
    case 'identico_soft':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0 border border-red-500/60 bg-[#1a0c0e]"
        >
          <rect x="4" y="4" width="24" height="24" fill="#2a1014" />
          <path d="M8 22 L12 8 L16 14 L20 8 L24 22 Z" fill="#dc2626" />
          <rect x="11" y="16" width="3" height="3" fill="#fbbf24" />
          <rect x="18" y="16" width="3" height="3" fill="#fbbf24" />
          <rect x="10" y="24" width="12" height="2" fill="#fbbf24" />
        </svg>
      );
    case 'brujula_studio':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0 border border-blue-500/60 bg-[#0d1528]"
        >
          <circle cx="16" cy="16" r="11" fill="#172554" stroke="#60a5fa" strokeWidth="2" />
          <polygon points="16,6 20,16 16,14 12,16" fill="#fde047" />
          <polygon points="16,26 20,16 16,18 12,16" fill="#93c5fd" />
          <circle cx="16" cy="16" r="2" fill="#ffffff" />
        </svg>
      );
    case 'ventisca_digital':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0 border border-sky-400/60 bg-[#081a28]"
        >
          <rect x="15" y="4" width="2" height="24" fill="#38bdf8" />
          <rect x="4" y="15" width="24" height="2" fill="#38bdf8" />
          <polygon points="8,8 14,12 12,14" fill="#e0f2fe" />
          <polygon points="24,8 18,12 20,14" fill="#e0f2fe" />
          <polygon points="8,24 14,20 12,18" fill="#e0f2fe" />
          <polygon points="24,24 18,20 20,18" fill="#e0f2fe" />
          <rect x="13" y="13" width="6" height="6" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.5" />
        </svg>
      );
    case 'rana_cibernetica':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0 border border-emerald-500/60 bg-[#091c12]"
        >
          <rect x="7" y="12" width="18" height="12" rx="3" fill="#16a34a" />
          <rect x="9" y="8" width="5" height="5" fill="#4ade80" />
          <rect x="18" y="8" width="5" height="5" fill="#4ade80" />
          <rect x="11" y="9" width="2" height="2" fill="#052e16" />
          <rect x="20" y="9" width="2" height="2" fill="#052e16" />
          <rect x="11" y="18" width="10" height="2" fill="#bbf7d0" />
        </svg>
      );
    case 'mente_maestra':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0 border border-amber-500/60 bg-[#1e1508]"
        >
          <rect x="9" y="9" width="14" height="14" fill="#d97706" stroke="#fef3c7" strokeWidth="1.5" />
          <rect x="12" y="12" width="8" height="8" fill="#451a03" />
          <rect x="14" y="14" width="4" height="4" fill="#fbbf24" />
          <path d="M12 5 V9 M16 5 V9 M20 5 V9 M12 23 V27 M16 23 V27 M20 23 V27 M5 12 H9 M5 16 H9 M5 20 H9 M23 12 H27 M23 16 H27 M23 20 H27" stroke="#fbbf24" strokeWidth="2" />
        </svg>
      );
    case 'simulacro_labs':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0 border border-teal-500/60 bg-[#091c1c]"
        >
          <polygon points="16,5 27,11 16,17 5,11" fill="#14b8a6" />
          <polygon points="5,15 16,21 27,15 27,19 16,25 5,19" fill="#0f766e" />
          <polygon points="16,9 21,11.5 16,14 11,11.5" fill="#ccfbf1" />
        </svg>
      );
  }
};
