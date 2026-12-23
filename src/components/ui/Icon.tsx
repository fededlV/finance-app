import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import iconPaths from './iconPaths.json';

export type IconName = keyof typeof iconPaths;

interface Props {
  name: IconName;
  color: string;
  size?: number;
}

// Vectors exported from the Figma `Iconos` section; `origin` is each icon's position there.
// Always decorative: the parent control or text carries the accessible name.
export const Icon: React.FC<Props> = ({ name, color, size = 24 }) => {
  const { origin, paths } = iconPaths[name];
  return (
    <View
      testID={`icon-${name}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Svg width={size} height={size} viewBox={`${origin[0]} ${origin[1]} 24 24`} fill="none">
        {paths.map((d) => (
          <Path
            key={d}
            d={d}
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </Svg>
    </View>
  );
};
