# Prompt tạo ảnh lá thuyền trưởng

Đi kèm [REQUEST.md](REQUEST.md). Dùng được với ChatGPT, Gemini hoặc công cụ tạo ảnh khác.

## Cách dùng

1. Mở một cuộc trò chuyện mới cho mỗi phong cách. Đính kèm ảnh mẫu của phong cách đó.
2. Tạo Vỏ Sắt (Bart) trước. Khi Bart đã được duyệt, đính kèm ảnh Bart cùng ảnh mẫu ở **mọi** lượt sau để giữ nét vẽ.
3. Mỗi nhân vật phong cách 1: dán **Khối A**, **Khối tách nền**, rồi đoạn `CHARACTER`.
4. Mỗi nhân vật phong cách 2: đính kèm thêm bản phong cách 1 của chính người đó. Dán **Khối B**, **Khối tách nền**, đoạn `CHARACTER`, rồi `GOTHIC SKIN DETAILS`.
5. Mỗi lượt chỉ tạo một người. Dán lại đủ khối, đừng trông vào việc AI nhớ lượt trước.

## Khối A: phong cách 1, mặc định

```text
MASTER ART STYLE - CLASSIC MEDIEVAL FANTASY

Create a highly detailed classic medieval fantasy character illustration for a vintage collectible trading card game. Match the rendering quality, brushwork, face detail and lighting of the attached reference card.

ART DIRECTION:
- Traditional medieval fantasy illustration.
- Semi-realistic painterly oil painting combined with subtle antique engraving techniques.
- Rich hand-painted textures, visible brush strokes and fine etched details.
- Aged parchment-inspired color palette: warm sepia, dark brown, muted bronze, antique gold, charcoal and dusty beige.
- Cinematic but soft warm lighting, key light from the upper left.
- Realistic anatomy, expressive facial features, detailed clothing, aged leather, worn metal armor and historically inspired accessories.
- Subtle canvas grain, weathered paper texture and antique illustration atmosphere.
- Rich details without looking overly polished, plastic or digitally futuristic.

CHARACTER COMPOSITION:
- One character only, a sea captain.
- Waist-up portrait, three-quarter body angle, centered and clearly visible.
- Top of the head or hat 8% below the top edge, face about 22% of the image height, body cut straight at the bottom edge.
- Strong and memorable silhouette.
- Natural facial expression reflecting the character's personality, slight facial asymmetry, lived-in skin.

VISUAL CONSISTENCY:
- Same artistic rendering style, light direction, head size and camera angle across all characters.
- No modern objects, no futuristic technology, no anime style, no cartoon style.
- An original character with a face unlike any other card in the set and unlike any existing franchise.
```

## Khối B: phong cách 2, skin

```text
MASTER ART STYLE - DARK GOTHIC FANTASY

Create a highly detailed dark gothic fantasy character illustration for a premium collectible card skin. Match the rendering quality, ink work and contrast of the attached dark reference card. The second attached image shows the same person in the default style: keep the face, age, body type and hair recognisable, and redesign the outfit, props and mood completely.

ART DIRECTION:
- Moody oil painting combined with heavy black ink linework, crosshatching and scratched engraving marks.
- Strict palette: obsidian black, ash charcoal, tarnished scratched silver, bone gray, with crimson blood red as the only accent color.
- High-contrast chiaroscuro, key light from the upper left, deep readable shadows, crisp scratched-silver highlights.
- Realistic anatomy, pale weathered skin, haunting determined eyes, blackened leather, wrought iron and dented metal.
- Gothic, solemn and dangerous. No gore.

CHARACTER COMPOSITION:
- One character only, a sea captain.
- Waist-up portrait, three-quarter body angle, centered and clearly visible.
- Top of the head or hat 8% below the top edge, face about 22% of the image height, body cut straight at the bottom edge.
- Silhouette clearly different from the default version.

VISUAL CONSISTENCY:
- Same artistic rendering style, light direction, head size and camera angle across all characters.
- No modern objects, no futuristic technology, no anime style, no cartoon style.
```

## Khối tách nền: dán sau khối A hoặc B khi vẽ nhân vật

