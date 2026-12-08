import React, { useState } from 'react';
import type { IAuthEntryStrategy, INavLink } from '../domain/showcase.types';
import { INSTITUTION_META } from '../config/uy1.showcase.data';

interface INavbarProps {
  links: INavLink[];
  authStrategy: IAuthEntryStrategy;
}

export const Navbar: React.FC<INavbarProps> = ({ links, authStrategy }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              UY1
            </div>
            <div className="leading-tight">
              <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-700">
                {INSTITUTION_META.university}
              </span>
              <span className="block text-sm sm:text-base font-bold text-slate-900">
                {INSTITUTION_META.faculty}
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8" aria-label="Navigation principale">
            {links.map((link) => (
              <a
                key={link.id}
                href={link.href}
                className="text-sm font-medium text-slate-600 hover:text-emerald-800 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center">
            <button
              type="button"
              onClick={() => authStrategy.onRequestLogin()}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 transition-all shadow-sm cursor-pointer"
            >
              Se connecter à son compte
            </button>
          </div>

          <div className="flex md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Ouvrir le menu"
              className="p-2.5 rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-5 space-y-3 shadow-lg">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-base font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                authStrategy.onRequestLogin();
              }}
              className="w-full py-3 px-4 rounded-xl bg-emerald-800 text-white text-base font-semibold text-center hover:bg-emerald-900 shadow-sm"
            >
              Se connecter à son compte
            </button>
          </div>
        </div>
      )}
    </header>
  );
};