import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:web_socket_channel/web_socket_channel.dart';
import '../models/game_models.dart';

class GameSocketService extends ChangeNotifier {
  String serverHttpUrl = 'http://localhost:8080';
  String serverWsUrl = 'ws://localhost:8080/ws';

  WebSocketChannel? _channel;
  bool connected = false;
  String? roomCode;
  String? hostId;
  String? youId;
  String? lastError;

  List<ExpansionInfo> allExpansions = [];
  Set<String> enabledExpansions = {'base'};
  List<Map<String, dynamic>> roomPlayers = [];
  GameStateModel? gameState;

  Future<void> loadCatalog() async {
    try {
      final res = await http.get(Uri.parse('$serverHttpUrl/api/catalog'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body) as Map<String, dynamic>;
        allExpansions = (data['expansions'] as List)
            .map((e) => ExpansionInfo.fromJson(e as Map<String, dynamic>))
            .toList();
        notifyListeners();
      }
    } catch (e) {
      lastError = 'Không tải được danh mục từ server: $e';
      notifyListeners();
    }
  }

  void connect() {
    _channel?.sink.close();
    _channel = WebSocketChannel.connect(Uri.parse(serverWsUrl));
    connected = true;
    lastError = null;
    notifyListeners();

    _channel!.stream.listen(
      (event) {
        final msg = jsonDecode(event as String) as Map<String, dynamic>;
        final type = msg['type'] as String?;
        if (type == 'error') {
          lastError = msg['message'] as String?;
        } else if (type == 'joined') {
          roomCode = msg['code'] as String?;
          youId = msg['playerId'] as String?;
        } else if (type == 'room_state' || type == 'game_state') {
          roomCode = msg['roomCode'] as String?;
          hostId = msg['hostId'] as String?;
          youId = msg['youId'] as String?;
          enabledExpansions = ((msg['enabledExpansions'] as List?) ?? ['base'])
              .map((e) => e.toString())
              .toSet();
          roomPlayers = ((msg['players'] as List?) ?? [])
              .cast<Map<String, dynamic>>();
          if (msg['game'] != null) {
            gameState = GameStateModel.fromJson(msg['game'] as Map<String, dynamic>);
          }
        }
        notifyListeners();
      },
      onDone: () {
        connected = false;
        notifyListeners();
      },
    );
  }

  void _send(Map<String, dynamic> payload) {
    if (!connected) connect();
    _channel?.sink.add(jsonEncode(payload));
  }

  void createRoom(String name) => _send({'type': 'create_room', 'name': name});
  void joinRoom(String code, String name) =>
      _send({'type': 'join_room', 'code': code, 'name': name});
  void toggleExpansion(String expansionId) =>
      _send({'type': 'toggle_expansion', 'expansionId': expansionId});
  void addBot() => _send({'type': 'add_bot'});
  void startGame() => _send({'type': 'start_game'});
  void playCard(String cardUid, {String? targetId}) => _send({
        'type': 'play_card',
        'cardUid': cardUid,
        if (targetId != null) 'targetId': targetId,
      });
  void respondAttack({String? dodgeCardUid}) => _send({
        'type': 'respond_attack',
        if (dodgeCardUid != null) 'dodgeCardUid': dodgeCardUid,
      });
  void endTurn() => _send({'type': 'end_turn'});

  @override
  void dispose() {
    _channel?.sink.close();
    super.dispose();
  }
}
