import type { INavLink, IServiceCardData, ISecurityFeature } from '../domain/showcase.types';

export const INSTITUTION_META = {
  university: 'Université de Yaoundé I',
  faculty: 'Faculté des Sciences',
  department: 'Département d’Informatique & Filières Scientifiques',
  platformName: 'Portail Académique Unifié — FS-UY1',
  academicYear: '2025 – 2026',
  address: 'BP 812 Yaoundé, Ngoa-Ekellé — Cameroun',
};

export const NAV_LINKS: INavLink[] = [
  { id: 'accueil', label: 'Accueil', href: '#accueil' },
  { id: 'espaces', label: 'Espaces Numériques', href: '#espaces' },
  { id: 'securite', label: 'Authentification Biométrique', href: '#securite' },
];

export const ROLE_SERVICES: IServiceCardData[] = [
  {
    id: 'srv-etudiant',
    role: 'etudiant',
    badgeText: 'Espace Étudiant',
    title: 'Parcours Académique & Notes',
    subtitle: 'Accès direct avec votre adresse @facsciences-uy1.cm ou votre matricule.',
    features: [
      'Consultation des relevés de notes et résultats semestriels',
      'Inscription pédagogique aux Unités d’Enseignement (UE)',
      'Emplois du temps dynamiques et notifications officielles',
    ],
    ctaLabel: 'Accéder à l’espace étudiant',
  },
  {
    id: 'srv-enseignant',
    role: 'enseignant',
    badgeText: 'Corps Enseignant',
    title: 'Gestion des Cours & Évaluations',
    subtitle: 'Espace dédié aux Professeurs, Maîtres de Conférences, Chargés de Cours et Assistants.',
    features: [
      'Saisie et validation sécurisée des notes de CC et examens',
      'Suivi des effectifs inscrits par filière et niveau',
      'Diffusion des supports pédagogiques aux étudiants',
    ],
    ctaLabel: 'Accéder à l’espace enseignant',
  },
  {
    id: 'srv-admin',
    role: 'admin',
    badgeText: 'Administration',
    title: 'Pilotage & Gouvernance',
    subtitle: 'Supervision centrale de la Faculté des Sciences.',
    features: [
      'Gestion des comptes institutionnels et des rôles',
      'Audit des connexions et sécurité des accès',
      'Publication officielle des procès-verbaux et statistiques',
    ],
    ctaLabel: 'Accéder à l’administration',
  },
];

export const SECURITY_FEATURES: ISecurityFeature[] = [
  {
    id: 'sec-pwd',
    title: 'Identifiant Institutionnel Unifié',
    description: 'Connexion classique sécurisée par chiffrement bcrypt et renouvellement assisté dès la première connexion.',
    protocol: 'JWT / OAuth2',
  },
  {
    id: 'sec-webauthn',
    title: 'Empreinte Digitale & Passkey',
    description: 'Déverrouillez votre espace en un toucher depuis votre smartphone ou votre ordinateur compatible.',
    protocol: 'FIDO2 / WebAuthn',
  },
  {
    id: 'sec-face',
    title: 'Reconnaissance Faciale',
    description: 'Authentification rapide par caméra frontale avec vérification biométrique en temps réel.',
    protocol: 'FaceID / AI Vision',
  },
];