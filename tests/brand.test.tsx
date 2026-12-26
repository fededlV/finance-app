import React from 'react';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { render } from '@testing-library/react-native';
import appConfig from '../app.json';
import { Icon } from '../src/components/ui/Icon';
import { PajaritoLogo } from '../src/components/ui/PajaritoLogo';
import palette from '../src/theme/palette.json';

const { expo } = appConfig;

const pngInfo = (path: string) => {
  const file = join(__dirname, '..', path);
  expect(existsSync(file)).toBe(true);
  const data = readFileSync(file);
  expect(data.subarray(1, 4).toString()).toBe('PNG');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), hasAlpha: data[25] === 6 };
};

describe('Pajarito brand configuration (S2.1, S2.2)', () => {
  it('shows the new name and follows the system theme', () => {
    expect(expo.name).toBe('Pajarito');
    expect(expo.userInterfaceStyle).toBe('automatic');
    expect(JSON.stringify(expo.plugins)).toContain('Permití que Pajarito use Face ID');
    expect(JSON.stringify(expo)).not.toContain('Finance ');
  });

  it('keeps the technical identifiers that upgrades and deep links rely on', () => {
    expect(expo).toMatchObject({
      slug: 'finance-app',
      scheme: 'appfinanzas',
      android: {
        package: 'com.fededlv.financeapp',
        blockedPermissions: ['android.permission.READ_MEDIA_IMAGES'],
      },
      extra: { eas: { projectId: '9b9fbe7b-3149-409c-a811-3718fa1d5e82' } },
    });
  });

  it('uses valid image files on the brand background', () => {
    // iOS rejects icons with an alpha channel
    expect(pngInfo(expo.icon)).toEqual({ width: 1024, height: 1024, hasAlpha: false });
    const foreground = pngInfo(expo.android.adaptiveIcon.foregroundImage);
    expect(foreground).toEqual({ width: 1024, height: 1024, hasAlpha: true });
    expect(pngInfo(expo.splash.image)).toMatchObject({ width: 1024, height: 1024 });
    expect(pngInfo(expo.web.favicon)).toMatchObject({ width: 48, height: 48 });
    expect(expo.android.adaptiveIcon.backgroundColor).toBe(palette.light['brand-fill']);
    expect(expo.splash.backgroundColor).toBe(palette.light['brand-fill']);
  });
});

describe('brand components', () => {
  it('announces the logo once and hides decorative icons', async () => {
    const view = await render(
      <>
        <PajaritoLogo />
        <Icon name="home" color={palette.light.icon} />
      </>,
    );
    expect(view.getAllByLabelText('Pajarito')).toHaveLength(1);
    expect(view.queryByTestId('icon-home')).toBeNull();
    expect(view.getByTestId('icon-home', { includeHiddenElements: true })).toBeTruthy();
  });
});