```text
OUTPUT:
- Character cutout only, portrait 3:4, at least 1024 pixels wide.
- Transparent background. If transparency is not available, use one perfectly flat solid #00FF00 background with no shadow, gradient or green reflection on the character.
- If the character text mentions scenery, fog or weather, leave it out: it is painted separately.
- No scenery, no floor, no fog behind the character, no frame, no border, no card, no banner, no text, no letters, no numbers, no logo, no signature.
- Clean complete edges around hair, feathers, fur and props. Nothing cropped on the left, right or top.
```

## Phông nền

Dán phần `ART DIRECTION` của khối A hoặc B, rồi đoạn này. Thay `SCENE` bằng một dòng trong bảng.

```text
Empty background painting for a card illustration window, portrait 3:4. No people, no animals in focus, no text, no frame.
SCENE: <chép từ bảng>
Softly painted and slightly blurred, low contrast in the center where a character will stand, main landmark in the upper right, light from the upper left.
```

| Mã phông | Phong cách 1 | Phong cách 2 |
|---|---|---|
| `fortress` | stone sea fortress with a tall square tower, broken clouds | ruined black castle spires under scratched storm clouds, no banners |
| `harbor` | old wooden harbor, masts and rope, low houses | dead harbor with black masts and red lanterns in fog |
| `rampart` | misty coastal rampart with worn battlements | battlements swallowed by dark mist, ravens, ragged red pennant |
| `ship_deck` | quarterdeck of a wooden ship, rigging and folded sails | black ship deck, shredded sails, crimson sky gap |
| `tavern` | dim sailor tavern, beams, barrels, candle glow | candlelit crypt tavern, iron chandeliers, red drapes |
| `lighthouse` | stone lighthouse on a cliff, distant sea | broken lighthouse with a red beam in black clouds |
| `shipyard` | timber shipyard, ribs of a hull, stacked cannonballs | skeletal hull like a ribcage, forge embers, black smoke |
| `sea_cave` | sea cave opening with soft light on wet rock | cavern of black crystal and silver water, thin red light |
| `wreck_beach` | beach with half buried shipwreck and driftwood | graveyard of ships, crooked anchors as crosses, red dusk line |
| `stormy_sea` | rolling sea under heavy sepia storm clouds | black waves, silver lightning, blood-red moon behind clouds |

## Các phần của khung lá

Đính kèm ảnh mẫu của phong cách đang làm. Tạo từng món một, thay `PART` và dòng chất liệu.

```text
Isolated single game UI ornament copied faithfully from the attached reference card: <PART>.
MATERIAL: <chất liệu>
Front view, flat orthographic, perfectly symmetrical where the reference is symmetrical, light from the upper left. Transparent background, or flat solid #00FF00 if transparency is not available. Empty: no text, no letters, no numbers, no character. No drop shadow outside the object. Straight even edges between the corners so the piece can be stretched.
```

- Chất liệu phong cách 1: `aged parchment, dark brown ink line engraving, worn muted bronze edges, soft sepia stains`
- Chất liệu phong cách 2: `black wrought iron with thorns, scratched tarnished silver edges, pitch-charcoal leather, small dark red gems`

| File | `PART` |
|---|---|
| `paper` | the plain card sheet only, no border and no ornaments, filling the whole image, 3:4 |
| `border` | the outer card border only, hollow center, without the corner ornaments, 3:4 |
| `corner_top` | the top-left corner ornament only |
| `corner_bottom` | the bottom-left corner ornament only |
| `crest_top` | the pointed star crest at the top center only (phong cách 2) |
| `finial_bottom` | the pointed star at the bottom center only (phong cách 2) |
| `window` | the thin frame around the portrait only, hollow center |
| `hp_plate` | the dark plate at the top only, blank, with no bullets and no number |
| `hp_on` | one single bullet-shaped health mark from the top plate, bright |
| `hp_off` | the same health mark, dark and empty |
| `ribbon` | the curved name ribbon only, blank, with both folded ends |
| `divider` | the small horizontal flourish under the ribbon only |
| `textbox` | the frame of the lower text box only, blank inside |
| `banner_red` | the torn crimson cloth hanging behind the character only (phong cách 2) |
| `fx_mist` | soft wisps of dark crimson mist, sparse (phong cách 2) |
| `fx_ash` | scattered small ash flakes and tiny red embers, sparse (phong cách 2) |

## 43 thuyền trưởng

Dòng `CHARACTER` dùng cho cả hai phong cách. Dòng `GOTHIC SKIN DETAILS` chỉ thêm khi vẽ phong cách 2.

### Bộ cơ bản (16)

