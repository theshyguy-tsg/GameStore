import 'package:flutter/material.dart';
import '../services/game_socket_service.dart';
import '../theme/west_theme.dart';

class LobbyScreen extends StatefulWidget {
  final GameSocketService socket;

  const LobbyScreen({super.key, required this.socket});

  @override
  State<LobbyScreen> createState() => _LobbyScreenState();
}

class _LobbyScreenState extends State<LobbyScreen> {
  final _nameCtrl = TextEditingController(text: 'Cao Bồi');
  final _codeCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    widget.socket.loadCatalog();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _codeCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.socket;
    final inRoom = s.roomCode != null;
    final isHost = inRoom && s.hostId == s.youId;

    return Scaffold(
      appBar: AppBar(
        title: const Text('DUST & LEAD — Wild West Card Game'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 920),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (s.lastError != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: WestTheme.crimson.withValues(alpha: 0.25),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: WestTheme.crimson),
                    ),
                    child: Text(s.lastError!),
                  ),
                if (!inRoom)
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'Vào Bàn Chơi',
                            style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: WestTheme.brass),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _nameCtrl,
                            decoration: const InputDecoration(labelText: 'Tên nhân vật hiển thị'),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            children: [
                              Expanded(
                                child: ElevatedButton.icon(
                                  onPressed: () => s.createRoom(_nameCtrl.text.trim()),
                                  icon: const Icon(Icons.add_circle_outline),
                                  label: const Text('Tạo Phòng Mới'),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: TextField(
                                  controller: _codeCtrl,
                                  decoration: const InputDecoration(labelText: 'Mã phòng (5 ký tự)'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              OutlinedButton(
                                onPressed: () => s.joinRoom(_codeCtrl.text.trim(), _nameCtrl.text.trim()),
                                child: const Text('Vào'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  )
                else ...[
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Phòng: ${s.roomCode}',
                                style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: WestTheme.brass),
                              ),
                              Wrap(
                                spacing: 8,
                                children: [
                                  if (isHost)
                                    OutlinedButton.icon(
                                      onPressed: s.addBot,
                                      icon: const Icon(Icons.smart_toy),
                                      label: const Text('Thêm Bot AI'),
                                    ),
                                  if (isHost)
                                    ElevatedButton.icon(
                                      onPressed: s.startGame,
                                      icon: const Icon(Icons.play_arrow),
                                      label: const Text('Bắt Đầu Ván'),
                                    ),
                                ],
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: s.roomPlayers
                                .map(
                                  (p) => Chip(
                                    avatar: Icon(
                                      (p['isBot'] as bool? ?? false) ? Icons.smart_toy : Icons.person,
                                      size: 18,
                                    ),
                                    label: Text(p['name'] as String),
                                  ),
                                )
                                .toList(),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Chọn bản mở rộng (bộ gốc + 9 bản mở rộng + Promo)',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: WestTheme.brass),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: s.allExpansions.map((exp) {
                      final enabled = s.enabledExpansions.contains(exp.id);
                      return FilterChip(
                        selected: enabled,
                        label: Text(exp.nameVi),
                        tooltip: exp.descriptionVi,
                        onSelected: (!isHost || exp.required) ? null : (_) => s.toggleExpansion(exp.id),
                      );
                    }).toList(),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
