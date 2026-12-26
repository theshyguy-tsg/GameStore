/** Cờ Caro: trang vở ô ly lật lên từng ô theo đường chéo, bút đỏ viết X, bút xanh viết O, rồi các ô lật đi. */

export const open = {
  nameVi: 'Lật bàn cờ', cover: 950, hold: 300, reveal: 850,
  box: { lift: 0.05, tilt: -3 },
  glsl: `
vec4 scene(vec2 p) {
  float s = .165; vec2 q = p / s + .5; vec2 id = floor(q), o = fract(q) - .5; float r = rand(id + 100.);
  float k = (id.x * s + HALF + (.5 - id.y * s)) / (ASPECT + 1.); float up = sat((uT * 1.7 - k * .95) * 3.4), off = sat((uR * 1.7 - k * .95) * 3.4);
  float a = up < 1. ? (1. - easeOut(up)) * 1.5708 : easeIn(off) * 1.5708; float w = cos(a); if (up <= 0. || w < .02) return vec4(0.);
  float x = o.x / w; if (abs(x) > .5) return solid(vec3(.02, .01, .005), .45 * (1. - off) * up);
  vec2 g = vec2(x, o.y); vec3 c = vec3(.945, .905, .80) * (.95 + .06 * r) + .02 * noise(p * 60.); vec2 f = abs(fract(g * 4. + .5) - .5) / 4.; c = mix(c, vec3(.40, .58, .80), .20 * smoothstep(.006, .002, min(f.x, f.y)));
  float e = .5 - max(abs(g.x), abs(g.y)); c = mix(vec3(.30, .48, .74), c, smoothstep(.004, .012, e));
  float draw_ = sat((uTime - k * .62 - .46) * 3.2); float m = rand(id + 7.);
  if (m > .42 && draw_ > 0.) {
    float d; vec3 tone, lite; if (m > .72) { vec2 t = turn(.7854) * g; float len = .27 * easeOut(draw_); d = min(max(abs(t.x) - .045, abs(t.y) - len), max(abs(t.y) - .045, abs(t.x) - len)); tone = vec3(.70, .15, .13); lite = vec3(.80, .22, .19); }
    else { float an = fract(atan(g.x, g.y) / 6.2832 + .5); d = max(abs(length(g) - .205) - .045, (an - easeOut(draw_)) * .6); tone = vec3(.10, .27, .56); lite = vec3(.17, .37, .68); }
    float sh = smoothstep(.03, -.02, d - .012 + (g.x - g.y) * .0); c *= 1. - .06 * sh; float hi = sat(.5 + (g.y - g.x) * 1.1 + .25 * noise(g * 30.)); c = mix(c, mix(tone, lite, hi * smoothstep(0., -.035, d) + .10), smoothstep(.006, -.006, d));
  }
  c *= .48 + .62 * w; c += vec3(1., .85, .55) * pow(1. - w, 3.) * .18; return solid(c * (1. - .22 * dot(p, p)), 1.);
}` };
