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

function stripDataUrlPrefix(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
}

export async function captureTwoWebcamFrames(): Promise<{ frame1: string; frame2: string }> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    audio: false,
  });

  // Superposition d'aperçu caméra en direct pour que l'utilisateur voie son cadrage et bouge légèrement
  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.85);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;color:#fff;font-family:sans-serif;';

  const title = document.createElement('p');
  title.textContent = 'Placez votre visage dans le cadre et bougez légèrement la tête...';
  title.style.cssText = 'font-size:15px;font-weight:600;margin-bottom:12px;text-align:center;';

  const video = document.createElement('video');
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  video.style.cssText =
    'width:100%;max-width:360px;border-radius:16px;border:3px solid #10b981;transform:scaleX(-1);background:#000;';

  const status = document.createElement('p');
  status.textContent = 'Initialisation de la caméra...';
  status.style.cssText = 'font-size:13px;color:#6ee7b7;margin-top:10px;';

  overlay.append(title, video, status);
  document.body.appendChild(overlay);

  try {
    await video.play();

    await new Promise<void>((resolve) => {
      if (video.readyState >= 2 && video.videoWidth > 0) resolve();
      else video.onloadeddata = () => resolve();
    });

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexte graphique indisponible.');

    // Laisser le temps à l'exposition auto de la webcam de se stabiliser
    status.textContent = 'Capture 1/2 en cours...';
    await new Promise((r) => setTimeout(r, 1100));
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frame1 = stripDataUrlPrefix(canvas.toDataURL('image/jpeg', 0.85));

    status.textContent = 'Capture 2/2 (vérification de vivacité)...';
    await new Promise((r) => setTimeout(r, 900));
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frame2 = stripDataUrlPrefix(canvas.toDataURL('image/jpeg', 0.85));

    return { frame1, frame2 };
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    overlay.remove();
  }
}

export class FacialAuthStrategy implements IAuthenticationStrategy {
  readonly method: AuthMethod = 'faceid';
  readonly label = 'Reconnaissance Faciale';

  async authenticate(credentials: IAuthCredentials): Promise<IAuthResult> {
    const email = credentials.identifier.trim().toLowerCase();

    if (!email || !email.includes('@')) {
      return {
        success: false,
        error: 'Veuillez saisir votre adresse email @facsciences-uy1.cm pour la reconnaissance faciale.',
      };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        success: false,
        error: 'Accès caméra indisponible sur cet environnement.',
      };
    }

    try {
      const { frame1, frame2 } = await captureTwoWebcamFrames();

      const loginRes = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/face/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          image_base64: frame1,
          frame_2_base64: frame2,
        }),
      });

      const loginData = await loginRes.json();

      if (!loginRes.ok) {
        return {
          success: false,
          error:
            typeof loginData.detail === 'string'
              ? loginData.detail
              : 'Visage non reconnu ou aucun modèle facial enregistré pour ce compte.',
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
      return {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : 'Erreur lors de la capture caméra ou de la vérification faciale.',
      };
    }
  }
}
