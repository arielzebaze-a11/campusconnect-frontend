import React from 'react';
import { INSTITUTION_META } from '../config/uy1.showcase.data';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
        <div>
          <p className="font-semibold text-white">
            {INSTITUTION_META.university} — {INSTITUTION_META.faculty}
          </p>
          <p className="text-xs mt-1">{INSTITUTION_META.address}</p>
        </div>
        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} {INSTITUTION_META.platformName}. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
};