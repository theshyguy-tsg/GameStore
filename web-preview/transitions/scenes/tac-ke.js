/** Tắc Kè: bốn mảng màu cuộn vào giữa như đuôi tắc kè, rồi cuộn ra. */
export const open = {
  nameVi: 'Cuộn màu', cover: 820, hold: 200, reveal: 800,
  box: { lift: 0.06, tilt: -5 },
  glsl: `
vec4 scene(vec2 p) {
  float l = length(p), an = atan(p.y, p.x); float far = length(vec2(HALF, .56)) + .08; float k = uR > 0. ? 1. - easeIn(uR) : easeIO(uT);
  float sw = an * .6366 + l * 3.4 - uTime * .55; float id = mod(floor(sw), 4.), f = fract(sw);
  vec3 c = id < 1. ? vec3(.80, .20, .16) : id < 2. ? vec3(.94, .66, .17) : id < 3. ? vec3(.23, .56, .28) : vec3(.17, .49, .73);
  c *= .78 + .30 * fbm(p * 7. + id * 3.); c += .10 * smoothstep(.5, 0., abs(f - .35)); float e = min(f, 1. - f) * l * 1.35; c = mix(vec3(.11, .07, .045), c, smoothstep(.006, .016, e));
  float cut = l - (1. - k) * far - .05 * sin(an * 4. + l * 9.) * (1. - k); float edge = smoothstep(.030, .024, abs(cut - .018)); c = mix(c, vec3(.93, .83, .55) * (.8 + .3 * fbm(p * 30.)), edge);
  return solid(c * (1. - .20 * dot(p, p)), smoothstep(-.012, -.006, cut));
}` };
