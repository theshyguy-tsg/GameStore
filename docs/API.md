# API Tụ Bàn

File này do `node scripts/api-docs.mjs` sinh ra từ bảng đường của máy chủ. Đừng sửa tay.

12 phần, 101 đường. Mỗi phần là một file trong `server/src/api/`; thêm một đường là thêm một dòng vào file của phần đó.

- Gửi mã phiên ở đầu tin `Authorization: Bearer <mã phiên>`. Thân tin là JSON.
- Xong thì trả `{ "ok": true, ... }`. Lỗi thì trả `{ "ok": false, "error": "lời báo tiếng Việt" }` kèm mã 400, 401 (chưa đăng nhập), 403 (không đủ quyền), 404 hoặc 429 (gọi quá nhanh).

## Nội dung

File: `server/src/api/content.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /health` | Máy chủ còn sống không | Ai cũng gọi được |  |
| `GET /api/games` | Các game trên kệ | Ai cũng gọi được |  |
| `GET /api/catalog` | Lá bài, thuyền trưởng, bản mở rộng của Loạn Biển | Ai cũng gọi được |  |
| `GET /api/config/banners` | Băng rôn ở sảnh | Ai cũng gọi được |  |
| `GET /api/config/boxes` | Kiểu hộp game | Ai cũng gọi được |  |
| `GET /api/config/ui` | Màu và cỡ do Studio duyệt | Ai cũng gọi được |  |
| `GET /api/guide` | Hướng dẫn của một game (game) | Ai cũng gọi được |  |
| `GET /api/announcements` | Tin tức / thông báo chung đang hiển thị | Ai cũng gọi được |  |
| `GET /api/inbox` | Tin chung (DB), kèm thông báo riêng nếu đã đăng nhập | Ai cũng gọi được |  |
| `POST /api/notifications/read` | Đánh dấu đã đọc vài thư (ids) | Cần đăng nhập |  |
| `POST /api/notifications/delete` | Xóa thư: một vài lá (ids), hoặc mọi lá đã đọc (read: true) | Cần đăng nhập |  |
| `POST /api/notifications/read-all` | Đánh dấu đã đọc hết | Cần đăng nhập |  |

## Tài khoản

File: `server/src/api/account.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/auth/config` | Có đăng nhập Google hay không | Ai cũng gọi được |  |
| `GET /api/auth/me` | Tài khoản của phiên này | Ai cũng gọi được |  |
| `POST /api/auth/guest` | Vào chơi không cần đăng ký | Ai cũng gọi được | 10 lần mỗi 60 giây |
| `POST /api/auth/google` | Đăng nhập hoặc nâng tài khoản khách bằng Google | Ai cũng gọi được | 20 lần mỗi 60 giây |
| `POST /api/auth/upgrade-google` | Giống /api/auth/google (đường cũ, đừng dùng mới) | Ai cũng gọi được | 20 lần mỗi 60 giây |
| `POST /api/auth/refresh` | Gia hạn phiên | Ai cũng gọi được |  |
| `POST /api/auth/logout` | Đăng xuất phiên này | Ai cũng gọi được |  |
| `POST /api/sessions/revoke-others` | Đăng xuất mọi thiết bị khác | Cần đăng nhập |  |

## Hồ sơ và cài đặt

File: `server/src/api/profile.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/profile` | Hồ sơ của mình | Cần đăng nhập |  |
| `GET /api/users/:id/summary` | Thẻ mini-profile theo ngữ cảnh (scope=world|game, game=<slug>) | Ai cũng gọi được | 90 lần mỗi 60 giây |
| `POST /api/users/like` | Thích hoặc bỏ thích hồ sơ một người (userId, on) | Cần đăng nhập | 40 lần mỗi 60 giây |
| `PUT /api/profile` | Đổi tên, tên người dùng, khung, ảnh có sẵn | Cần đăng nhập | 15 lần mỗi 300 giây |
| `GET /api/avatars` | Ảnh đại diện có sẵn | Ai cũng gọi được |  |
| `POST /api/profile/avatar` | Tải ảnh riêng, chỉ tài khoản Google | Cần đăng nhập | 6 lần mỗi 300 giây |
| `GET /api/settings` | Cài đặt của mình | Cần đăng nhập |  |
| `PUT /api/settings` | Lưu cài đặt | Cần đăng nhập |  |
| `GET /api/dashboard` | Số liệu, phiên đăng nhập và nhật ký của mình | Cần đăng nhập |  |