**Vỏ Sắt (Bart)** · `base_iron_bart` · nam · phông nền `fortress`

```text
CHARACTER: Rugged bearded medieval pirate ironclad bruiser (mid 40s), dark bandana headscarf, scarred weathered face, thick trimmed dark beard, steadfast stoic grit, heavy riveted bronze-iron pauldron over dark slate naval coat, thick leather cross-belt, wooden shield rim slung behind shoulder.
```

```text
GOTHIC SKIN DETAILS: blackened cracked plate pauldron, soot-dark coat, scarred pale face, torn crimson sash.
```

**Át Chủ (Jack)** · `base_ace_jack` · nam · phông nền `harbor`

```text
CHARACTER: Charismatic pirate card-sharper captain (early 30s), weathered leather tricorn hat, warm knowing half-smile, crinkled crow's feet, dusty slate-blue coat over brown leather vest and brass buckle strap, gloved hand holding a single antique parchment playing card near his chest.
```

```text
GOTHIC SKIN DETAILS: black tricorn with a silver spade pin, ash-grey coat, the held playing card burning at one corner with a dull red ember.
```

**Song Thương (Janet)** · `base_twin_janet` · nữ · phông nền `ship_deck`

```text
CHARACTER: Fierce, agile female twin-gunner captain (late 20s), chestnut hair tied back with a worn ribbon, stray windblown locks, focused razor-sharp eyes, worn leather captain coat with double bandolier straps, holding a pair of antique flintlock pistols crossed lightly at chest height.
```

```text
GOTHIC SKIN DETAILS: twin black-iron flintlocks with silver engraving, crimson ribbon in her hair, thorn-stitched leather coat.
```

**Mị Sương (Selene)** · `base_dust_stranger` · nữ · phông nền `rampart`

```text
CHARACTER: Mysterious alluring sea-mist rogue captain (late 20s), dark wavy hair under a frayed dark-teal hooded cloak with antique bronze clasp, embroidered navy-and-brown leather corset coat, subtle enigmatic half-smile, swirling sea fog along harbor ramparts.
```

```text
GOTHIC SKIN DETAILS: shredded black hood, pale skin, silver spider-shaped clasp, dark red mist curling around her shoulders.
```

**Kẻ Móc Túi (Jesse)** · `base_pickpocket_jesse` · nam · phông nền `tavern`

```text
CHARACTER: Rakish charismatic young street-pickpocket pirate (mid 20s), messy dark hair, light cheekbone scar, crooked genuine half-grin, watchful witty eyes, worn layered leather coat with fingerless gloves casually turning an antique coin between his fingers.
```

```text
GOTHIC SKIN DETAILS: black leather coat with many hidden silver hooks, a blood-red gem in place of the coin, sly half-shadowed face.
```

**Giáp Thép (Jules)** · `base_ironclad_jules` · nam · phông nền `fortress`

```text
CHARACTER: Veteran armored ship-defender captain (late 40s), iron-gray short beard and temples, deep determined eyes, battered steel-and-bronze breastplate with riveted shoulder plates over thick naval gambeson, resting hand on a heavy iron ship shield emblem.
```

```text
GOTHIC SKIN DETAILS: full black gothic breastplate with scratched silver ridges, dented tower shield, crimson cloth under the plates.
```

**Hoa Tiêu (Carl)** · `base_sharp_carl` · nam · phông nền `lighthouse`

```text
CHARACTER: Keen-eyed seasoned navigator and tactician (late 30s), swept-back dark hair, thoughtful calculating gaze, fine beard stubble, weathered officer coat with brass buttons and leather satchel strap, holding an antique brass compass/sextant and rolled nautical chart.
```

```text
GOTHIC SKIN DETAILS: black officer coat, compass with a red glass needle, chart inked in blood red, silver monocle.
```

**Thần Tài (Chloe)** · `base_lucky_earl` · nữ · phông nền `tavern`

```text
CHARACTER: Charming bold female fortune-hunter captain (mid 20s), warm curly auburn hair under a jaunty tilted bicorne/beret with brass pin, bright lively eyes, playful confident smile, velvet-trimmed brown leather coat with gold-coin pendant and holding aged bone dice or lucky coin.
```

```text
GOTHIC SKIN DETAILS: black velvet coat, silver skull coin pendant, carved bone dice with red pips, daring smile.
```

**Đô Đốc Ma (Paul)** · `base_ghost_paul` · nam · phông nền `stormy_sea`

