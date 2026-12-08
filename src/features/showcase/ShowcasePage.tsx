import React from 'react';
import type { IAuthEntryStrategy } from './domain/showcase.types';
import { NAV_LINKS, ROLE_SERVICES, SECURITY_FEATURES } from './config/uy1.showcase.data';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ServicesSection } from './components/ServicesSection';
import { SecurityBanner } from './components/SecurityBanner';
import { Footer } from './components/Footer';

interface IShowcasePageProps {
  authStrategy: IAuthEntryStrategy;
}

export const ShowcasePage: React.FC<IShowcasePageProps> = ({ authStrategy }) => {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 antialiased">
      <Navbar links={NAV_LINKS} authStrategy={authStrategy} />
      <main className="flex-1">
        <HeroSection authStrategy={authStrategy} />
        <ServicesSection services={ROLE_SERVICES} authStrategy={authStrategy} />
        <SecurityBanner features={SECURITY_FEATURES} />
      </main>
      <Footer />
    </div>
  );
};