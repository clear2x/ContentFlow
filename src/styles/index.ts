/**
 * Style system barrel exports.
 *
 * Usage:
 *   import { StyleRegistry, appleTechPreset } from '../styles';
 *
 *   const registry = new StyleRegistry();
 *   registry.register(appleTechPreset);
 *   const preset = registry.resolve('apple-tech');
 */

export { StyleRegistry, StyleTokensSchema } from './registry';
export type { StyleTokens, StylePreset } from './registry';
export { appleTechPreset } from './apple-tech';
export { fastCodePreset } from './fast-code';
export { dataVizPreset } from './data-viz';
export { animeCozyPreset } from './anime-cozy';

import { StyleRegistry } from './registry';
import { appleTechPreset } from './apple-tech';
import { fastCodePreset } from './fast-code';
import { dataVizPreset } from './data-viz';
import { animeCozyPreset } from './anime-cozy';

/**
 * Pre-configured registry with all 4 built-in presets registered.
 */
export const defaultStyleRegistry = new StyleRegistry();
defaultStyleRegistry.register(appleTechPreset);
defaultStyleRegistry.register(fastCodePreset);
defaultStyleRegistry.register(dataVizPreset);
defaultStyleRegistry.register(animeCozyPreset);
