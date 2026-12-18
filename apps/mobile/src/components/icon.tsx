import type { ComponentProps } from 'react';
import { createNanoIconSet } from 'react-native-nano-icons';
import glyphMap from '../../assets/nanoicons/icons.glyphmap.json';

/**
 * App icon set. The font and glyph map are generated from the SVGs in
 * assets/icons by react-native-nano-icons during prebuild.
 */
export const Icon = createNanoIconSet(glyphMap);

export type IconName = ComponentProps<typeof Icon>['name'];