## Bạn bè

File: `server/src/api/friends.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/friends` | Bạn bè, lời mời và ai đang online | Cần đăng nhập |  |
| `GET /api/friends/search` | Tìm người chơi theo tên (q) | Cần đăng nhập |  |
| `POST /api/friends/request` | Gửi lời mời kết bạn (username) | Cần đăng nhập |  |
| `POST /api/friends/respond` | Nhận hoặc từ chối lời mời (requestId, accept) | Cần đăng nhập |  |
| `POST /api/friends/remove` | Hủy kết bạn (userId) | Cần đăng nhập |  |
| `GET /api/users/blocked` | Những người mình đã chặn | Cần đăng nhập |  |
| `POST /api/users/block` | Chặn một người (targetUserId) | Cần đăng nhập |  |
| `POST /api/users/unblock` | Bỏ chặn (targetUserId) | Cần đăng nhập |  |
| `POST /api/reports` | Tố cáo một người chơi (targetUserId, reason, detail) | Cần đăng nhập | 5 lần mỗi 600 giây |

## Trò chuyện

File: `server/src/api/chat.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/chat/world` | 50 tin gần nhất của kênh thế giới | Ai cũng gọi được |  |
| `GET /api/chat/history` | Tin cũ hơn của một kênh (channel là world, room, dm:<id>, group:<id> hoặc clan:<id>; before là mã tin đang có, limit) | Ai cũng gọi được | 60 lần mỗi 60 giây |
| `POST /api/chat/world` | Gửi tin lên kênh thế giới (text) | Cần đăng nhập |  |
| `GET /api/dm/conversations` | Các cuộc trò chuyện riêng | Cần đăng nhập |  |
| `GET /api/dm/messages` | Tin nhắn với một người (peerId, limit) | Cần đăng nhập |  |
| `POST /api/dm/send` | Nhắn riêng (toUserId, text) | Cần đăng nhập | 20 lần mỗi 60 giây |

## Bàn chơi

File: `server/src/api/rooms.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/rooms` | Tất cả bàn (công khai & riêng tư không lộ mã) cùng số người online (status, guestId) | Ai cũng gọi được |  |
| `POST /api/rooms/invite` | Mời một người vào bàn (roomCode, targetUserId) | Cần đăng nhập | 12 lần mỗi 60 giây |
| `POST /api/device-report` | Người chơi gửi tình trạng đồ họa của máy mình để tìm lỗi | Ai cũng gọi được | 6 lần mỗi 300 giây |
| `GET /api/voice/config` | Máy chủ nối tiếng nói | Ai cũng gọi được |  |
| `GET /api/presets` | Mẫu bàn đã lưu | Cần đăng nhập |  |
| `POST /api/presets` | Lưu mẫu bàn | Cần đăng nhập |  |
| `POST /api/presets/delete` | Xóa mẫu bàn (presetId) | Cần đăng nhập |  |

## Trận đã chơi và xếp hạng

File: `server/src/api/matches.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/matches` | 10 trận gần nhất của mình | Cần đăng nhập |  |
| `GET /api/matches/:id/replay` | Diễn biến một trận | Ai cũng gọi được |  |
| `GET /api/leaderboard` | Bảng xếp hạng (game, scope=friends) | Ai cũng gọi được |  |
| `GET /api/leaderboard/awards` | BXH danh hiệu & MVP (game, awardId=mvp|all|..., limit) | Ai cũng gọi được |  |

## Nhiệm vụ và quà

File: `server/src/api/missions.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/missions` | Nhiệm vụ và tiến độ, khách chưa đăng nhập thấy tiến độ bằng 0 | Ai cũng gọi được |  |
| `POST /api/daily/claim` | Điểm danh hôm nay | Cần đăng nhập |  |
| `POST /api/quests/claim` | Nhận thưởng nhiệm vụ (questId) | Cần đăng nhập |  |
| `POST /api/gift/redeem` | Đổi mã quà (code) | Cần đăng nhập | 8 lần mỗi 60 giây |

## Cửa hàng