```text
CHARACTER: Eerie spectral veteran admiral (50s), gaunt aristocratic weathered face, pale haunting hollow-eyed gaze, silver-white mustache and hair beneath a battered antique admiral hat, salt-stained tattered long coat draped in drifting fog.
```

```text
GOTHIC SKIN DETAILS: skeletal silver epaulettes, hollow eyes with a faint cold glint, coat dissolving into black smoke at the edges.
```

**Kẻ Nhặt Xác (Pedro)** · `base_vulture_pedro` · nam · phông nền `wreck_beach`

```text
CHARACTER: Cunning weathered sea-scavenger (late 30s), angular sharp features, sly observant eyes, patchy dark beard, layered tattered hooded coat draped with scavenged rope, brass trinkets, hooked satchel pouches, and salvaged iron clasps.
```

```text
GOTHIC SKIN DETAILS: collar of black vulture feathers, silver beak-shaped clasp, crimson rag bandages on both hands.
```

**Mắt Ưng (Rose)** · `base_hawk_rose` · nữ · phông nền `lighthouse`

```text
CHARACTER: Sharp-eyed female marksman captain (late 20s), dark braided hair resting over one shoulder, calm steady sniper gaze with slight squint, weathered green-slate leather jerkin, brass spyglass or long antique flintlock rifle resting against her shoulder.
```

```text
GOTHIC SKIN DETAILS: black long rifle with a silver hawk head, feathered shoulder mantle, one crimson hawk feather in her braid.
```

**Quân Y (Sid)** · `base_doc_sid` · nam · phông nền `ship_deck`

```text
CHARACTER: Compassionate exhausted ship surgeon (early 40s), gentle weary eyes behind subtle antique brass spectacles, tousled graying brown hair, rolled-sleeve linen shirt beneath worn dark leather apron coat strapped with glass tonic vials and rolled bandages.
```

```text
GOTHIC SKIN DETAILS: dark plague-doctor cape with the mask hanging at the neck, silver syringe case, vials of red tonic.
```

**Pháo Nặng (Slab)** · `base_heavy_slab` · nam · phông nền `shipyard`

```text
CHARACTER: Massive broad-shouldered master gunner (late 30s), soot-smudged weathered face, shaved head or knotted headscarf, intense fierce grit, heavy scorched leather artillery vest over bare forearms, brass powder horn slung across chest beside a cannonball/matchcord.
```

```text
GOTHIC SKIN DETAILS: scorched black iron gorget, chains across the chest, glowing red match cord, ash on bare arms.
```

**Phi Yến (Suzy)** · `base_empty_suzy` · nữ · phông nền `rampart`

```text
CHARACTER: Swift graceful female duelist courier (mid 20s), windblown dark shoulder-length hair, alert fearless eyes, warm natural expression, tailored weathered leather vest over loose ivory shirt, dark scarf fluttering slightly behind her neck, slim belt dagger.
```

```text
GOTHIC SKIN DETAILS: black duelist jacket with silver piping, crimson scarf, thin blackened rapier.
```

**Quạ Đen (Sera)** · `base_crow_sam` · nữ · phông nền `fortress`

```text
CHARACTER: Commanding cold raven-captain (late 20s), long dark hair under a weathered spiked leather hood, sleepless haunting determined eyes, dark crow feathers layered over wrought-iron reinforced armor with crimson wax-seal ribbon.
```

```text
GOTHIC SKIN DETAILS: raven-feather mantle, spiked iron hood, crimson wax seal and ribbon, frayed black wings of cloth.
```

**Kẻ Điên Loạn (Willy)** · `base_wild_willy` · nam · phông nền `stormy_sea`

```text
CHARACTER: Wild unhinged gunpowder buccaneer (early 30s), chaotic windblown dark hair, intense wide-awake eyes with fierce manic grin, soot streaks on cheek, tattered dark coat overflowing with crossed leather bandoliers and flintlock pistols.
```

```text
GOTHIC SKIN DETAILS: bandoliers of black powder flasks, singed coat, red sparks near his hands, wide feverish eyes.
```


### Cảng Bạc (15)

**San Hô (Coral)** · `dc_canyon_kid` · nữ · phông nền `sea_cave`

