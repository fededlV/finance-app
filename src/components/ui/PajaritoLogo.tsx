import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useThemeColors } from '../../theme/useThemeColors';
import paths from './logoPaths.json';

interface Props {
  height?: number;
  /** White artwork for brand-coloured backgrounds */
  inverse?: boolean;
  markOnly?: boolean;
}

const LOCKUP = { width: 194, height: 41 };
const MARK_WIDTH = 72;

export const PajaritoLogo: React.FC<Props> = ({
  height = 30,
  inverse = false,
  markOnly = false,
}) => {
  const colors = useThemeColors();
  const fill = inverse ? colors['on-brand'] : colors['brand-fill'];
  const detail = inverse ? colors['brand-fill'] : colors['on-brand'];
  const width = markOnly ? MARK_WIDTH : LOCKUP.width;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Pajarito">
      <Svg
        width={(height * width) / LOCKUP.height}
        height={height}
        viewBox={`0 0 ${width} ${LOCKUP.height}`}
        fill="none"
      >
        <Path d={paths.leftWing} fill={fill} />
        <Path d={paths.rightWing} fill={fill} />
        <Path d={paths.note} fill={fill} />
        <Path d={paths.frame} stroke={detail} strokeWidth={1.92857} />
        <Path d={paths.coin} fill={detail} />
        {markOnly ? null : (
          <Path d={paths.wordmark} fill={inverse ? colors['on-brand'] : colors.ink} />
        )}
      </Svg>
    </View>
  );
};
