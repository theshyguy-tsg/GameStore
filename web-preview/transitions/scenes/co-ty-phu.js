/** Cờ Tỷ Phú: mưa xu vàng xoay tít xếp kín màn hình trên nền nỉ xanh, rồi cả đống xu đổ xuống. */
import { Assets } from '../../assets-registry.js?v=20270131w';

export const open = {
  nameVi: 'Mưa xu vàng', cover: 1000, hold: 240, reveal: 900,
  box: { lift: 0.10, tilt: 7 },
  textures: { uA: Assets.url('platform/hub/currencies/currency_gold_coin.webp') },
  glsl: `
vec4 scene(vec2 p) {
  float s = .150; vec4 c = vec4(0.); vec2 q = p / s;
  float seen = sat((uT * 1.6 - .62 - .30 * (.5 - p.y)) * 5.); float fall0 = easeIn(sat(uR * 1.35 - .08)) * 1.5; float base = step(p.y, .52 - fall0 * 1.05 + .03 * noise(vec2(p.x * 9., 3.)));
  vec3 felt = vec3(.030, .20, .115) * (.75 + .5 * noise(p * 130.)) * (1. - .3 * length(p)); c = solid(felt, seen * base);
  for (float layer = 0.; layer < 2.; layer += 1.) for (float j = -1.; j <= 1.; j += 1.) for (float i = -1.; i <= 1.; i += 1.) {
    vec2 g = q + layer * vec2(.5, .43); float colFall = 0.;
    float col = floor(g.x) + i; float r = rand(vec2(col + 70., layer * 9. + 5.)); colFall = easeIn(sat(uR * 1.5 - r * .38)) * 12.;
    float row = floor((g.y + colFall) / .86) + j; vec2 id = vec2(col, row); float r2 = rand(id + 80. + layer * 31.); if (uR > 0. && (row + .5) * .86 * s > .62) continue; /* đợt cuối: không có xu mới rơi tiếp */
    vec2 at = vec2(col + .5 + .5 * mod(row, 2.) - .25, (row + .5) * .86 - colFall) - layer * vec2(.5, .43);
    float land = sat((uT * 1.55 - .08 - .40 * r2 - layer * .10 - .28 * (at.y * s + .5)) * 3.4); if (land <= 0.) continue;
    vec2 o = q - at - vec2(0., (1. - easeOut(land)) * 5.); float spin = (1. - easeOut(land)) * 11. + uR * 9. * (r2 - .3) + .22 * sin(uTime * 2. + r2 * 6.); float w = max(abs(cos(spin)), .10);
    vec2 u = vec2(o.x / w, o.y) / (.66 + .10 * r2); float l = length(u); if (l > 1.) continue;
    vec4 k = texture2D(uA, u * .5 + .5); k.rgb *= .78 + .34 * r2 + .30 * (1. - w); float glint = exp(-pow((u.x + u.y) * 1.6 - fract(uTime * .45 + r2) * 7. + 3., 2.) * 3.); k.rgb += vec3(1., .92, .62) * glint * .38 * k.a;
    vec2 sh = (q - at - vec2(.10, -.12) - vec2(0., (1. - easeOut(land)) * 5.)) / .74; c = over(solid(vec3(.02, .05, .02), .40 * smoothstep(1., .75, length(sh)) * step(.98, land)), c);
    c = over(k, c);
  }
  return c;
}` };