```text
CHARACTER: Nimble female reef diver captain (early 20s), sun-bleached wavy brown hair with small coral beads, freckled tanned face, bright curious eyes, faded teal neckerchief, light canvas vest over a rolled linen shirt, forearm guard made of polished red coral and bronze.
```

```text
GOTHIC SKIN DETAILS: black coral crown pieces in her hair, silver scale vest, deep red coral growing over one shoulder plate.
```

**Hoàng Hôn (Bella)** · `dc_bella_dusk` · nữ · phông nền `harbor`

```text
CHARACTER: Poised commanding female captain (mid 30s), deep auburn hair pinned under a wide-brimmed plum felt hat, heavy-lidded confident eyes, dusk-purple waistcoat with bronze buttons, raised gloved hand holding a shuttered brass lantern that throws low sunset light.
```

```text
GOTHIC SKIN DETAILS: black wide-brimmed hat with a torn veil, dead silver lantern leaking red light, obsidian brooch.
```

**Sẹo Biển (Bill)** · `dc_blank_bill` · nam · phông nền `wreck_beach`

```text
CHARACTER: Hard-bitten male survivor captain (early 50s), long scar crossing brow and cheek, crooked broken nose, grey-streaked stubble, patched faded sailcloth coat, bandaged forearm, calm stubborn smile of someone who refuses to die.
```

```text
GOTHIC SKIN DETAILS: silver stitches along the scar, black sailcloth coat held by iron staples, crimson-stained bandages.
```

**Liều Mạng (Chuck)** · `dc_gambler_chuck` · nam · phông nền `tavern`

```text
CHARACTER: Reckless male gambler captain (late 30s), curled moustache, wide feathered hat pushed back, burgundy brocade vest worn thin at the seams, one hand pushing a stack of old coins forward, cocky grin with worried eyes.
```

```text
GOTHIC SKIN DETAILS: black brocade vest, silver revolver-shaped tie pin, coins stamped with skulls, a red thread wound around his fingers.
```

**Móc Sắt (Doc)** · `dc_doc_holiday` · nam · phông nền `ship_deck`

```text
CHARACTER: Lean elegant male duelist-doctor captain (late 40s), hollow cheeks, trimmed grey goatee, high-collared cream coat faded to bone, polished iron hook replacing the left hand, small green medicine bottle in the right.
```

```text
GOTHIC SKIN DETAILS: barbed silver hook, black high-collared coat, bottle of dark red liquid, pale feverish skin.
```

**Ảo Ảnh (Elena)** · `dc_mirage_elena` · nữ · phông nền `sea_cave`

```text
CHARACTER: Enigmatic female illusionist captain (late 20s), black hair in a loose crown braid, half of her face behind a sheer indigo veil, layered violet travelling coat, fan of old playing cards spread in one hand, a second faint outline of her silhouette in the mist.
```

```text
GOTHIC SKIN DETAILS: black lace veil, silver half mask, cards edged in blood red, broken mirror shards floating close to her.
```

**Trục Vớt (Greg)** · `dc_gravedigger_greg` · nam · phông nền `wreck_beach`

```text
CHARACTER: Quiet male salvage captain (late 50s), long grey beard tied with cord, deep-set kind eyes, moss-green oilskin coat, coil of thick rope over one shoulder and a rusted grappling hook in his hands.
```

```text
GOTHIC SKIN DETAILS: blackened grappling hook with silver chains, hooded oilskin like a gravedigger, small red lantern at the belt.
```

**Săn Xác (Herb)** · `dc_tracker_herb` · nam · phông nền `rampart`

```text
CHARACTER: Broad silent male wreck-hunter captain (mid 40s), shaved sides and a short grey topknot, tattooed neck, fur-trimmed brown leather mantle, small blank brass plates taken from sunken ships hung on his chest strap, narrowed tracking gaze.
```

```text
GOTHIC SKIN DETAILS: black wolf-fur mantle, tarnished blank silver plates, war paint of dark red across the eyes.
```

**Thương Nhân (Jose)** · `dc_merchant_jose` · nam · phông nền `harbor`

```text
CHARACTER: Cheerful well-fed male merchant captain (mid 40s), round face, neat short beard, small embroidered cap, mustard and brown brocade coat, abacus tucked under one arm and a green silk ribbon parcel in his hand.
```

```text
GOTHIC SKIN DETAILS: black brocade coat with silver thread, scales of tarnished silver, sealed contracts with red wax.
```

