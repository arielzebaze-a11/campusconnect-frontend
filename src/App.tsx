import { useState } from 'react';
import { ShowcasePage } from './features/showcase/ShowcasePage';
import type {
  IAuthEntryStrategy,
  UserRolePreview,
} from './features/showcase/domain/showcase.types';
import { AuthModal } from './features/auth/components/AuthModal';
import type { IAuthUser } from './features/auth/domain/auth.types';

function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [preselectedRole, setPreselectedRole] = useState<UserRolePreview | undefined>(
    undefined
  );
  const [currentUser, setCurrentUser] = useState<IAuthUser | null>(null);

  const authEntryStrategy: IAuthEntryStrategy = {
    onRequestLogin: (role) => {
      setPreselectedRole(role);
      setAuthModalOpen(true);
    },
  };

  return (
    <>
      {currentUser && (
        <div className="bg-emerald-900 text-white px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
          <span>
            Connecté : <strong>{currentUser.fullName}</strong> ({currentUser.matriculeOrEmail}) — Profil :{' '}
            <span className="uppercase font-mono text-emerald-300">{currentUser.role}</span>
          </span>
          <button
            type="button"
            onClick={() => setCurrentUser(null)}
            className="px-3 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
          >
            Se déconnecter
          </button>
        </div>
      )}

      <ShowcasePage authStrategy={authEntryStrategy} />

      <AuthModal
        isOpen={authModalOpen}
        preselectedRole={preselectedRole}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setAuthModalOpen(false);
        }}
      />
    </>
  );
}

export default App;