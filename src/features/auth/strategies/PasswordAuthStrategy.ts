import { API_ENDPOINTS, fetchWithTimeout } from '../../../config/api.config';
import type { UserRolePreview } from '../../showcase/domain/showcase.types';
import type {
  AuthMethod,
  IAuthCredentials,
  IAuthenticationStrategy,
  IAuthResult,
} from '../domain/auth.types';

function mapBackendRole(backendRole: string): UserRolePreview {
  const upper = (backendRole || '').toUpperCase();
  if (['TEACHER', 'ENSEIGNANT', 'PROFESSOR', 'LECTURER'].includes(upper)) return 'enseignant';
  if (upper === 'ADMIN') return 'admin';
  return 'etudiant';
}

export class PasswordAuthStrategy implements IAuthenticationStrategy {
  readonly method: AuthMethod = 'password';
  readonly label = 'Identifiant & Mot de passe';

  async authenticate(credentials: IAuthCredentials): Promise<IAuthResult> {
    const identifier = credentials.identifier.trim();
    const password = credentials.secret?.trim() ?? '';

    if (!identifier || !password) {
      return {
        success: false,
        error: 'Veuillez renseigner votre matricule ou votre adresse email, ainsi que votre mot de passe.',
      };
    }

    try {
      const loginRes = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          ...(identifier.includes('@') ? { email: identifier.toLowerCase() } : {}),
          password,
        }),
      });

      const loginData = await loginRes.json();

      if (!loginRes.ok) {
        return {
          success: false,
          error:
            typeof loginData.detail === 'string'
              ? loginData.detail
              : 'Aucun compte trouvé avec cet identifiant ou mot de passe incorrect.',
        };
      }

      const accessToken: string = loginData.access_token;
      localStorage.setItem('uy1_access_token', accessToken);
      if (loginData.refresh_token) {
        localStorage.setItem('uy1_refresh_token', loginData.refresh_token);
      }

      const meRes = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!meRes.ok) {
        return {
          success: false,
          error: 'Connexion réussie mais impossible de charger le profil utilisateur.',
        };
      }

      const userData = await meRes.json();

      return {
        success: true,
        token: accessToken,
        user: {
          id: String(userData.id),
          matriculeOrEmail: userData.matricule || userData.email,
          fullName: `${userData.first_name} ${userData.last_name}`.trim(),
          role: mapBackendRole(userData.role),
          mustChangePassword: false,
        },
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          success: false,
          error: 'Le serveur Render met du temps à se réveiller (délai dépassé). Réessayez dans quelques secondes.',
        };
      }
      return {
        success: false,
        error: `Impossible de joindre le service d'authentification (${API_ENDPOINTS.AUTH_BASE_URL}).`,
      };
    }
  }
}
