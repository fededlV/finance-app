import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  confirmAction,
  exportXlsxBase64,
  notifyMessage,
  XLSX_MIME_TYPE,
} from '../src/utils/platform';

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  EncodingType: { Base64: 'base64' },
  writeAsStringAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

describe('platform helpers (Native branch — S5)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses Alert.alert for confirmAction and notifyMessage on native', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const onConfirm = jest.fn();

    confirmAction('Salir', '¿Seguro?', 'Confirmar', onConfirm);
    expect(alertSpy).toHaveBeenCalledWith(
      'Salir',
      '¿Seguro?',
      expect.arrayContaining([expect.objectContaining({ text: 'Confirmar' })]),
    );

    const buttons = alertSpy.mock.calls[0][2] as Array<{ text?: string; onPress?: () => void }>;
    buttons.find((b) => b.text === 'Confirmar')?.onPress?.();
    expect(onConfirm).toHaveBeenCalledTimes(1);

    notifyMessage('Aviso', 'Mensaje');
    expect(alertSpy).toHaveBeenCalledWith('Aviso', 'Mensaje');
    alertSpy.mockRestore();
  });

  it('writes base64 XLSX to FileSystem and shares via expo-sharing on native', async () => {
    await exportXlsxBase64('UEsDBA==', 'Resumen_Periodo_1.xlsx');

    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      'file:///docs/Resumen_Periodo_1.xlsx',
      'UEsDBA==',
      { encoding: 'base64' },
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///docs/Resumen_Periodo_1.xlsx',
      expect.objectContaining({ mimeType: XLSX_MIME_TYPE }),
    );
  });
});
