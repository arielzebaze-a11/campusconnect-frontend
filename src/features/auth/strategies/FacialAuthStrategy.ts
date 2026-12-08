import type {
  AuthMethod,
  IAuthCredentials,
  IAuthenticationStrategy,
  IAuthResult,
} from '../domain/auth.types';

export class FacialAuthStrategy implements IAuthenticationStrategy {
  readonly method: AuthMethod = 'faceid';
  readonly label = 'Reconnaissance Faciale';

  async authenticate(credentials: IAuthCredentials): Promise<IAuthResult> {
    const identifier = credentials.identifier.trim().toLowerCase();

    if (!identifier) {
      return {
        success: false,
        error: 'Veuillez indiquer votre matricule ou email avant de démarrer la caméra.',
      };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        success: false,
        error: 'Accès caméra indisponible sur cet environnement.',
      };
    }

    // Simulation de capture & matching vectoriel (DeepFace / InsightFace côté FastAPI)
    await new Promise((resolve) => setTimeout(resolve, 1100));

    return {
      success: true,
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.uy1_faceid_token',
      user: {
        id: 'usr-uy1-face-003',
        matriculeOrEmail: identifier,
        fullName: 'Utilisateur Vérifié (FaceID)',
        role: credentials.roleHint ?? 'etudiant',
        mustChangePassword: false,
      },
    };
  }
}