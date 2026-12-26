/** Cảnh mặc định, dùng cho trò chưa có cảnh riêng: vòng đồng của Tụ Bàn khép lại trên nền màu của trò. Chép file này để làm cảnh mới. */
export const open = {
  nameVi: 'Vòng đồng', cover: 800, hold: 180, reveal: 800,
  box: { lift: 0.06, tilt: -4 },
  glsl: `
vec4 scene(vec2 p) {
  vec2 m = p - vec2(0., .06); float l = length(m), an = atan(m.y, m.x); float far = length(vec2(HALF, .56)) + .08;
  float R = uR > 0. ? easeIn(uR) * far : (1. - easeIO(uT)) * far; float d = l - R;
  float ray = .5 + .5 * sin(an * 14. + uTime * .9); vec3 c = mix(uTint * .13, uTint * .46, exp(-l * 2.1) * (.7 + .3 * ray)) + .012; c *= .86 + .26 * fbm(p * 5. + uTime * .1); c += (uTint * .8 + .15) * sparks(p * 13. + vec2(0., -uTime * 1.2), .28);
  float ring = smoothstep(.046, .042, abs(d - .03)); float notch = smoothstep(.40, .46, abs(fract(an * 11.4592 + .5 * uTime) - .5)); vec3 brass = mix(vec3(.30, .19, .07), vec3(1., .82, .46), sat(.5 + .42 * sin(an * 3. + 1.) + (.03 - abs(d - .03)) * 9. - notch * .3)); c = mix(c, brass, ring * step(.002, R));
  return solid(c, smoothstep(-.016, -.010, d));
}` };
