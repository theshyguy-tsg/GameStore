class ExpansionInfo {
  final String id;
  final String nameVi;
  final String descriptionVi;
  final bool required;

  const ExpansionInfo({
    required this.id,
    required this.nameVi,
    required this.descriptionVi,
    required this.required,
  });

  factory ExpansionInfo.fromJson(Map<String, dynamic> json) => ExpansionInfo(
        id: json['id'] as String,
        nameVi: json['nameVi'] as String? ?? json['name'] as String,
        descriptionVi: json['descriptionVi'] as String? ?? '',
        required: json['required'] as bool? ?? false,
      );
}

class CardModel {
  final String uid;
  final String id;
  final String nameVi;
  final String border;
  final String category;
  final String descriptionVi;
  final String suit;
  final String rank;

  const CardModel({
    required this.uid,
    required this.id,
    required this.nameVi,
    required this.border,
    required this.category,
    required this.descriptionVi,
    required this.suit,
    required this.rank,
  });

  factory CardModel.fromJson(Map<String, dynamic> json) => CardModel(
        uid: json['uid'] as String? ?? '',
        id: json['id'] as String? ?? '',
        nameVi: json['nameVi'] as String? ?? json['name'] as String? ?? '',
        border: json['border'] as String? ?? 'brown',
        category: json['category'] as String? ?? 'action',
        descriptionVi: json['descriptionVi'] as String? ?? '',
        suit: json['suit'] as String? ?? '',
        rank: json['rank'] as String? ?? '',
      );
}

class PlayerModel {
  final String id;
  final String name;
  final bool isBot;
  final String role;
  final String characterName;
  final String characterAbility;
  final int hp;
  final int maxHp;
  final bool alive;
  final int handCount;
  final List<CardModel> hand;
  final List<CardModel> inPlay;
  final int gold;
  final int fame;

  const PlayerModel({
    required this.id,
    required this.name,
    required this.isBot,
    required this.role,
    required this.characterName,
    required this.characterAbility,
    required this.hp,
    required this.maxHp,
    required this.alive,
    required this.handCount,
    required this.hand,
    required this.inPlay,
    required this.gold,
    required this.fame,
  });

  factory PlayerModel.fromJson(Map<String, dynamic> json) {
    final char = json['character'] as Map<String, dynamic>? ?? {};
    return PlayerModel(
      id: json['id'] as String,
      name: json['name'] as String,
      isBot: json['isBot'] as bool? ?? false,
      role: json['role'] as String? ?? 'hidden',
      characterName: char['name'] as String? ?? '',
      characterAbility: char['abilityVi'] as String? ?? '',
      hp: json['hp'] as int? ?? 0,
      maxHp: json['maxHp'] as int? ?? 0,
      alive: json['alive'] as bool? ?? true,
      handCount: json['handCount'] as int? ?? 0,
      hand: ((json['hand'] as List?) ?? [])
          .map((e) => CardModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      inPlay: ((json['inPlay'] as List?) ?? [])
          .map((e) => CardModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      gold: json['gold'] as int? ?? 0,
      fame: json['fame'] as int? ?? 0,
    );
  }
}

class GameStateModel {
  final String phase;
  final int roundNumber;
  final String? turnPlayerId;
  final Map<String, dynamic>? pending;
  final Map<String, dynamic>? winner;
  final Map<String, dynamic>? activeEvent;
  final Map<String, dynamic>? activeStation;
  final List<String> log;
  final List<PlayerModel> players;

  const GameStateModel({
    required this.phase,
    required this.roundNumber,
    required this.turnPlayerId,
    required this.pending,
    required this.winner,
    required this.activeEvent,
    required this.activeStation,
    required this.log,
    required this.players,
  });

  factory GameStateModel.fromJson(Map<String, dynamic> json) => GameStateModel(
        phase: json['phase'] as String? ?? 'play',
        roundNumber: json['roundNumber'] as int? ?? 1,
        turnPlayerId: json['turnPlayerId'] as String?,
        pending: json['pending'] as Map<String, dynamic>?,
        winner: json['winner'] as Map<String, dynamic>?,
        activeEvent: json['activeEvent'] as Map<String, dynamic>?,
        activeStation: json['activeStation'] as Map<String, dynamic>?,
        log: ((json['log'] as List?) ?? [])
            .map((e) => (e as Map<String, dynamic>)['text'] as String)
            .toList(),
        players: ((json['players'] as List?) ?? [])
            .map((e) => PlayerModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}