File: `server/src/api/shop.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/shop/games` | Những game có cửa hàng | Ai cũng gọi được |  |
| `GET /api/shop/catalog` | Hàng của một game (game) | Ai cũng gọi được |  |
| `GET /api/shop/loadout` | Ví, đồ đã mua và đồ đang dùng (game) | Cần đăng nhập |  |
| `POST /api/shop/purchase` | Mua một món (skinId, currency) | Cần đăng nhập |  |
| `POST /api/shop/equip` | Dùng một món (gameId, slot, skinId) | Cần đăng nhập |  |
| `GET /api/shop` | Khung và bảng tên (đường cũ, đừng dùng mới) | Cần đăng nhập |  |
| `POST /api/shop/buy` | Mua khung hoặc bảng tên (itemId) (đường cũ, đừng dùng mới) | Cần đăng nhập |  |

## Bang hội

File: `server/src/api/clans.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/clans` | Danh sách bang hội | Ai cũng gọi được |  |
| `GET /api/clans/mine` | Bang hội của mình | Cần đăng nhập |  |
| `POST /api/clans/create` | Lập bang hội (name, tag) | Cần đăng nhập |  |
| `POST /api/clans/join` | Vào bang hội (clanId) | Cần đăng nhập |  |
| `POST /api/clans/leave` | Rời bang hội | Cần đăng nhập |  |
| `POST /api/clans/invite` | Mời bạn vào hội của mình (userId) | Cần đăng nhập | 15 lần mỗi 600 giây |
| `POST /api/clans/kick` | Mời một người ra khỏi hội, trưởng hội (userId) | Cần đăng nhập |  |

## Nhóm chat

File: `server/src/api/groups.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/groups` | Nhóm và hội của mình, kèm thành viên, số tin chưa đọc | Cần đăng nhập |  |
| `GET /api/groups/messages` | 60 tin gần nhất của một kênh, đồng thời đánh dấu đã đọc (channel là group:<id> hoặc clan:<id>) | Cần đăng nhập |  |
| `POST /api/groups/read` | Đánh dấu đã đọc (channel) | Cần đăng nhập |  |
| `POST /api/groups/send` | Nhắn vào nhóm hoặc hội (channel, text) | Cần đăng nhập | 30 lần mỗi 60 giây |
| `POST /api/groups/create` | Lập nhóm với bạn bè (name, memberIds) | Cần đăng nhập | 6 lần mỗi 600 giây |
| `POST /api/groups/add` | Thêm bạn vào nhóm (groupId, memberIds) | Cần đăng nhập | 20 lần mỗi 600 giây |
| `POST /api/groups/rename` | Đổi tên nhóm, trưởng nhóm (groupId, name) | Cần đăng nhập |  |
| `POST /api/groups/leave` | Rời nhóm (groupId) | Cần đăng nhập |  |
| `POST /api/groups/kick` | Mời một người ra, trưởng nhóm (groupId, userId) | Cần đăng nhập |  |

## Vận hành

File: `server/src/api/ops.js`

| Đường | Việc | Ai gọi được | Giới hạn |
|---|---|---|---|
| `GET /api/ops/telemetry` | Sức khỏe máy chủ | Chủ game |  |
| `POST /api/ops/backup` | Dọn dẹp và sao lưu ngay | Chủ game | 3 lần mỗi 60 giây |
| `GET /api/ops/reports` | Tố cáo đang chờ | Chủ game |  |
| `POST /api/ops/reports/resolve` | Xử lý tố cáo (reportId, status) | Chủ game |  |
| `GET /api/ops/device-reports` | Báo cáo đồ họa thiết bị từ người chơi (status, limit) | Chủ game |  |
| `POST /api/ops/device-reports/resolve` | Cập nhật trạng thái báo cáo đồ họa (code, status, note) | Chủ game |  |
| `GET /api/ops/announcements` | Danh sách tin tức/thông báo chung toàn sảnh | Chủ game |  |
| `POST /api/ops/announcements/save` | Tạo hoặc cập nhật thông báo chung (id, title, preview, status, date) | Chủ game |  |
| `POST /api/ops/announcements/delete` | Xóa thông báo chung (id) | Chủ game |  |
| `GET /api/ops/bans` | Danh sách lệnh cấm tài khoản / IP (active, type, limit) | Chủ game |  |
| `POST /api/ops/bans/create` | Cấm tài khoản hoặc IP (type, target, reason, durationHours) | Chủ game |  |
| `POST /api/ops/bans/lift` | Gỡ lệnh cấm (id) | Chủ game |  |
| `GET /api/ops/warnings` | Lịch sử nhắc nhở người chơi (userId, limit) | Chủ game |  |
| `POST /api/ops/warnings/create` | Gửi nhắc nhở/cảnh cáo (userId, reason) | Chủ game |  |
| `POST /api/ops/economy/sapphire` | Điều chỉnh số dư Lam Ngọc/Sapphire (userId, delta, reason, refId) | Chủ game |  |
| `GET /api/ops/gift` | Mã quà đã tạo | Chủ game |  |
| `POST /api/ops/gift/create` | Tạo mã quà (code, rewardCoins, maxUses, expiresAt) | Chủ game |  |
| `GET /api/logs` | 100 dòng nhật ký gần nhất | Chủ game |  |
| `GET /api/simulate` | Cho máy tự đánh để đo cân bằng (matches, players) | Chủ game | 2 lần mỗi 60 giây |

