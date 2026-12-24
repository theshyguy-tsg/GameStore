/** Bắn Tàu: màn ra-đa quét một vòng phủ kín màn hình, bắt được mục tiêu, vòng quét thứ hai mở ra trang game. */
export const open = {
  nameVi: 'Vòng quét ra-đa', cover: 950, hold: 360, reveal: 850,
  box: { lift: 0.04, tilt: 3 },
  glsl: `
vec3 panel(vec2 p, float beam) {
  float l = length(p); vec3 c = mix(vec3(.030, .115, .165), vec3(.010, .040, .070), smoothstep(0., .9, l)); c *= .88 + .22 * noise(p * vec2(90., 90.));
  vec2 g = abs(fract(p * 10. + .5) - .5) / 10.; c += vec3(.16, .42, .52) * smoothstep(.0016, 0., min(g.x, g.y)) * .32;
  float ring = abs(fract(l * 6. + .5) - .5) / 6.; c += vec3(.30, .78, .86) * smoothstep(.0022, 0., ring) * .55; c += vec3(.30, .78, .86) * smoothstep(.0015, 0., min(abs(p.x), abs(p.y))) * .45;
  float an = atan(p.y, p.x) / 6.2832, tick = abs(fract(an * 72.) - .5); c += vec3(.5, .9, .95) * smoothstep(.40, .46, tick) * smoothstep(.012, .008, abs(l - .455)) * .7;
  c += vec3(.20, .78, .74) * beam * (.35 + .65 * noise(vec2(l * 40., an * 60.)));
  /* Mục tiêu nháy sáng sau khi tia quét qua */
  for (float i = 0.; i < 6.; i += 1.) { float r = .20 + .42 * rand(vec2(i, 21.)), t = 6.2832 * rand(vec2(i, 33.)); vec2 b = p - r * vec2(cos(t) * min(ASPECT, 1.5) * .95, sin(t)); float pulse = fract(uTime * 1.1 + i * .37); c += vec3(1., .60, .22) * (exp(-dot(b, b) * 5200.) + smoothstep(.0022, 0., abs(length(b) - pulse * .055)) * (1. - pulse)); }
  return c * (1. - .35 * smoothstep(.4, 1.1, l));
}
vec4 scene(vec2 p) {
  float an = fract(.25 - atan(p.y, p.x) / 6.2832); /* 0 ở đỉnh, theo chiều kim đồng hồ */
  float cur = uR > 0. ? easeIO(uR) * 1.12 : easeIO(uT) * 1.12; float past = cur - an;
  float beam = past > 0. ? exp(-past * 9.) : 0.; float idle = uR > 0. || uT < 1. ? 0. : exp(-fract(uTime * .55 - an) * 7.);
  float edge = smoothstep(.0, .0035, past); float line = exp(-abs(past) * length(p) * 520.) * (1. - smoothstep(1.02, 1.12, cur));
  vec3 c = panel(p, uR > 0. ? 0. : max(beam, idle)); float a = uR > 0. ? 1. - edge : edge;
  float wake = uR > 0. ? beam * edge * .55 : 0.; vec4 o = solid(c, a); o = over(o, solid(vec3(.25, .85, .80), wake)); o.rgb += vec3(.75, 1., .96) * line; o.a = max(o.a, line); return o;
}` };
