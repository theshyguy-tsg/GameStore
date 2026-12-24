/** Cờ Caro: bàn gỗ kẻ ô lật lên từng ô theo đường chéo, quân X vàng và O ngọc hiện ra, rồi các ô lật đi. */
import { Assets } from '../../assets-registry.js?v=20270127a';

export const open = {
  nameVi: 'Lật bàn cờ', cover: 950, hold: 300, reveal: 850,
  box: { lift: 0.05, tilt: -3 },
  textures: { uA: Assets.url('platform/hub/hub_walnut_grain_h.webp') },
  glsl: `
vec4 scene(vec2 p) {
  float s = .165; vec2 q = p / s + .5; vec2 id = floor(q), o = fract(q) - .5; float r = rand(id + 100.);
  float k = (id.x * s + HALF + (.5 - id.y * s)) / (ASPECT + 1.); float up = sat((uT * 1.7 - k * .95) * 3.4), off = sat((uR * 1.7 - k * .95) * 3.4);
  float a = up < 1. ? (1. - easeOut(up)) * 1.5708 : easeIn(off) * 1.5708; float w = cos(a); if (up <= 0. || w < .02) return vec4(0.);
  float x = o.x / w; if (abs(x) > .5) return solid(vec3(.02, .01, .005), .45 * (1. - off) * up);
  vec2 g = vec2(x, o.y); vec3 c = texture2D(uA, fract(vec2((p.x + g.x * .0) * .8 + r * .13, p.y * 1.1 + r * .31))).rgb * vec3(1.45, 1.15, .86); c *= .84 + .30 * r;
  float e = .5 - max(abs(g.x), abs(g.y)); c = mix(vec3(.10, .045, .018), c, smoothstep(.012, .030, e)); c += vec3(.95, .70, .32) * smoothstep(.016, .004, abs(e - .034)) * .42;
  float draw_ = sat((uTime - k * .62 - .46) * 3.2); float m = rand(id + 7.);
  if (m > .42 && draw_ > 0.) {
    float d; vec3 tone, lite; if (m > .72) { vec2 t = turn(.7854) * g; float len = .27 * easeOut(draw_); d = min(max(abs(t.x) - .045, abs(t.y) - len), max(abs(t.y) - .045, abs(t.x) - len)); tone = vec3(.72, .48, .15); lite = vec3(1., .86, .50); }
    else { float an = fract(atan(g.x, g.y) / 6.2832 + .5); d = max(abs(length(g) - .205) - .045, (an - easeOut(draw_)) * .6); tone = vec3(.06, .36, .25); lite = vec3(.45, .92, .68); }
    float sh = smoothstep(.03, -.02, d - .012 + (g.x - g.y) * .0); c *= 1. - .45 * sh; float hi = sat(.5 + (g.y - g.x) * 1.1 + .25 * noise(g * 30.)); c = mix(c, mix(tone, lite, hi * smoothstep(0., -.035, d) + .10), smoothstep(.006, -.006, d));
  }
  c *= .48 + .62 * w; c += vec3(1., .85, .55) * pow(1. - w, 3.) * .18; return solid(c * (1. - .22 * dot(p, p)), 1.);
}` };
