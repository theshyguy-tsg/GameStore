/**
 * Tranh nhỏ cho các hộp hỏi (choices trong features/page-kit.js), sơn tay bằng paint.glsl.
 *   node tools/render3d/build.mjs choice [tên...]   ghi vào web-preview/assets/platform/hub/choices/
 */
const P = (z = 0) => `vec3 o = p - vec3(0, 0, ${z.toFixed(2)}), q;`;
export const CHOICE = {
  // Ghế thuyền trưởng còn để mũ giữ chỗ
  seat: { w: 256, h: 256, code: `${P(0)} o = rx(ry(rx(o - vec3(0, .04, 0), 20.) / .9, 30.), 0.); vec3 a = vec3(abs(o.x), o.yz);
    U(h, box(o - vec3(0, -.24, 0), vec3(.44, .055, .36), .03), OAK, o); U(h, box(o - vec3(0, -.15, .02), vec3(.37, .06, .29), .055), RED, o); U(h, cap(vec3(a.x, o.y, abs(o.z)), vec3(.36, -.28, .28), vec3(.41, -.88, .33), .055), OAK, o.yxz); U(h, cap(vec3(a.x, o.y, abs(o.z)), vec3(.385, -.62, .02), vec3(.385, -.62, .28), .032), OAK, o.zyx); U(h, cap(a, vec3(0, -.62, .30), vec3(.38, -.62, .30), .032), OAK, o);
    U(h, cap(a, vec3(.40, -.24, -.32), vec3(.40, .66, -.40), .058), OAK, o.yxz); U(h, sph(a - vec3(.40, .76, -.41), .085), RGOLD, o); { float top = .56 + .12 * cos(o.x * 3.6); U(h, max(box(o - vec3(0, .50, -.385), vec3(.37, .24, .04), .02), o.y - top) * .8, OAK, o); U(h, ext(star2(o.xy - vec2(0, .52), 4., .13, .045), o.z + .335, .02, .01), RGOLD, o); }
    for (int i = 0; i < 3; i++) { float x = (float(i) - 1.) * .2; U(h, box(o - vec3(x, .04, -.355), vec3(.045, .28, .022), .015), OAK, o.yxz); } U(h, cap(a, vec3(.42, .16, -.34), vec3(.44, .14, .30), .05), OAK, o.zyx); U(h, cap(a, vec3(.42, -.22, .28), vec3(.44, .14, .28), .04), OAK, o.yxz);
    q = rz(o - vec3(0, .05, .06), 7.); float r = length(q.xz); { float br = .035 + .16 * smoothstep(.16, .42, r) * (.62 + .38 * cos(3. * atan(q.x, q.z))); U(h, max(abs(q.y + .08 - br) - .024, r - .39) * .6, NAVY, q); U(h, max(abs(q.y + .08 - br) - .034, abs(r - .385) - .022) * .6, RGOLD, q); } U(h, ell(q - vec3(0, .03, 0), vec3(.22, .20, .21)) * .9, NAVY, q); U(h, ext(abs(length(q.xz) - .215) - .018, q.y + .015, .03, .01), RGOLD, q); U(h, ell(q - vec3(.0, .07, .26), vec3(.05, .05, .03)), RED, q);` },
  // Cửa khoang mở ra boong đêm
  door: { w: 256, h: 256, code: `${P(0)} o.xy -= vec2(.10, 0); float arch = max(abs(o.x) - .46, o.y > .34 ? length(o.xy - vec2(0, .34)) - .46 : -.80 - o.y);
    U(h, ext(max(abs(arch - .05) - .075, -.84 - o.y), o.z + .02, .13, .03), OAK, o.yxz); U(h, ext(arch, o.z + .16, .02, .01), NAVY, o); U(h, ext(length(o.xy - vec2(.16, .40)) - .125, o.z + .13, .015, .01), WHITE, o); { float w = o.y + .30 + .035 * sin(o.x * 15.); U(h, ext(max(arch, w), o.z + .125, .015, .01) * .8, SAPH, o); U(h, ext(max(arch, w + .17 + .02 * sin(o.x * 21. + 1.)), o.z + .10, .015, .01) * .8, ENAMEL, o); }
    U(h, box(o - vec3(0, -.86, .06), vec3(.62, .06, .22), .02), OAK, o); { vec2 k = vec2(abs(o.x), o.y); float t = floor(atan(o.y - .34, o.x) / .6 + .5) * .6; if (o.y > .34) U(h, sph(o - vec3(cos(t) * .515, .34 + sin(t) * .515, .12), .035), BRASS, o); else { float y = floor(o.y / .3 + .5) * .3; if (y > -.75) U(h, sph(vec3(k.x - .515, o.y - y, o.z - .12), .035), BRASS, o); } }
    vec3 b = o - vec3(-.45, 0, .10); b = ry(b, -52.); b.x -= .44; float da = max(abs(b.x) - .44, b.y > .34 ? length(b.xy - vec2(0, .34)) - .44 : -.79 - b.y); U(h, ext(da, b.z, .045, .015), OAK, b.yxz); { float i = clamp(floor(b.x / .22 + .5), -1., 1.) * .22; U(h, max(ext(abs(b.x - i - .11) - .012, abs(b.z) - .05, .01, .004), da), DARK, b); }
    { vec3 c = b; c.y = abs(b.y + .10) - .38; U(h, box(c, vec3(.42, .055, .065), .015), IRON, c); float i = floor(c.x / .2 + .5) * .2; if (abs(i) < .39) U(h, sph(vec3(c.x - i, c.y, abs(c.z) - .065), .026), BRASS, c); } U(h, torz(vec3(b.xy, abs(b.z)) - vec3(.30, -.10, .08), .075, .024), RGOLD, b); U(h, sph(vec3(b.xy, abs(b.z)) - vec3(.30, -.02, .07), .035), RGOLD, b);` },
};