## Trực tiếp trong bàn (WebSocket `/ws`)

File: `server/src/api/socket.js`. Máy gửi `{ "type": "...", ... }`, máy chủ trả `room_state` hoặc `game_state` cho từng người, hoặc `error` cho người gửi.

### Chuẩn bị bàn

| type | Việc |
|---|---|
| `create_room` | Lập bàn |
| `join_room` | Vào bàn theo mã (code) |
| `toggle_ready` | Sẵn sàng hoặc thôi |
| `add_bot` | Thêm máy, chủ bàn |
| `remove_bot` | Bớt máy, chủ bàn (botId) |
| `kick_player` | Mời ra khỏi bàn, chủ bàn (targetId) |
| `transfer_host` | Trao chìa khóa chủ phòng cho người khác, chủ bàn (targetId) |
| `toggle_expansion` | Bật tắt bản mở rộng, chủ bàn (expansionId, on) |
| `update_room_settings` | Đổi cài đặt bàn, chủ bàn (settings) |
| `toggle_privacy` | Công khai hoặc riêng tư, chủ bàn |
| `invite_friend` | Mời bạn (targetUserId) |
| `start_game` | Bắt đầu ván, chủ bàn |
| `rematch` | Mở ván mới sau khi hết trận, chủ bàn |
| `absent_vote` | Bỏ phiếu cho máy chơi hộ người đang vắng (yes) |
| `away` | Đang ẩn tab hay đã quay lại (on) |
| `hello` | Gắn phiên đăng nhập vào kết nối (token) |

### Trong bàn và trong trận

| type | Việc |
|---|---|
| `opening_ready` | Xem bài đầu trận xong |
| `play_card` | Đánh một lá (cardUid, targetId, choice) |
| `use_in_play` | Dùng lá viền xanh lá trước mặt (cardUid, targetId, choice) |
| `use_ability` | Dùng kỹ năng thuyền trưởng (uids, targetId) |
| `respond_attack` | Đáp trả đòn, hoặc chọn lá ở Chợ Nổi (cardUid) |
| `barrel_check` | Lật khiên |
| `draw_luck` | Tự tay rút lá xin quẻ đầu lượt (hầm giam, mìn, mồi câu, la bàn, thủy quái) |
| `choose_draw` | Chọn cách rút bài (choice) |
| `save_death` | Tự cứu khi sắp chìm (action) |
| `use_sid_heal` | Bỏ 2 lá hồi 1 máu (uid1, uid2) |
| `end_turn` | Hết lượt (discardUids) |
| `keep_cards` | Đang bấm giữ những lá nào cuối lượt, để hết giờ thì giữ đúng các lá đó (uids) |
| `im_back` | Lấy lại ghế từ máy |
| `chat_message` | Nhắn trong bàn hoặc kênh thế giới (scope, text) |
| `room_interact` | Ném đồ, tặng hoa (actionId, targetId) |
| `voice_state` | Vào hoặc rời kênh thoại, bật tắt mic (on, mic), kiểu nén máy này dùng được khi đi vòng (can: opus, ulaw) |
| `voice_relay` | Xin nghe vài người qua máy chủ vì không nối thẳng được (want) |
| `voice_signal` | Chuyển lời chào kết nối tiếng (to, data) |
| `call_join` | Gọi hoặc vào cuộc gọi của một kênh chat (channel: dm:<người>, group:<id>, clan:<id>) |
| `call_leave` | Gác máy |
| `call_decline` | Từ chối cuộc gọi riêng đang đổ chuông (channel) |
| `back_to_room` | Về phòng chờ sau trận |
| `leave_room` | Rời bàn |
