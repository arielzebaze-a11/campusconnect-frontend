import React, { useState } from 'react';
import { API_ENDPOINTS } from '../../config/api.config';
import type { IAuthUser } from '../auth/domain/auth.types';
import { captureTwoWebcamFrames } from '../auth/strategies/FacialAuthStrategy';

interface IRoleDashboardProps {
  user: IAuthUser;
  onLogout: () => void;
}

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return buffer;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const ROLE_CONFIG = {
  etudiant: {
    badge: 'Espace Étudiant • FS-UY1',
    title: 'Tableau de bord Étudiant',
    subtitle: 'Suivi académique, unités d’enseignement (UE), notes et inscriptions.',
    cards: [
      { title: 'Mes Cours & UE', desc: 'Consulter les supports de cours, emplois du temps et crédits ECTS.' },
      { title: 'Mes Inscriptions', desc: 'Vérifier le statut de vos inscriptions administratives et pédagogiques.' },
      { title: 'Relevés & Notes', desc: 'Accéder aux résultats de contrôle continu et examens finaux.' },
    ],
  },
  enseignant: {
    badge: 'Corps Enseignant • FS-UY1',
    title: 'Tableau de bord Enseignant',
    subtitle: 'Gestion des cours dispensés, listes d’étudiants inscrits et évaluations.',
    cards: [
      { title: 'Mes Enseignements', desc: 'Gérer vos matières, volumes horaires et ressources pédagogiques.' },
      { title: 'Saisie des Notes', desc: 'Publier et valider les notes de CC et d’examens par UE.' },
      { title: 'Listes des Étudiants', desc: 'Consulter les effectifs inscrits à vos unités d’enseignement.' },
    ],
  },
  admin: {
    badge: 'Administration & Scolarité • FS-UY1',
    title: 'Tableau de bord Administration',
    subtitle: 'Pilotage des comptes utilisateurs, importations CSV et supervision des services.',
    cards: [
      { title: 'Gestion des Utilisateurs', desc: 'Administrer les comptes étudiants, enseignants et droits d’accès.' },
      { title: 'Validation Inscriptions', desc: 'Superviser les dossiers d’inscription et affectations de filières.' },
      { title: 'Catalogue Académique', desc: 'Configurer les départements, niveaux et unités d’enseignement.' },
    ],
  },
} as const;

export const RoleDashboard: React.FC<IRoleDashboardProps> = ({ user, onLogout }) => {
  const [bioStatus, setBioStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [bioLoading, setBioLoading] = useState<'webauthn' | 'face' | null>(null);

  const config = ROLE_CONFIG[user.role];

  const handleEnrollWebAuthn = async () => {
    setBioStatus(null);
    setBioLoading('webauthn');
    try {
      const token = localStorage.getItem('uy1_access_token');
      const optRes = await fetch(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/webauthn/register/options`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const rawOptions = await optRes.json();
      if (!optRes.ok) {
        throw new Error(rawOptions.detail || 'Impossible d’initialiser l’enrôlement empreinte.');
      }

      const opts =
        typeof rawOptions.optionsJson === 'string'
          ? JSON.parse(rawOptions.optionsJson)
          : rawOptions;

      const publicKey: PublicKeyCredentialCreationOptions = {
        challenge: base64UrlToBuffer(opts.challenge),
        rp: opts.rp,
        user: {
          id: base64UrlToBuffer(opts.user.id),
          name: opts.user.name,
          displayName: opts.user.displayName,
        },
        pubKeyCredParams: opts.pubKeyCredParams,
        timeout: opts.timeout ?? 60000,
        authenticatorSelection: opts.authenticatorSelection,
        attestation: opts.attestation ?? 'none',
      };

      const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
      if (!cred) throw new Error('Enregistrement empreinte annulé.');

      const attResp = cred.response as AuthenticatorAttestationResponse;
      const payload = {
        id: cred.id,
        rawId: bufferToBase64Url(cred.rawId),
        type: cred.type,
        response: {
          clientDataJSON: bufferToBase64Url(attResp.clientDataJSON),
          attestationObject: bufferToBase64Url(attResp.attestationObject),
        },
      };

      const verifyRes = await fetch(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/webauthn/register/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ credential: payload }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(verifyData.detail || 'Échec de l’enregistrement biométrique.');
      }

      setBioStatus({
        type: 'ok',
        text: 'Empreinte digitale / Passkey enregistrée avec succès ! Vous pouvez désormais vous connecter sans mot de passe.',
      });
    } catch (err) {
      setBioStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors de l’enrôlement WebAuthn.',
      });
    } finally {
      setBioLoading(null);
    }
  };

  const handleEnrollFace = async () => {
    setBioStatus(null);
    setBioLoading('face');
    try {
      const token = localStorage.getItem('uy1_access_token');
      const { frame1, frame2 } = await captureTwoWebcamFrames();

      const res = await fetch(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/face/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          image_base64: frame1,
          frame_2_base64: frame2,
          consent_given: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Échec de l’enregistrement facial.');
      }

      setBioStatus({
        type: 'ok',
        text: 'Modèle facial chiffré et enregistré avec succès ! Vous pouvez désormais utiliser l’onglet Visage à la connexion.',
      });
    } catch (err) {
      setBioStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors de l’enrôlement facial.',
      });
    } finally {
      setBioLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {config.badge}
            </span>
            <h1 className="text-lg sm:text-xl font-bold">CampusConnect • FS-UY1</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold">{user.fullName || user.matriculeOrEmail}</p>
              <p className="text-xs text-slate-400 font-mono">{user.matriculeOrEmail}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 rounded-xl bg-red-600/90 hover:bg-red-600 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">{config.title}</h2>
          <p className="text-sm text-slate-600 mt-1">{config.subtitle}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {config.cards.map((card) => (
              <div
                key={card.title}
                className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-emerald-600/40 transition-colors"
              >
                <h3 className="font-bold text-slate-900">{card.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Sécurité & Authentification Biométrique
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Enregistrez votre empreinte digitale (Passkey) ou votre visage sur votre compte pour vos prochaines connexions.
          </p>

          {bioStatus && (
            <div
              className={`mt-4 p-3.5 rounded-xl text-xs sm:text-sm border ${
                bioStatus.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {bioStatus.text}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={bioLoading !== null}
              onClick={handleEnrollWebAuthn}
              className="px-5 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              {bioLoading === 'webauthn'
                ? 'Enregistrement empreinte...'
                : 'Enregistrer mon empreinte / Passkey'}
            </button>

            <button
              type="button"
              disabled={bioLoading !== null}
              onClick={handleEnrollFace}
              className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              {bioLoading === 'face'
                ? 'Capture caméra en cours...'
                : 'Enregistrer mon visage (Caméra)'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
