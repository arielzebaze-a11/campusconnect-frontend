export type UserRolePreview = 'etudiant' | 'enseignant' | 'admin';

export interface INavLink {
  id: string;
  label: string;
  href: string;
}

export interface IServiceCardData {
  id: string;
  role: UserRolePreview;
  title: string;
  subtitle: string;
  features: string[];
  badgeText: string;
  ctaLabel: string;
}

export interface ISecurityFeature {
  id: string;
  title: string;
  description: string;
  protocol: string;
}

export interface IAuthEntryStrategy {
  onRequestLogin: (preselectedRole?: UserRolePreview) => void;
}