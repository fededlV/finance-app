import type { CrearWalletInput } from '../../../types/wallets';
import { maskArgentineInput, parseArgentineToCents } from '../../../utils/currency';

export interface WalletFormValues {
  nombre: string;
  saldo: string;
  tna: string;
  tope: string;
}

export type WalletFormErrors = Partial<Record<keyof WalletFormValues, string>>;

const MAX_TNA_BPS = 100000;

// The minus sign stays visible, so a negative value is rejected instead of saved as positive
const keepSign = (text: string, mask: (unsigned: string) => string): string => {
  const unsigned = text.replace(/-/g, '');
  const masked = unsigned.trim() ? mask(unsigned) : '';
  return text.trim().startsWith('-') ? `-${masked}` : masked;
};

export const maskAmount = (text: string): string => keepSign(text, maskArgentineInput);

/** Accepts a dot or a comma as the decimal separator and adds no thousands separators. */
export const maskRate = (text: string): string =>
  keepSign(text, (unsigned) => {
    const [whole, ...decimals] = unsigned
      .replace(/\./g, ',')
      .replace(/[^0-9,]/g, '')
      .split(',');
    return decimals.length > 0 ? `${whole || '0'},${decimals.join('').slice(0, 2)}` : whole;
  });

// Null for empty or negative text, which parseArgentineToCents would turn into a number
const parseAmount = (text: string): number | null =>
  /^\d[\d.]*(,\d*)?$/.test(text.trim()) ? parseArgentineToCents(text) : null;

/** `input` is always usable for the live estimate; save it only when `errors` is empty. */
export const parseWalletForm = ({ nombre, saldo, tna, tope }: WalletFormValues) => {
  const errors: WalletFormErrors = {};
  const saldoCents = parseAmount(saldo);
  // A percentage with two decimals has the same shape as cents: "38,5" -> 3850 basis points
  const tnaBps = parseAmount(tna);
  const topeCents = tope.trim() ? parseAmount(tope) : null;

  if (!nombre.trim()) {
    errors.nombre = 'Ingresá un nombre.';
  }
  if (saldoCents === null) {
    errors.saldo = 'Ingresá un saldo de cero o más.';
  }
  if (tnaBps === null || tnaBps > MAX_TNA_BPS) {
    errors.tna = 'Ingresá una TNA entre 0% y 1000%.';
  }
  if (tope.trim() && !topeCents) {
    errors.tope = 'El tope tiene que ser mayor a cero.';
  }

  const input: CrearWalletInput = {
    nombre: nombre.trim(),
    saldo: saldoCents ?? 0,
    tna_bps: errors.tna ? 0 : (tnaBps ?? 0),
    tope: topeCents || null,
  };
  return { errors, input };
};
