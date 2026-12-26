/** Amounts are integer cents and `tna_bps` is the yearly rate in basis points (3800 = 38%). */
export interface CrearWalletInput {
  nombre: string;
  saldo: number;
  tna_bps: number;
  /** Highest balance that earns yield, or null when there is no cap */
  tope: number | null;
}

export interface Wallet extends CrearWalletInput {
  id: string;
  detalle: string;
  ganado_mes: number;
}

export interface WalletsRepository {
  /** True while the data is sample data, so the UI can say so */
  readonly isDemo: boolean;
  list(): Promise<Wallet[]>;
  create(input: CrearWalletInput): Promise<Wallet>;
}
