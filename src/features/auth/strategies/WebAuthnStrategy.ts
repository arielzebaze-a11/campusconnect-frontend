import { API_ENDPOINTS } from '../../../config/api.config';
import type { UserRolePreview } from '../../showcase/domain/showcase.types';
import type {
  AuthMethod,
  IAuthCredentials,
  IAuthenticationStrategy,
  IAuthResult,
} from '../domain/auth.types';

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

function mapBackendRole(backendRole: string): UserRolePreview {
  const upper = (backendRole || '').toUpperCase();
  if (upper === 'TEACHER' || upper === 'ENSEIGNANT') return 'enseignant';
  if (upper === 'ADMIN') return 'admin';
  return 'etudiant';
}

export class WebAuthnStrategy implements IAuthenticationStrategy {
  readonly method: AuthMethod = 'webauthn';
  readonly label = 'Empreinte Digitale / Passkey';

  async authenticate(credentials: IAuthCredentials): Promise<IAuthResult> {
    const identifier = credentials.identifier.trim();

    if (!window.PublicKeyCredential) {
      return {
        success: false,
        error: 'WebAuthn n’est pas supporté ou nécessite HTTPS sur mobile.',
      };
    }

    try {
      const query = identifier ? `?identifier=${encodeURIComponent(identifier)}` : '';
      const optRes = await fetch(
        `${API_ENDPOINTS.AUTH_BASE_URL}/auth/webauthn/login/options${query}`,
        { method: 'POST' }
      );
      const options = await optRes.json();

      if (!optRes.ok) {
        return { success: false, error: options.detail || 'Impossible d’initialiser WebAuthn.' };
      }

      const publicKey: PublicKeyCredentialRequestOptions = {
        challenge: base64UrlToBuffer(options.challenge),
        timeout: options.timeout ?? 60000,
        rpId: options.rpId,
        userVerification: options.userVerification ?? 'preferred',
        allowCredentials: (options.allowCredentials || []).map(
          (cred: { id: string; type: PublicKeyCredentialType }) => ({
            id: base64UrlToBuffer(cred.id),
            type: cred.type || 'public-key',
          })
        ),
      };

      const assertion = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential | null;
      if (!assertion) {
        return { success: false, error: 'Vérification biométrique annulée.' };
      }

      const response = assertion.response as AuthenticatorAssertionResponse;
      const credentialPayload = {
        id: assertion.id,
        rawId: bufferToBase64Url(assertion.rawId),
        type: assertion.type,
        response: {
          authenticatorData: bufferToBase64Url(response.authenticatorData),
          clientDataJSON: bufferToBase64Url(response.clientDataJSON),
          signature: bufferToBase64Url(response.signature),
          userHandle: response.userHandle ? bufferToBase64Url(response.userHandle) : null,
        },
      };

      const verifyRes = await fetch(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/webauthn/login/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier || null,
          credential: credentialPayload,
        }),
      });
      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        return { success: false, error: verifyData.detail || 'Empreinte non reconnue.' };
      }

      const accessToken: string = verifyData.access_token;
      localStorage.setItem('uy1_access_token', accessToken);

      const meRes = await fetch(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/me`, {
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
          mustChangePassword: Boolean(userData.must_change_password),
        },
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Erreur lors de la vérification biométrique.',
      };
    }
  }
}