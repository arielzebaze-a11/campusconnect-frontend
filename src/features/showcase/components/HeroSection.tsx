import React from 'react';
import type { IAuthEntryStrategy } from '../domain/showcase.types';
import { INSTITUTION_META } from '../config/uy1.showcase.data';

interface IHeroProps {
  authStrategy: IAuthEntryStrategy;
}

export const HeroSection: React.FC<IHeroProps> = ({ authStrategy }) => {
  return (
    <section
      id="accueil"
      className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white py-16 sm:py-24 lg:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/50 border border-emerald-500/30 text-emerald-200 text-xs sm:text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Année Académique {INSTITUTION_META.academicYear} • Accès Sécurisé
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight mb-6">
            Le Portail Numérique de la{' '}
            <span className="text-emerald-400">Faculté des Sciences</span>
          </h1>

          <p className="text-base sm:text-lg lg:text-xl text-slate-300 leading-relaxed mb-8 sm:mb-10">
            Accédez à votre environnement académique unifié : consultation des résultats,
            gestion des unités d’enseignement et administration. Connectez-vous avec votre
            adresse <code className="text-emerald-300 font-mono text-sm">@facsciences-uy1.cm</code>,
            votre empreinte digitale ou par reconnaissance faciale.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <button
              type="button"
              onClick={() => authStrategy.onRequestLogin()}
              className="inline-flex items-center justify-center gap-3 px-7 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-base sm:text-lg transition-all shadow-lg shadow-emerald-950/50 cursor-pointer"
            >
              <span>Se connecter à son compte</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>

            <a
              href="#espaces"
              className="inline-flex items-center justify-center px-6 py-4 rounded-xl border border-slate-600 hover:border-slate-400 text-slate-200 font-semibold text-base transition-colors text-center"
            >
              Découvrir les espaces
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};