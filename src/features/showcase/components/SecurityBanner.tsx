import React from 'react';
import type { ISecurityFeature } from '../domain/showcase.types';

interface ISecurityBannerProps {
  features: ISecurityFeature[];
}

export const SecurityBanner: React.FC<ISecurityBannerProps> = ({ features }) => {
  return (
    <section id="securite" className="py-16 sm:py-24 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Sécurité & Biométrie
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-4">
            Trois modes de connexion intégrés
          </h2>
          <p className="text-base text-slate-600">
            Conçu pour une utilisation rapide sur smartphone comme sur ordinateur, sans compromettre la sécurité des données académiques.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {features.map((item) => (
            <div key={item.id} className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="inline-block px-2.5 py-1 rounded-md bg-slate-200/70 text-slate-700 font-mono text-xs font-semibold mb-4">
                {item.protocol}
              </span>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};