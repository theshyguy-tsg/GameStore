# Ba phong cách cho thuyền trưởng (mẫu: Vỏ Sắt, Bart)

Ảnh mẫu ở thư mục này được dựng bằng code từ hai bản vẽ Bart đã có trong dự án (bản tranh sơn cũ và bản anime hiện tại), để chọn hướng. Bản dùng thật cần vẽ lại theo câu lệnh dưới đây.

## Phần chung, dán vào đầu mọi câu lệnh
Half-body portrait, waist up, three-quarter view facing right, head at the same height in every portrait (top of hat 8% from the top edge), single character, centered, square 1024x1024, no text, no frame, no logo, plain solid #FF00FF background, nothing pink or magenta on the character. Original pirate captain, not based on any existing franchise.
Character: "Iron Hull" Bart, burly pirate captain about 45, tanned scarred face, thick black beard in three braids with brass rings, dark bandana, riveted steel shoulder armour made from ship plating with a cracked glowing dent, anchor-marked round shield on his back, worn navy coat with brass trim, wide leather bandolier. Confident, stubborn, protective.

## 1. Sơn dầu quán rượu
Hand-painted fantasy tavern card art, thick visible brush strokes, chunky readable shapes, slightly exaggerated proportions, warm lantern key light from the upper left, thin cool moonlight rim on the right, rich walnut brown, antique brass and deep navy palette, soft edges in shadow and crisp edges on the face, no black outlines, no anime features.

## 2. Mực và màu nước
Antique nautical book illustration, brown-black ink linework with varied line weight, fine hand-drawn hatching in the shadows, muted transparent watercolor washes, aged paper feel, restrained palette of sepia, slate blue, ochre and dull brass, light from the upper left, detailed face, no gradients, no glow, no anime features.

## 3. Anime sơn khối
Semi-realistic anime portrait, clean dark brown outlines, mature face proportions, normal-sized eyes, painted form shading with three clear value steps instead of flat cel shading, warm key light from the upper left, teal rim light on the right, slightly desaturated colors, natural expression with a closed or half smile.

## Giữ cả bộ đồng nhất
Đính kèm ảnh Bart đã duyệt làm ảnh mẫu phong cách cho mọi nhân vật sau, chỉ thay đoạn "Character". Không đổi hướng sáng, cỡ đầu, góc nhìn và bảng màu. Mỗi người một màu chủ và một món đồ gợi kỹ năng.

---

# Vòng hai: hai phong cách mới (2026-12-24)
Người dùng thấy mẫu 1 và 2 trùng nhau vì dùng chung một bản vẽ, nên bỏ mẫu "Mực và màu nước" và thêm hai mẫu dựng mới hoàn toàn bằng code, không dùng AI tạo ảnh.

- **A. Quân cờ gỗ** (`bart_quan_co_go.webp`): khối 3D, `OUT=<thư mục> SPP=220 node tools/render3d/build.mjs captains iron_bart`. Hình ở `tools/render3d/captains.mjs`.
- **B. Áp phích khắc gỗ** (`bart_khac_go.webp`): `python tools/fx/captain_print.py <file.png>`. Bốn màu mực: xanh đen, kem, đỏ son, vàng nghệ.
- So sánh bốn hướng: `bon_phong_cach.webp`.
