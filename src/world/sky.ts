import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { noiseGLSL } from './glsl';
import { palette } from './palette';

/**
 * One shader paints the whole sky: gradient, stars, clouds and the moon.
 * `uDay` turns the moon into the rising sun.
 */
export function createSky() {
  const uniforms = {
    uTime: { value: 0 },
    uReveal: { value: 1 },
    uDay: { value: 0 },
    uDiscPosition: { value: new Vector3(20, 60, -400) },
    uDiscSize: { value: 0.16 },
    /** Lowers the horizon, for scenes where the camera looks down. */
    uHorizon: { value: 0 },
    uMoon: { value: new Color(palette.moonBright) },
  };

  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uReveal, uDay, uDiscSize, uHorizon;
      uniform vec3 uDiscPosition, uMoon;
      varying vec3 vWorld;
      ${noiseGLSL}

      vec3 ramp(float h, vec3 a, vec3 b, vec3 c, vec3 d) {
        vec3 colour = mix(a, b, smoothstep(-0.02, 0.10, h));
        colour = mix(colour, c, smoothstep(0.08, 0.27, h));
        return mix(colour, d, smoothstep(0.24, 0.62, h));
      }

      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        float h = dir.y - uHorizon;

        vec3 night = ramp(h, vec3(0.016, 0.132, 0.118), vec3(0.0062, 0.054, 0.053), vec3(0.0022, 0.0175, 0.020), vec3(0.0009, 0.0062, 0.0085));
        vec3 dawn = ramp(h, vec3(1.0, 0.56, 0.25), vec3(0.96, 0.36, 0.20), vec3(0.72, 0.42, 0.38), vec3(0.24, 0.46, 0.52));

        // Local coordinates on the moon's disc: length(p) == 1 at the rim.
        vec3 m = normalize(uDiscPosition - cameraPosition);
        vec3 right = normalize(cross(m, vec3(0.0, 1.0, 0.0)));
        vec3 up = cross(right, m);
        vec2 p = vec2(dot(dir, right), dot(dir, up)) / sin(uDiscSize);
        float facing = step(0.0, dot(dir, m));
        float r = length(p);
        float disc = facing * (1.0 - smoothstep(0.988, 1.004, r));

        // Stars live on a grid wrapped around the sky.
        vec2 grid = vec2(atan(dir.x, -dir.z), asin(clamp(dir.y, -1.0, 1.0))) * 64.0;
        vec2 cell = floor(grid);
        float seed = hash21(cell);
        vec2 at = vec2(fract(seed * 57.3), fract(seed * 91.7)) * 0.7 + 0.15;
        float size = mix(0.028, 0.085, pow(fract(seed * 23.1), 6.0));
        float star = step(0.80, seed) * smoothstep(size, 0.0, length(fract(grid) - at));
        star *= 0.65 + 0.35 * sin(uTime * (0.6 + fract(seed * 7.7) * 1.8) + seed * 40.0);
        star *= smoothstep(0.02, 0.22, h) * (1.0 - smoothstep(1.7, 1.0, r) * facing);

        // The moon: soft seas, a little shading towards the rim.
        float seas = fbm(p * 1.55 + vec2(5.3, 2.4));
        float pits = fbm(p * 7.0 - 1.7);
        vec3 moon = mix(uMoon * 0.80, uMoon * vec3(0.36, 0.50, 0.54), smoothstep(0.40, 0.62, seas));
        moon *= 0.80 + 0.40 * pits;
        moon *= 1.0 - 0.20 * pow(min(r, 1.0), 4.0);

        vec3 sun = vec3(1.10, 0.66, 0.24);
        vec3 body = mix(moon, sun, uDay);

        float outside = max(r - 1.0, 0.0);
        vec3 glowNight = vec3(0.16, 0.36, 0.38) * (0.30 * exp(-outside * 3.4) + 0.10 * exp(-outside * 0.8));
        vec3 glowDawn = vec3(1.0, 0.62, 0.26) * (0.24 * exp(-outside * 2.2) + 0.14 * exp(-outside * 0.5));
        vec3 glow = mix(glowNight, glowDawn, uDay) * facing;

        // Long, flat clouds that cross in front of the disc.
        vec2 drift = vec2(dir.x * 5.5 + uTime * 0.006, h * 26.0);
        float cloud = fbm(drift + fbm(drift * 0.7) * 1.1);
        float band = smoothstep(0.02, 0.07, h) * (1.0 - smoothstep(0.13, 0.30, h));
        cloud = smoothstep(0.56, 0.86, cloud) * band;
        float lit = exp(-max(r - 0.6, 0.0) * 0.9);
        vec3 cloudNight = mix(vec3(0.004, 0.032, 0.033), vec3(0.085, 0.19, 0.20), lit * 0.8);
        vec3 cloudDawn = mix(vec3(0.82, 0.30, 0.24), vec3(1.10, 0.74, 0.46), lit);
        vec3 clouds = mix(cloudNight, cloudDawn, uDay);

        vec3 sky = mix(night, dawn, uDay);
        sky += star * vec3(0.72, 0.92, 0.95) * (1.0 - uDay) * uReveal;
        sky += glow * uReveal;
        sky = mix(sky, body * uReveal, disc);
        sky = mix(sky, clouds, cloud * mix(0.72, 0.62, uDay) * mix(0.4, 1.0, uReveal));

        gl_FragColor = vec4(sky * mix(0.0, 1.0, smoothstep(0.0, 0.85, uReveal)), 1.0);
      }
    `,
  });

  const mesh = new Mesh(new SphereGeometry(600, 48, 24), material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
