/**
 * @jest-environment jsdom
 */

import * as FileSystem from 'expo-file-system/legacy';
import {
  confirmAction,
  exportXlsxBase64,
  notifyMessage,
  XLSX_MIME_TYPE,
} from '../src/utils/platform';

jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  Platform: { OS: 'web' },
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: null,
  EncodingType: { Base64: 'base64' },
  writeAsStringAsync: jest.fn(),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

describe('platform helpers (Web branch — S5)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses window.confirm and window.alert on web', () => {
    const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValueOnce(true);
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => undefined);
    const onConfirm = jest.fn();

    confirmAction('Cerrar Sesión', '¿Salir?', 'Salir', onConfirm);
    expect(confirmSpy).toHaveBeenCalledWith('Cerrar Sesión\n\n¿Salir?');
    expect(onConfirm).toHaveBeenCalledTimes(1);

    notifyMessage('Error', 'Sin datos');
    expect(alertSpy).toHaveBeenCalledWith('Error: Sin datos');

    confirmSpy.mockRestore();
    alertSpy.mockRestore();
  });

  it('decodes base64 to XLSX Blob, triggers anchor download, cleans up DOM and revokes URL on web', async () => {
    const createUrlMock = jest.fn((_blob: Blob) => 'blob:mock-xlsx');
    const revokeUrlMock = jest.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createUrlMock, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeUrlMock, writable: true });

    const clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    await exportXlsxBase64('UEsDBA==', 'Resumen_Periodo_9.xlsx');

    expect(FileSystem.writeAsStringAsync).not.toHaveBeenCalled();
    expect(createUrlMock).toHaveBeenCalledTimes(1);
    const blobArg = createUrlMock.mock.calls[0][0];
    expect(blobArg).toBeInstanceOf(Blob);
    expect(blobArg.type).toBe(XLSX_MIME_TYPE);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlMock).toHaveBeenCalledWith('blob:mock-xlsx');
    expect(document.querySelectorAll('a').length).toBe(0);

    clickSpy.mockRestore();
  });
});