**Vững Lái (Molly)** · `dc_steady_molly` · nữ · phông nền `ship_deck`

```text
CHARACTER: Sturdy calm female helmswoman captain (mid 30s), short copper-red hair under a faded blue bandana, weathered freckled face, rolled sleeves over strong forearms, both hands resting on a worn wooden ship wheel.
```

```text
GOTHIC SKIN DETAILS: black iron wheel with silver spikes, bandana in dark crimson, storm-soaked black coat.
```

**Trinh Sát (Pat)** · `dc_scout_pat` · nữ · phông nền `lighthouse`

```text
CHARACTER: Alert female scout captain (late 20s), chin-length sandy hair under a dull green tricorn, sharp profile, olive field coat with many pockets, hooded storm lantern in one hand, small grappling line at the belt.
```

```text
GOTHIC SKIN DETAILS: black tricorn and mask-like scarf, silver thief hooks, lantern with a narrow red beam.
```

**Nhanh Nhẹn (Petra)** · `dc_nimble_pete` · nữ · phông nền `ship_deck`

```text
CHARACTER: Lively female rigging-runner captain (about 21), messy short dark hair, wide mischievous grin, ochre scarf, maroon vest, rope looped around one arm as if she just landed, three old playing cards tucked in her belt.
```

```text
GOTHIC SKIN DETAILS: black wrapped climbing gloves, ragged red scarf, silver throwing hooks, grin half hidden in shadow.
```

**Khoang Hàng (Sean)** · `dc_hoarder_sean` · nam · phông nền `shipyard`

```text
CHARACTER: Large careful male quartermaster captain (early 50s), bald with thick brown side whiskers, round spectacles pushed up on the forehead, heavy sea-green work apron, arms wrapped around a chest overflowing with charts and scrolls.
```

```text
GOTHIC SKIN DETAILS: iron-banded black chest with red light in the lock, ring of silver keys, chained ledger.
```

**Nghiện Rum (Joe)** · `dc_brawler_joe` · nam · phông nền `tavern`

```text
CHARACTER: Boisterous male brawler captain (late 30s), broken front tooth, thick red-brown beard, flushed cheeks, rolled sleeves showing faded anchor tattoos, rust-red vest, clay rum jug raised in one big fist.
```

```text
GOTHIC SKIN DETAILS: black tankard with a silver skull, knuckles wrapped in crimson cloth, ash-dark fur collar.
```

**Gương Biển (Vera)** · `dc_mirror_vera` · nữ · phông nền `sea_cave`

```text
CHARACTER: Regal mysterious female captain (mid 30s), silver-streaked black hair combed smooth, pale grey eyes, slate-teal gown coat with antique silver embroidery, holding an oval bronze hand mirror whose glass shows a slightly different expression.
```

```text
GOTHIC SKIN DETAILS: cracked black mirror bleeding red mist, silver thorn crown, high black collar.
```


### Hải Đồ Bí Ẩn (6)

**Hải Đồ (Mai)** · `hc_mai_chart` · nữ · phông nền `sea_cave`

```text
CHARACTER: Clever young female Vietnamese cartographer captain (mid 20s), long black hair tied low, ink stains on her fingers, brown cross-collared tunic under a leather travelling coat, bamboo chart tube on her back, unrolled torn treasure map in hand.
```

```text
GOTHIC SKIN DETAILS: black silk tunic with silver wave embroidery, map drawn in glowing dark red lines, ink-black fingertips.
```

**Xẻng Vàng (Cook)** · `hc_cook_shovel` · nam · phông nền `wreck_beach`

```text
CHARACTER: Hearty male ship cook captain (late 40s), round nose, thick grey moustache, stained apron over a mustard shirt, headscarf, a worn shovel with a gilded blade resting on his shoulder like a prized tool.
```

```text
GOTHIC SKIN DETAILS: black butcher apron, shovel of blackened iron with silver edge, crimson headscarf, grim smile.
```

**Xúc Xắc (Daisy)** · `hc_dice_rolls` · nữ · phông nền `tavern`

```text
CHARACTER: Quick-witted female dice player captain (mid 20s), honey-blond hair in a high messy bun, playful raised eyebrow, violet and brown corset vest, sleeves rolled, three carved ivory dice held between her fingers.
```

```text
GOTHIC SKIN DETAILS: black corset vest, dice carved from obsidian with red pips, silver chain gloves.
```

