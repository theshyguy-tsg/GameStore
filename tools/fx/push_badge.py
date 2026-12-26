"""Hình nhỏ của thông báo trên Android: hệ điều hành chỉ lấy phần đục và tô một màu, nên phải là hình trắng nền trong suốt.
  python tools/fx/push_badge.py"""
from PIL import Image, ImageDraw
n = 96 * 4
im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
w = (255, 255, 255, 255)
d.rounded_rectangle([n * .13, n * .25, n * .87, n * .93], n * .15, fill=w)          # thân xúc xắc
d.polygon([(n * .27, n * .20), (n * .27, n * .04), (n * .39, n * .12), (n * .5, n * .01), (n * .61, n * .12), (n * .73, n * .04), (n * .73, n * .20)], fill=w)  # vương miện
for x, y in ((.33, .44), (.67, .44), (.5, .59), (.33, .74), (.67, .74)): d.ellipse([n * (x - .072), n * (y - .072), n * (x + .072), n * (y + .072)], fill=(0, 0, 0, 0))
im.resize((96, 96), Image.LANCZOS).save('web-preview/assets/platform/brand/icon_push_badge.png', optimize=True)
