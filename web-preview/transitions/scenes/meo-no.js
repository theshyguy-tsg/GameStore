/** Mèo Nổ: tia lửa chạy hết ngòi, bom nổ lửa phủ kín màn hình, rồi một dấu chân mèo mở ra giữa khói. */
export const open = {
  nameVi: 'Nổ dấu chân', cover: 900, hold: 220, reveal: 950,
  box: { lift: 0.03, tilt: 9 },
  glsl: `
float paw(vec2 p, float k) { /* âm là ở trong dấu chân */
  p /= k; float d = length((p + vec2(0., .10)) * vec2(1., 1.18)) - .235; d = min(d, length((p + vec2(.13, .215)) * vec2(1.1, 1.25)) - .115); d = min(d, length((p + vec2(-.13, .215)) * vec2(1.1, 1.25)) - .115);
  vec2 q = vec2(abs(p.x), p.y); d = min(d, length((turn(.22) * (q - vec2(.115, .285))) * vec2(1.25, .95)) - .108); d = min(d, length((turn(.62) * (q - vec2(.300, .130))) * vec2(1.25, .95)) - .098); return d * k;
}
vec3 fire(float h) { return mix(mix(vec3(.10, .012, .008), vec3(.78, .13, .025), smoothstep(.12, .45, h)), mix(vec3(1., .55, .10), vec3(1., .97, .78), smoothstep(.72, 1., h)), smoothstep(.42, .74, h)); }
vec4 scene(vec2 p) {
  float l = length(p - vec2(0., .06)), an = atan(p.y - .06, p.x); vec2 dir = vec2(cos(an), sin(an));
  float boom = sat((uT - .34) / .66); float R = mix(.0, HALF + .85, easeOut(boom) * .55 + boom * .45);
  float n = fbm(dir * 2.6 + vec2(l * 3.2 - uTime * 2.6, uTime * .5)), n2 = fbm(p * 7. + vec2(0., -uTime * 1.6));
  float lump = l + (n - .5) * .42 * (.35 + boom) + (n2 - .5) * .12; float a = smoothstep(R, R - .035, lump) * step(.001, boom); float heat = sat(1.10 - (R - lump) * mix(1.1, .62, boom) + (n2 - .5) * .9) * (1. - .55 * smoothstep(.72, 1., uT));
  vec3 smoke = mix(vec3(.055, .025, .025), vec3(.30, .095, .070), n2 * .9 + n * .4 - .2); float cool = smoothstep(.55, 1., uT); vec3 c = mix(fire(heat), smoke + fire(heat * .72) * .42, cool);
  c += vec3(1., .50, .14) * (sparks(p * 15. + vec2(0., -uTime * 3.4), .30) + .6 * sparks(p * 27. + vec2(4., -uTime * 6.), .30));
  c = mix(c, vec3(1., .95, .80), exp(-boom * 9.) * step(.001, boom));
  if (uR > 0.) {
    float k = .02 + easeOut(sat(uR / .30)) * .82 + easeIn(sat((uR - .30) / .70)) * 7.5; float d = paw(p, k) + (noise(p * 24. + uTime) - .5) * .012; float in_ = smoothstep(.004, -.004, d); float glow = exp(-max(d, 0.) * 26.) * (1. - smoothstep(.4, .9, uR));
    c += vec3(1., .55, .16) * glow + vec3(1., .9, .6) * exp(-abs(d) * 170.) * (1. - smoothstep(.5, .9, uR)); return solid(c, (1. - in_) * (1. - smoothstep(.86, 1., uR)));
  }
  /* Ngòi cháy: tia lửa chạy từ góc vào giữa */
  float s = sat(uT / .34); vec2 at = mix(vec2(HALF * .92, .46), vec2(.06, .10), easeIO(s)) + vec2(.0, .07 * sin(s * 7.)); vec2 o = p - at; float lit = step(uT, .345); float ray = pow(sat(noise(vec2(atan(o.y, o.x) * 5., uTime * 26.)) * 1.5 - .3), 2.);
  float sp = lit * (exp(-dot(o, o) * 2600.) * 1.4 + ray * exp(-length(o) * 26.) * 1.3); float dim = .55 * smoothstep(0., .3, uT) * lit; vec4 f = solid(vec3(.04, .01, .01), dim); f = over(solid(vec3(1., .80, .36), sat(sp)), f);
  return over(solid(c, a), f);
}` };
