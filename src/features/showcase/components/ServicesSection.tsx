import React from 'react';
import type { IAuthEntryStrategy, IServiceCardData } from '../domain/showcase.types';
import { ServiceCard } from './ServiceCard';

interface IServicesSectionProps {
  services: IServiceCardData[];
  authStrategy: IAuthEntryStrategy;
}

export const ServicesSection: React.FC<IServicesSectionProps> = ({ services, authStrategy }) => {
  return (
    <section id="espaces" className="py-16 sm:py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mb-4">
            Un portail adapté à chaque profil
          </h2>
          <p className="text-base text-slate-600">
            Sélectionnez votre espace pour vous authentifier directement avec vos identifiants institutionnels.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {services.map((service) => (
            <ServiceCard key={service.id} data={service} authStrategy={authStrategy} />
          ))}
        </div>
      </div>
    </section>
  );
};