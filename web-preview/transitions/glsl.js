/**
 * Bút vẽ dùng chung của mọi cảnh chuyển (ngôn ngữ GLSL, chạy trên card đồ họa).
 *
 * Tọa độ `p`: gốc ở giữa màn hình, trục y hướng lên, cả chiều cao màn hình là 1. `ASPECT` là rộng chia cao.
 *   uT     0 → 1  lúc che màn hình          uR     0 → 1  lúc mở ra màn mới
 *   uTime  giây trôi qua                     uTint  màu của trò (accentColor)
 *   uA uB uC      ảnh của cảnh, khai ở `textures`
 * Mỗi cảnh viết hàm `vec4 scene(vec2 p)`, trả về màu và độ đục (đã nhân sẵn: dùng `solid`, `over`).
 * Khi uT = 1 và uR = 0 cả màn hình PHẢI đục, vì đó là lúc đổi màn ở phía sau.
 */
export const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

export const LIB = `#version 300 es
precision highp float;
out vec4 outColor;
/* Ảnh không có bản thu nhỏ nên luôn đọc thẳng mức 0: vòng lặp biên dịch nhanh hơn hẳn trên Windows */
#define texture2D(t, u) textureLod(t, u, 0.)
uniform vec2 uRes; uniform float uTime, uT, uR; uniform vec3 uTint; uniform sampler2D uNoise, uA, uB, uC;
#define ASPECT (uRes.x / uRes.y)
#define HALF (ASPECT * .5)
float sat(float x) { return clamp(x, 0., 1.); }
float easeIn(float x) { return x * x * x; }
float easeOut(float x) { x = 1. - x; return 1. - x * x * x; }
float easeIO(float x) { return x * x * (3. - 2. * x); }
float back(float x) { x -= 1.; return 1. + 2.2 * x * x * x + 1.2 * x * x; }
/* Nhiễu mượt lấy từ một ảnh nhỏ, mỗi lần chỉ tốn một lần đọc */
vec2 noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2D(uNoise, (i + f + .5) / 256.).rg; }
float noise(vec2 p) { return noise2(p).r; }
float fbm(vec2 p) { return noise(p) * .52 + noise(p * 2.03 + 17.) * .27 + noise(p * 4.1 + 5.) * .14 + noise(p * 8.3 + 31.) * .07; }
float rand(vec2 c) { return texture2D(uNoise, (floor(c) + .5) / 256.).b; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec4 solid(vec3 c, float a) { return vec4(c * a, a); }
vec4 over(vec4 top, vec4 below) { return top + below * (1. - top.a); }
/* Dán một ảnh vuông tâm c, cạnh d. Ảnh nền trong đã nhân sẵn độ đục */
vec4 stamp(sampler2D t, vec2 p, float d) { vec2 u = p / d + .5; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return vec4(0.); return texture2D(t, u); }
/* Đốm sáng tròn rải rác: tàn lửa, bụi vàng */
float sparks(vec2 p, float many) { vec2 o = fract(p) - .5 - (vec2(rand(p + 3.), rand(p + 11.)) - .5) * .7; float r = rand(p + 19.); return exp(-dot(o, o) * mix(90., 260., r)) * step(1. - many, r); }
/* Màng bọt biển: các sợi trắng đan nhau */
float lace(vec2 p) { float w = noise(p + noise2(p * 1.7).rg * 1.6); float v = noise(p * 2.3 + noise2(p * 3.1 + 9.).rg * 1.3); return pow(1. - abs(2. * w - 1.), 9.) + .6 * pow(1. - abs(2. * v - 1.), 11.); }
`;
export const TAIL = `
void main() { vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y; vec4 c = scene(p); outColor = vec4(min(c.rgb, vec3(c.a)), c.a); }`;
