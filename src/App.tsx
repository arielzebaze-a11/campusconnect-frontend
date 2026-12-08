import { useState } from 'react';
import { ShowcasePage } from './features/showcase/ShowcasePage';
import type {
  IAuthEntryStrategy,
  UserRolePreview,
} from './features/showcase/domain/showcase.types';
import { AuthModal } from './features/auth/components/AuthModal';
import type { IAuthUser } from './features/auth/domain/auth.types';
import { RoleDashboard } from './features/dashboard/RoleDashboard';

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

  const handleLogout = () => {
    localStorage.removeItem('uy1_access_token');
    localStorage.removeItem('uy1_refresh_token');
    setCurrentUser(null);
  };

  if (currentUser) {
    return <RoleDashboard user={currentUser} onLogout={handleLogout} />;
  }

  return (
    <>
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
