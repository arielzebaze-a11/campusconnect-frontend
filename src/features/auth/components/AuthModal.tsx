import React, { useEffect, useMemo, useState } from 'react';
import type { UserRolePreview } from '../../showcase/domain/showcase.types';
import type {
  AuthMethod,
  IAuthenticationStrategy,
  IAuthUser,
} from '../domain/auth.types';
import { PasswordAuthStrategy } from '../strategies/PasswordAuthStrategy';
import { WebAuthnStrategy } from '../strategies/WebAuthnStrategy';
import { FacialAuthStrategy } from '../strategies/FacialAuthStrategy';
import { FirstLoginResetForm } from './FirstLoginResetForm';

interface IAuthModalProps {
  isOpen: boolean;
  preselectedRole?: UserRolePreview;
  onClose: () => void;
  onAuthenticated: (user: IAuthUser) => void;
}

const ROLE_LABELS: Record<UserRolePreview, string> = {
  etudiant: 'Espace Étudiant',
  enseignant: 'Corps Enseignant',
  admin: 'Administration',
};

export const AuthModal: React.FC<IAuthModalProps> = ({
  isOpen,
  preselectedRole,
  onClose,
  onAuthenticated,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRolePreview>(
    preselectedRole ?? 'etudiant'
  );
  const [activeMethod, setActiveMethod] = useState<AuthMethod>('password');
  const [identifier, setIdentifier] = useState('');
  const [secret, setSecret] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFirstLoginUser, setPendingFirstLoginUser] = useState<IAuthUser | null>(null);

  useEffect(() => {
    if (preselectedRole) {
      setSelectedRole(preselectedRole);
    }
  }, [preselectedRole]);

  const strategies = useMemo<Record<AuthMethod, IAuthenticationStrategy>>(
    () => ({
      password: new PasswordAuthStrategy(),
      webauthn: new WebAuthnStrategy(),
      faceid: new FacialAuthStrategy(),
    }),
    []
  );

  if (!isOpen) return null;

  const handleAuthenticate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const strategy = strategies[activeMethod];
    const result = await strategy.authenticate({
      identifier,
      secret,
      roleHint: selectedRole,
    });

    setLoading(false);

    if (!result.success || !result.user) {
      setError(result.error ?? 'Échec de l’authentification.');
      return;
    }

    if (result.user.mustChangePassword) {
      setPendingFirstLoginUser(result.user);
      return;
    }

    onAuthenticated(result.user);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* En-tête */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              FS-UY1 • Authentification Unifiée
            </span>
            <h2 id="auth-modal-title" className="text-lg sm:text-xl font-bold mt-0.5">
              {pendingFirstLoginUser ? 'Sécurisation du compte' : 'Connexion au portail'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {pendingFirstLoginUser ? (
            <FirstLoginResetForm
              user={pendingFirstLoginUser}
              onPasswordUpdated={(updatedUser) => {
                setPendingFirstLoginUser(null);
                onAuthenticated(updatedUser);
              }}
              onCancel={() => setPendingFirstLoginUser(null)}
            />
          ) : (
            <>
              {/* Sélecteur de profil */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 mb-5">
                {(['etudiant', 'enseignant', 'admin'] as UserRolePreview[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role);
                      setError(null);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedRole === role
                        ? 'bg-white text-emerald-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ROLE_LABELS[role]}
                  </button>
                ))}
              </div>

              {/* Onglets des 3 stratégies d'authentification */}
              <div className="grid grid-cols-3 gap-2 mb-6">
                {(
                  [
                    { id: 'password', label: 'Mot de passe' },
                    { id: 'webauthn', label: 'Empreinte' },
                    { id: 'faceid', label: 'Visage' },
                  ] as { id: AuthMethod; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveMethod(tab.id);
                      setError(null);
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      activeMethod === tab.id
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleAuthenticate} className="space-y-4">
                <div>
                  <label
                    htmlFor="uy1-identifier"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    {selectedRole === 'etudiant'
                      ? 'Matricule ou Email @facsciences-uy1.cm'
                      : 'Adresse Email @facsciences-uy1.cm'}
                  </label>
                  <input
                    id="uy1-identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      selectedRole === 'etudiant'
                        ? 'ex: 22U2456 ou prenom.nom@facsciences-uy1.cm'
                        : 'ex: prenom.nom@facsciences-uy1.cm'
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                {activeMethod === 'password' && (
                  <div>
                    <label
                      htmlFor="uy1-secret"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      Mot de passe
                    </label>
                    <input
                      id="uy1-secret"
                      type="password"
                      required
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Astuce test : tapez <code className="font-mono text-emerald-700">init1234</code> comme mot de passe pour tester la rotation obligatoire de première connexion.
                    </p>
                  </div>
                )}

                {activeMethod === 'webauthn' && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs sm:text-sm text-slate-600">
                    Cliquez ci-dessous pour déclencher le lecteur d’empreinte digitale ou la clé Passkey de votre appareil.
                  </div>
                )}

                {activeMethod === 'faceid' && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs sm:text-sm text-slate-600">
                    Assurez-vous que votre visage est bien éclairé face à la caméra avant de lancer la vérification.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-sm sm:text-base transition-colors shadow-sm cursor-pointer"
                >
                  {loading
                    ? 'Vérification en cours...'
                    : activeMethod === 'password'
                      ? 'Se connecter'
                      : activeMethod === 'webauthn'
                        ? 'Scanner mon empreinte'
                        : 'Lancer la reconnaissance faciale'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};