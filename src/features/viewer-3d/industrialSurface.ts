import { Color, Vector4 } from 'three'
import type { MeshStandardMaterial, Vector3 } from 'three'
import {
  industrialMaterials,
  type IndustrialQuality,
  type industrialFinishFor,
} from './industrialMaterials'

type Finish = NonNullable<ReturnType<typeof industrialFinishFor>>

const finishFunctions = /* glsl */ `
  varying vec3 finishPoint;
  varying float finishAxialNormal;
  uniform vec4 finishMetalFace;
  uniform vec4 finishTerminal;
  uniform float finishHasTerminal;
  uniform float finishShaftDepth;
  uniform float finishGrainMm;
  uniform float finishDisplayScale;
  uniform vec3 finishShaftColor;
  uniform vec3 finishFaceColor;
  uniform vec3 finishTerminalColor;
  uniform vec3 finishRoughness;
  uniform vec3 finishMetalness;

  float finishHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.11369, 0.13787));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float finishGrain(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mix(mix(finishHash(cell), finishHash(cell + vec3(1,0,0)), f.x),
                 mix(finishHash(cell + vec3(0,1,0)), finishHash(cell + vec3(1,1,0)), f.x), f.y);
    float b = mix(mix(finishHash(cell + vec3(0,0,1)), finishHash(cell + vec3(1,0,1)), f.x),
                 mix(finishHash(cell + vec3(0,1,1)), finishHash(cell + vec3(1,1,1)), f.x), f.y);
    float detail = 1.0 - smoothstep(0.45, 1.35, length(fwidth(p)));
    return (mix(a, b, f.z) - 0.5) * detail;
  }

  float finishCoverage(float distanceToEdge) {
    float aa = clamp(fwidth(distanceToEdge) * 0.65, 0.06, 1.4);
    return smoothstep(-aa, aa, distanceToEdge);
  }

  #ifdef FORM_FINISH_BUMP
  vec3 finishPerturb(vec3 n, float height) {
    vec3 sx = dFdx(-vViewPosition);
    vec3 sy = dFdy(-vViewPosition);
    vec3 sxt = cross(sy, n);
    vec3 syt = cross(n, sx);
    float area = dot(sx, sxt);
    vec3 gradient = dFdx(height) * sxt + dFdy(height) * syt;
    return normalize(n - sign(area) * gradient / max(abs(area), 0.000001));
  }
  #endif
`

const finishSurface = /* glsl */ `
  float radius = length(finishPoint.yz - finishMetalFace.yz);
  float metalFinish = finishCoverage(min(
    finishMetalFace.x - finishPoint.x, finishMetalFace.w - radius
  ));
  float shaftFinish = metalFinish * finishCoverage(finishShaftDepth - finishPoint.x - 0.06);
  float boxDistance = min(
    min(finishPoint.x - finishTerminal.x, finishTerminal.y - finishPoint.x),
    min(finishPoint.z - finishTerminal.z, finishPoint.y - finishTerminal.w)
  );
  float enclosureFinish = finishHasTerminal * finishCoverage(boxDistance);
  #ifndef FORM_FINISH_BUMP
    float grain = finishGrain(finishPoint / (finishGrainMm * 2.4));
  #else
    float grain = finishGrain(finishPoint / finishGrainMm);
  #endif

  float ring = mix(finishPoint.x, radius, smoothstep(0.35, 0.9, abs(finishAxialNormal)));
  float frequency = ring / 0.19;
  float machining = sin(frequency * 6.2831853) *
    (1.0 - smoothstep(0.18, 0.6, fwidth(frequency)));
  vec3 painted = mix(diffuseColor.rgb, finishTerminalColor, enclosureFinish) * (1.0 + 0.09 * grain);
  vec3 metalColor = mix(finishFaceColor, finishShaftColor, shaftFinish);
  diffuseColor.rgb = mix(painted, metalColor * (1.0 + 0.022 * machining), metalFinish);
  roughnessFactor = mix(roughnessFactor + 0.11 * grain, finishRoughness.z + 0.08 * grain, enclosureFinish);
  roughnessFactor = mix(roughnessFactor,
    mix(finishRoughness.y, finishRoughness.x, shaftFinish) + 0.024 * machining, metalFinish);
`

export function applyIndustrialSurface(
  material: MeshStandardMaterial,
  finish: Finish,
  quality: IndustrialQuality,
  modelSize: number,
  origin: Vector3,
) {
  const { shaft, machinedFace, enclosure } = industrialMaterials
  material.color.set(finish.paint.color)
  material.metalness = finish.paint.metalness
  material.roughness = finish.paint.roughness
  material.customProgramCacheKey = () => 'form-industrial-' + quality
  material.onBeforeCompile = (shader) => {
    if (quality === 'balanced')
      shader.defines = { ...shader.defines, FORM_FINISH_BUMP: 1 }
    shader.uniforms.finishOrigin = { value: origin }
    shader.uniforms.finishMetalFace = { value: new Vector4(...finish.metal) }
    shader.uniforms.finishTerminal = {
      value: new Vector4(...(finish.terminal ?? [0, 0, 0, 0])),
    }
    shader.uniforms.finishHasTerminal = {
      value: Number(Boolean(finish.terminal)),
    }
    shader.uniforms.finishShaftDepth = { value: finish.shaftDepth }
    shader.uniforms.finishGrainMm = { value: finish.paint.grainMm }
    shader.uniforms.finishDisplayScale = { value: 4 / modelSize }
    shader.uniforms.finishShaftColor = { value: new Color(shaft.color) }
    shader.uniforms.finishFaceColor = { value: new Color(machinedFace.color) }
    shader.uniforms.finishTerminalColor = { value: new Color(enclosure.color) }
    shader.uniforms.finishRoughness = {
      value: [shaft.roughness, machinedFace.roughness, enclosure.roughness],
    }
    shader.uniforms.finishMetalness = {
      value: [shaft.metalness, machinedFace.metalness, enclosure.metalness],
    }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 finishOrigin;\nvarying vec3 finishPoint;\nvarying float finishAxialNormal;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfinishPoint = (position - finishOrigin) * 1000.0;\nfinishAxialNormal = normal.x;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_pars_fragment>',
        '#include <roughnessmap_pars_fragment>\n' + finishFunctions,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n' + finishSurface,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix(mix(metalnessFactor, finishMetalness.z, enclosureFinish), mix(finishMetalness.y, finishMetalness.x, shaftFinish), metalFinish);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      #ifdef FORM_FINISH_BUMP
        float paintRelief = mix(0.000052, 0.000016, enclosureFinish);
        float heightMetres = mix(grain * paintRelief, machining * 0.000002, metalFinish);
        normal = finishPerturb(normal, finishDisplayScale * heightMetres);
      #endif`,
      )
  }
}
