export interface UsuarioPublico {
  id: number;
  email: string;
  nombre: string;
  creado_en: string;
}

export interface AuthTokensResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface AuthSessionResponse extends AuthTokensResponse {
  usuario: UsuarioPublico;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  nombre: string;
  claim_token?: string;
}
