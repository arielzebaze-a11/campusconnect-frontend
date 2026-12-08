import React from 'react';
import type { IAuthEntryStrategy, IServiceCardData } from '../domain/showcase.types';

interface IServiceCardProps {
  data: IServiceCardData;
  authStrategy: IAuthEntryStrategy;
}

export const ServiceCard: React.FC<IServiceCardProps> = ({ data, authStrategy }) => {
  return (
    <article className="flex flex-col justify-between bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
      <div>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 mb-4">
          {data.badgeText}
        </span>
        <h3 className="text-xl font-bold text-slate-900 mb-2">{data.title}</h3>
        <p className="text-sm text-slate-600 mb-6">{data.subtitle}</p>

        <ul className="space-y-3 mb-8">
          {data.features.map((feat, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
              <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => authStrategy.onRequestLogin(data.role)}
        className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer"
      >
        {data.ctaLabel}
      </button>
    </article>
  );
};