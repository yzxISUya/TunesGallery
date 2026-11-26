import { ShaderPreset } from './types';
import { softConeFastShader } from './softConeFastShader';
import { sonicContoursShader } from './sonicContoursShader';
import { classic5TapShader } from './classic5TapShader';

export type { ShaderPreset } from './types';
export { BASE_RELIEF_VERTEX_SHADER } from './commonVertex';
export { softConeFastShader } from './softConeFastShader';
export { sonicContoursShader } from './sonicContoursShader';
export { classic5TapShader } from './classic5TapShader';

/**
 * Extensible Bas-Relief Shader Registry.
 * To add a new shader in the future:
 * 1. Create a new ShaderPreset module in `src/shaders/` (reusing `BASE_RELIEF_VERTEX_SHADER` or custom vertex GLSL).
 * 2. Append it to `shaderPresets` below — the top-bar switcher & hot-swap pipeline will pick it up automatically.
 */
export const shaderPresets: ShaderPreset[] = [
  softConeFastShader,
  sonicContoursShader,
  classic5TapShader,
];

export const defaultShader: ShaderPreset = shaderPresets[0];
