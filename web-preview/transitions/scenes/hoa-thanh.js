/** Họa Thánh: những nhát cọ lớn quệt màu qua lại cho tới khi kín màn hình, rồi một nhát cọ ướt lau sạch. */
export const open = {
  nameVi: 'Quệt cọ', cover: 1050, hold: 220, reveal: 850,
  box: { lift: 0.08, tilt: 6 },
  glsl: `
vec3 tone(float i) { i = mod(i, 7.); if (i < 1.) return vec3(.90, .33, .24); if (i < 2.) return vec3(.97, .72, .23); if (i < 3.) return vec3(.17, .56, .60); if (i < 4.) return vec3(.94, .52, .32); if (i < 5.) return vec3(.28, .36, .66); if (i < 6.) return vec3(.52, .70, .36); return vec3(.93, .84, .68); }
/* Một nhát cọ: v dọc theo bề rộng nét (-1..1), x dọc đường đi, head là đầu cọ */
vec4 stroke(float x, float v, float head, float s, vec3 c) {
  float hair = noise(vec2(v * 24. + s * 9., x * 1.2)), fine = noise(vec2(v * 95. + s, x * 3.)); float end = head - x + (hair - .5) * .34 + (fine - .5) * .10; float dry = smoothstep(0., .9, end);
  float a = smoothstep(0., .03, end) * smoothstep(1.04, .93, abs(v) + (noise(vec2(x * 7., s)) - .5) * .13) * smoothstep(.02, .30, hair * .8 + fine * .35 + dry * .9 - .08);
  float ridge = noise(vec2(v * 24. + s * 9. + .35, x * 1.2)) - hair; c *= .84 + .30 * hair + .10 * fine; c += ridge * vec3(.55, .50, .42); c = mix(c, tone(s + 3.), smoothstep(.58, .92, noise(vec2(v * 7. + s, x * .9))) * .42); return solid(clamp(c, 0., 1.), a);
}
vec4 scene(vec2 p) {
  vec4 c = vec4(0.); vec2 q = turn(-.13) * p; float N = 6.; float span = ASPECT + 1.3;
  c = solid(vec3(.93, .87, .74) * (.90 + .14 * noise(p * 150.)), smoothstep(.78, .96, uT));
  for (float i = 0.; i < 6.; i += 1.) { float t = sat((uT * 1.28 - i * .13) * 2.4); if (t <= 0.) continue; float dir = mod(i, 2.) < .5 ? 1. : -1.; float mid = .56 - (i + .5) / N * 1.28; float v = (q.y - mid - .018 * sin(q.x * 3. + i)) / .135; float x = q.x * dir + span * .5; c = over(stroke(x, v, easeIO(t) * (span + .5), i, tone(i)), c); }
  if (uR > 0.) { vec2 w = turn(.32) * p; float a = 0.; for (float i = 0.; i < 3.; i += 1.) { float t = sat((uR * 1.25 - i * .17) * 1.9); float dir = mod(i, 2.) < .5 ? 1. : -1.; float v = (w.y - (.50 - i * .50)) / .32; a = max(a, stroke(w.x * dir + span * .55, v, easeIO(t) * (span + .8), i + 9., vec3(1.)).a); } c *= 1. - max(a, smoothstep(.84, 1., uR)); }
  return c;
}` };
