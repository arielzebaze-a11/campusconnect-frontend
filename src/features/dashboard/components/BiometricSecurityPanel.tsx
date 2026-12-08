import React, { useState } from 'react';
import { Fingerprint, Camera, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { API_ENDPOINTS, fetchWithTimeout } from '../../../config/api.config';
import type { IAuthUser } from '../../auth/domain/auth.types';
import { captureTwoWebcamFrames } from '../../auth/strategies/FacialAuthStrategy';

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

export const BiometricSecurityPanel: React.FC<{ user: IAuthUser }> = ({ user }) => {
  const [bioStatus, setBioStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [bioLoading, setBioLoading] = useState<'webauthn' | 'face' | null>(null);

  const handleEnrollWebAuthn = async () => {
    setBioStatus(null);
    setBioLoading('webauthn');
    try {
      const token = localStorage.getItem('uy1_access_token');
      const optRes = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/webauthn/register/options`, {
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

      const verifyRes = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/webauthn/register/verify`, {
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
        text: 'Empreinte digitale / Passkey enregistrée avec succès sur votre compte.',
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

      const res = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/face/enroll`, {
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
        text: 'Modèle facial chiffré (Fernet AES) et enregistré avec succès.',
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
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Sécurité & Authentification Biométrique
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Compte actif : <span className="font-mono font-semibold text-slate-800">{user.matriculeOrEmail}</span>. Enregistrez votre clé matérielle ou votre visage pour vous connecter sans mot de passe.
          </p>
        </div>
      </div>

      {bioStatus && (
        <div
          className={`p-3.5 rounded-xl text-xs sm:text-sm border flex items-center gap-2.5 ${
            bioStatus.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {bioStatus.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          )}
          <span>{bioStatus.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Fingerprint className="w-4 h-4 text-emerald-700" />
              <span>Empreinte digitale / Passkey (WebAuthn)</span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Utilise le lecteur biométrique de votre téléphone ou ordinateur (FIDO2).
            </p>
          </div>
          <button
            type="button"
            disabled={bioLoading !== null}
            onClick={handleEnrollWebAuthn}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {bioLoading === 'webauthn'
              ? 'Enregistrement en cours...'
              : 'Enregistrer mon empreinte'}
          </button>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Camera className="w-4 h-4 text-slate-800" />
              <span>Reconnaissance Faciale (Liveness 2 frames)</span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Capture deux clichés successifs via la caméra frontale avec vérification de vivacité.
            </p>
          </div>
          <button
            type="button"
            disabled={bioLoading !== null}
            onClick={handleEnrollFace}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {bioLoading === 'face'
              ? 'Capture caméra en cours...'
              : 'Enregistrer mon visage'}
          </button>
        </div>
      </div>
    </div>
  );
};
