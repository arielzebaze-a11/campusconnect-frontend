import type { UserRolePreview } from '../../showcase/domain/showcase.types';

export type AuthMethod = 'password' | 'webauthn' | 'faceid';

export interface IAuthUser {
  id: string;
  matriculeOrEmail: string;
  fullName: string;
  role: UserRolePreview;
  mustChangePassword: boolean;
}

export interface IAuthResult {
  success: boolean;
  user?: IAuthUser;
  token?: string;
  error?: string;
}

export interface IAuthCredentials {
  identifier: string;
  secret?: string;
  roleHint?: UserRolePreview;
}

export interface IAuthenticationStrategy {
  readonly method: AuthMethod;
  readonly label: string;
  authenticate(credentials: IAuthCredentials): Promise<IAuthResult>;
}