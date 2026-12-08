import React, { useState } from 'react';
import type { IAuthUser } from '../domain/auth.types';

interface IFirstLoginResetFormProps {
  user: IAuthUser;
  onPasswordUpdated: (updatedUser: IAuthUser) => void;
  onCancel: () => void;
}

export const FirstLoginResetForm: React.FC<IFirstLoginResetFormProps> = ({
  user,
  onPasswordUpdated,
  onCancel,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    // Simulation de l'appel API POST /api/v1/auth/change-initial-password
    await new Promise((resolve) => setTimeout(resolve, 600));
    setLoading(false);

    onPasswordUpdated({
      ...user,
      mustChangePassword: false,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
        <p className="font-semibold">Première connexion détectée</p>
        <p className="mt-1">
          Par mesure de sécurité, veuillez remplacer votre mot de passe initial avant d’accéder à
          votre espace ({user.matriculeOrEmail}).
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="new-pwd" className="block text-sm font-semibold text-slate-700 mb-1.5">
          Nouveau mot de passe (min. 8 caractères)
        </label>
        <input
          id="new-pwd"
          type="password"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="••••••••••••"
          className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        />
      </div>

      <div>
        <label htmlFor="confirm-pwd" className="block text-sm font-semibold text-slate-700 mb-1.5">
          Confirmer le nouveau mot de passe
        </label>
        <input
          id="confirm-pwd"
          type="password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="••••••••••••"
          className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        />
      </div>

      <div className="pt-2 flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="w-full sm:w-1/3 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-2/3 py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          {loading ? 'Mise à jour...' : 'Valider et accéder au portail'}
        </button>
      </div>
    </form>
  );
};