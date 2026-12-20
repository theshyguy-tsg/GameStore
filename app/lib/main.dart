import 'package:flutter/material.dart';
import 'games/loan_bien/loan_bien_table_screen.dart';
import 'screens/lobby_screen.dart';
import 'services/game_socket_service.dart';
import 'theme/west_theme.dart';

void main() {
  runApp(const LoanBienApp());
}

class LoanBienApp extends StatefulWidget {
  const LoanBienApp({super.key});

  @override
  State<LoanBienApp> createState() => _LoanBienAppState();
}

class _LoanBienAppState extends State<LoanBienApp> {
  final GameSocketService _socket = GameSocketService();

  @override
  void dispose() {
    _socket.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Loạn Biển',
      debugShowCheckedModeBanner: false,
      theme: WestTheme.darkTheme(),
      home: ListenableBuilder(
        listenable: _socket,
        builder: (context, _) {
          if (_socket.gameState != null) {
            return LoanBienTableScreen(socket: _socket);
          }
          return LobbyScreen(socket: _socket);
        },
      ),
    );
  }
}