**Góa Phụ (Stella)** · `hc_stella_widow` · nữ · phông nền `lighthouse`

```text
CHARACTER: Dignified grieving female captain (early 40s), dark hair streaked with grey under a black lace shawl, steady cold eyes, charcoal mourning coat with a bronze locket, slim flintlock lowered at her side.
```

```text
GOTHIC SKIN DETAILS: long torn mourning veil, silver tear-shaped jewels, one crimson rose turned black at the tips.
```

**Tay Nhanh (Finn)** · `hc_finn_hands` · nam · phông nền `harbor`

```text
CHARACTER: Wiry fast male trickster captain (early 20s), curly ginger hair, brass goggles on the forehead, patched teal waistcoat, one hand blurred with speed as it snatches a card out of the air.
```

```text
GOTHIC SKIN DETAILS: black fingerless gauntlets with silver claws, red-lensed goggles, smoke trailing from the fingers.
```

**Quản Kho (Barrow)** · `hc_barrow_keeper` · nam · phông nền `shipyard`

```text
CHARACTER: Stern orderly male storekeeper captain (late 50s), white cropped hair, square jaw, russet long coat, heavy ring of brass keys on the chest, thick bound ledger held against his side.
```

```text
GOTHIC SKIN DETAILS: black coat with iron padlocks as buttons, chained ledger with a red wax seal, single silver eye patch.
```


### Thủy Quái Trỗi Dậy (6)

**Thợ Lặn (Nam)** · `sm_nam_diver` · nam · phông nền `sea_cave`

```text
CHARACTER: Patient muscular male Vietnamese pearl diver captain (mid 30s), short wet black hair, sun-dark skin, rope harness over a simple brown vest, antique bronze diving helmet held under one arm, small net of shells at the hip.
```

```text
GOTHIC SKIN DETAILS: blackened diving helmet with a red-glowing porthole, silver chains, barnacle-crusted shoulder plate.
```

**Giọng Ru (Lorelei)** · `sm_lorelei` · nữ · phông nền `stormy_sea`

```text
CHARACTER: Haunting beautiful female singer captain (late 20s), long wet sea-green-tinted dark hair, pearl drops along the hairline, layered seafoam and brown coat like folded fins, lips slightly parted in song, small shell harp in her arms.
```

```text
GOTHIC SKIN DETAILS: black fin-like collar, harp of silver bone with red strings, dark tears under the eyes.
```

**Săn Cá Voi (Ahab)** · `sm_ahab` · nam · phông nền `stormy_sea`

```text
CHARACTER: Obsessed old male whaler captain (early 60s), deep furrowed face, long white-grey beard blown by wind, heavy navy storm coat, battered hat, long iron harpoon gripped upright in both hands.
```

```text
GOTHIC SKIN DETAILS: barbed black harpoon with crimson rope, whale-bone shoulder armour, one blind silver eye.
```

**Tám Tay (Octavia)** · `sm_otto` · nữ · phông nền `wreck_beach`

```text
CHARACTER: Composed brilliant female captain (mid 30s), dark hair shaped in heavy sculpted curls like tentacles, sharp plum lipstick muted by age, deep violet leather coat with bronze suction-ring studs, holding several small tools at once across both hands and belt straps.
```

```text
GOTHIC SKIN DETAILS: black coat whose hem turns into shadowy tentacles, silver ring studs, wet dark red highlights.
```

**Thủy Triều (Nga)** · `sm_dong_tide` · nữ · phông nền `stormy_sea`

```text
CHARACTER: Serene strong female Vietnamese tide-caller captain (late 20s), long black hair moving with the wind, conical leaf hat hanging on her back, indigo cross-collared tunic with woven belt, bronze drum-pattern bracelet, one open hand guiding a curl of sea water.
```

```text
GOTHIC SKIN DETAILS: black silk tunic with silver drum patterns, blood-moon reflection in the water, dark red cord braided in her hair.
```

**Bụng Cá (Jonah)** · `sm_jonah` · nam · phông nền `wreck_beach`

```text
CHARACTER: Pale resurrected male captain (mid 40s), wet grey-green skin tone still human, barnacles on the shoulder of a rotten moss-green coat, seaweed in the beard, broken cutlass hilt, tired eyes that have seen the inside of a whale.
```

```text
GOTHIC SKIN DETAILS: ribcage-like silver breastplate, black seaweed, faint red glow under cracked skin at the collarbone.
```
