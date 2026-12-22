use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AvatarItem {
    pub id: String,
    pub category: String,
    pub name: String,
    pub icon: String,
    pub color: String,
    pub price_coins: i32,
    pub is_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct User {
    pub id: String,
    pub username: String,
    pub email: Option<String>,
    pub auth_provider: String,
    pub role: String,
    pub coins: i32,
    pub gems: i32,
    pub level: i32,
    pub xp: i32,
    #[serde(default)]
    pub wins: i32,
    #[serde(default)]
    pub games_played: i32,
    #[serde(default = "default_one")]
    pub streak: i32,
    pub created_at: String,
    pub last_login_at: String,
}

fn default_one() -> i32 {
    1
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Session {
    pub token: String,
    pub user_id: String,
    pub created_at: String,
    pub expires_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub user_id: String,
    pub display_name: String,
    #[serde(default)]
    pub bio: String,
    pub avatar_id: String,
    pub hat_id: Option<String>,
    pub frame_id: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserSettings {
    pub user_id: String,
    pub master_volume: i32,
    pub sfx_enabled: bool,
    pub ui_sound_enabled: bool,
    pub bgm_enabled: bool,
    pub haptics_enabled: bool,
    pub mic_device_id: String,
    pub noise_suppression: String,
    pub voice_volume: i32,
    pub allow_spectators: bool,
    pub spectators_hear_voice: bool,
}

impl UserSettings {
    pub fn default_for(user_id: String) -> Self {
        Self {
            user_id,
            master_volume: 80,
            sfx_enabled: true,
            ui_sound_enabled: true,
            bgm_enabled: true,
            haptics_enabled: true,
            mic_device_id: "default".into(),
            noise_suppression: "strong".into(),
            voice_volume: 100,
            allow_spectators: true,
            spectators_hear_voice: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatMessage {
    pub id: String,
    pub scope: String,
    pub room_code: Option<String>,
    pub user_id: Option<String>,
    pub display_name: String,
    pub text: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Friendship {
    pub id: String,
    pub from_user_id: String,
    pub to_user_id: String,
    pub status: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyClaim {
    pub user_id: String,
    pub date_key: String,
    pub reward_coins: i32,
    pub claimed_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MatchRecord {
    pub id: String,
    pub room_code: String,
    pub game_id: String,
    pub expansions: Vec<String>,
    pub winner_team: String,
    pub winner_label: String,
    pub rounds: i32,
    pub players: Vec<serde_json::Value>,
    pub ended_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct DbData {
    #[serde(default)]
    pub users: Vec<User>,
    #[serde(default)]
    pub sessions: Vec<Session>,
    #[serde(default)]
    pub profiles: Vec<Profile>,
    #[serde(default)]
    pub settings: Vec<UserSettings>,
    #[serde(default)]
    pub friendships: Vec<Friendship>,
    #[serde(default)]
    pub chat_messages: Vec<ChatMessage>,
    #[serde(default)]
    pub matches: Vec<MatchRecord>,
    #[serde(default)]
    pub daily_claims: Vec<DailyClaim>,
}

pub fn default_avatars() -> Vec<AvatarItem> {
    vec![
        AvatarItem { id: "av_navy_01".into(), category: "base_avatar".into(), name: "Thủy Thủ Hải Quân".into(), icon: "navy".into(), color: "#1B4965".into(), price_coins: 0, is_default: true },
        AvatarItem { id: "av_pirate_01".into(), category: "base_avatar".into(), name: "Hải Tặc Tự Do".into(), icon: "pirate".into(), color: "#6E2525".into(), price_coins: 0, is_default: true },
        AvatarItem { id: "av_navigator_01".into(), category: "base_avatar".into(), name: "Hoa Tiêu Biển".into(), icon: "compass".into(), color: "#1B5E52".into(), price_coins: 0, is_default: true },
        AvatarItem { id: "av_admiral_01".into(), category: "base_avatar".into(), name: "Đô Đốc Vàng".into(), icon: "admiral".into(), color: "#7D5A18".into(), price_coins: 0, is_default: true },
        AvatarItem { id: "hat_tricorn".into(), category: "hat".into(), name: "Mũ Ba Sừng Đen".into(), icon: "hat_pirate".into(), color: "#243044".into(), price_coins: 450, is_default: false },
        AvatarItem { id: "hat_admiral".into(), category: "hat".into(), name: "Mũ Đô Đốc Vàng".into(), icon: "hat_navy".into(), color: "#C99732".into(), price_coins: 500, is_default: false },
        AvatarItem { id: "fr_brass_helm".into(), category: "frame".into(), name: "Khung Bánh Lái Vàng".into(), icon: "frame_gold".into(), color: "#E4B44B".into(), price_coins: 1200, is_default: false },
        AvatarItem { id: "fr_teal_wave".into(), category: "frame".into(), name: "Khung Sóng Ngọc".into(), icon: "frame_teal".into(), color: "#2A9D8F".into(), price_coins: 600, is_default: false },
    ]
}

pub struct HubStore {
    path: PathBuf,
    pub data: DbData,
}

impl HubStore {
    pub fn load(path: PathBuf) -> Self {
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        let data = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<DbData>(&s).ok())
            .unwrap_or_default();
        Self { path, data }
    }

    /// Ghi file atomic (.tmp -> rename) để tránh hỏng trắng hub_db.json khi crash đột ngột.
    pub fn save(&self) {
        if let Ok(json) = serde_json::to_string_pretty(&self.data) {
            let tmp_path = self.path.with_extension(format!("{}.tmp", std::process::id()));
            if fs::write(&tmp_path, json).is_ok() {
                if fs::rename(&tmp_path, &self.path).is_err() {
                    let _ = fs::remove_file(&tmp_path);
                }
            }
        }
    }

    pub fn is_admin_user(&self, user_id: &str) -> bool {
        let Some(user) = self.data.users.iter().find(|u| u.id == user_id) else {
            return false;
        };
        if user.role == "admin" {
            return true;
        }
        if user.auth_provider != "google" {
            return false;
        }
        let Some(email) = &user.email else {
            return false;
        };
        let raw = std::env::var("ADMIN_EMAILS").unwrap_or_default();
        raw.split(',')
            .map(|s| s.trim().to_lowercase())
            .filter(|s| !s.is_empty())
            .any(|allowed| allowed == email.to_lowercase())
    }

    pub fn account_bundle(&self, user_id: &str) -> Option<serde_json::Value> {
        let user = self.data.users.iter().find(|u| u.id == user_id)?;
        let profile = self.data.profiles.iter().find(|p| p.user_id == user_id);
        let settings = self
            .data
            .settings
            .iter()
            .find(|s| s.user_id == user_id)
            .cloned()
            .unwrap_or_else(|| UserSettings::default_for(user_id.into()));
        Some(serde_json::json!({ "user": user, "profile": profile, "settings": settings }))
    }

    pub fn user_by_token(&self, token: &str) -> Option<serde_json::Value> {
        let user_id = self.user_id_by_token(token)?;
        self.account_bundle(&user_id)
    }

    pub fn user_id_by_token(&self, token: &str) -> Option<String> {
        let session = self.data.sessions.iter().find(|s| s.token == token)?;
        let expires_at = chrono::DateTime::parse_from_rfc3339(&session.expires_at).ok()?;
        if expires_at.with_timezone(&chrono::Utc) <= chrono::Utc::now() {
            return None;
        }
        Some(session.user_id.clone())
    }

    pub fn create_session(&mut self, user_id: &str) -> (String, serde_json::Value) {
        let token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
        let now = chrono::Utc::now();
        self.data.sessions.push(Session {
            token: token.clone(),
            user_id: user_id.into(),
            created_at: now.to_rfc3339(),
            expires_at: (now + chrono::Duration::days(7)).to_rfc3339(),
        });
        self.save();
        let bundle = self.account_bundle(user_id).unwrap();
        (token, bundle)
    }

    pub fn create_guest(&mut self, display_name: Option<String>) -> (String, serde_json::Value) {
        let id = Uuid::new_v4().to_string();
        let num = (chrono::Utc::now().timestamp_subsec_millis() % 8999) + 1000;
        let username = format!("guest_{num}");
        let now = chrono::Utc::now().to_rfc3339();
        self.data.users.push(User {
            id: id.clone(),
            username,
            email: None,
            auth_provider: "guest".into(),
            role: "player".into(),
            coins: 500,
            gems: 20,
            level: 1,
            xp: 0,
            wins: 0,
            games_played: 0,
            streak: 1,
            created_at: now.clone(),
            last_login_at: now.clone(),
        });
        self.data.profiles.push(Profile {
            user_id: id.clone(),
            display_name: display_name
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| format!("Thuyền viên {num}")),
            bio: String::new(),
            avatar_id: "av_navy_01".into(),
            hat_id: None,
            frame_id: Some("fr_teal_wave".into()),
            updated_at: now,
        });
        self.data.settings.push(UserSettings::default_for(id.clone()));
        self.create_session(&id)
    }

    pub fn find_or_create_google(&mut self, email: &str, name: Option<String>) -> (String, serde_json::Value) {
        let normalized = email.trim().to_lowercase();
        let now = chrono::Utc::now().to_rfc3339();
        if let Some(u) = self
            .data
            .users
            .iter_mut()
            .find(|u| u.email.as_deref() == Some(&normalized) && u.auth_provider == "google")
        {
            u.last_login_at = now;
            let uid = u.id.clone();
            return self.create_session(&uid);
        }
        let id = Uuid::new_v4().to_string();
        let base: String = normalized
            .split('@')
            .next()
            .unwrap_or("captain")
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '_')
            .take(18)
            .collect();
        let username = if self.data.users.iter().any(|u| u.username == base) {
            format!("{}_{}", base, (chrono::Utc::now().timestamp_subsec_millis() % 899) + 100)
        } else {
            base.clone()
        };
        self.data.users.push(User {
            id: id.clone(),
            username: username.clone(),
            email: Some(normalized),
            auth_provider: "google".into(),
            role: "player".into(),
            coins: 1200,
            gems: 50,
            level: 1,
            xp: 0,
            wins: 0,
            games_played: 0,
            streak: 1,
            created_at: now.clone(),
            last_login_at: now.clone(),
        });
        self.data.profiles.push(Profile {
            user_id: id.clone(),
            display_name: name.filter(|s| !s.trim().is_empty()).unwrap_or(username),
            bio: String::new(),
            avatar_id: "av_admiral_01".into(),
            hat_id: Some("hat_admiral".into()),
            frame_id: Some("fr_brass_helm".into()),
            updated_at: now,
        });
        self.data.settings.push(UserSettings::default_for(id.clone()));
        self.create_session(&id)
    }

    pub fn add_chat(&mut self, scope: &str, room_code: Option<String>, user_id: Option<String>, display_name: String, text: &str) -> Option<ChatMessage> {
        let clean = text.trim();
        if clean.is_empty() {
            return None;
        }
        let msg = ChatMessage {
            id: Uuid::new_v4().to_string(),
            scope: scope.into(),
            room_code,
            user_id,
            display_name,
            text: clean.chars().take(300).collect(),
            created_at: chrono::Utc::now().to_rfc3339(),
        };
        self.data.chat_messages.push(msg.clone());
        if self.data.chat_messages.len() > 500 {
            self.data.chat_messages.remove(0);
        }
        self.save();
        Some(msg)
    }

    pub fn record_match(&mut self, rec: MatchRecord) {
        for p in &rec.players {
            let is_bot = p.get("isBot").and_then(|v| v.as_bool()).unwrap_or(true);
            let won = p.get("won").and_then(|v| v.as_bool()).unwrap_or(false);
            let Some(uid) = p.get("userId").and_then(|v| v.as_str()) else { continue; };
            if is_bot {
                continue;
            }
            if let Some(u) = self.data.users.iter_mut().find(|u| u.id == uid) {
                u.games_played += 1;
                if won {
                    u.wins += 1;
                    u.coins += 120;
                    u.xp += 100;
                } else {
                    u.coins += 40;
                    u.xp += 35;
                }
                u.level = 1 + (u.xp / 250);
            }
        }
        self.data.matches.push(rec);
        self.save();
    }

    pub fn leaderboard(&self) -> Vec<serde_json::Value> {
        let mut list: Vec<&User> = self.data.users.iter().collect();
        list.sort_by(|a, b| b.wins.cmp(&a.wins).then(b.xp.cmp(&a.xp)));
        list.into_iter()
            .take(20)
            .map(|u| {
                let p = self.data.profiles.iter().find(|x| x.user_id == u.id);
                serde_json::json!({
                    "userId": u.id,
                    "username": u.username,
                    "displayName": p.map(|x| x.display_name.as_str()).unwrap_or(&u.username),
                    "avatarId": p.map(|x| x.avatar_id.as_str()).unwrap_or("av_navy_01"),
                    "level": u.level,
                    "xp": u.xp,
                    "wins": u.wins,
                    "gamesPlayed": u.games_played,
                })
            })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::{DbData, HubStore, Session};
    use std::path::PathBuf;

    fn store_with_session(expires_at: &str) -> HubStore {
        HubStore {
            path: PathBuf::from("test-hub-store.json"),
            data: DbData {
                sessions: vec![Session {
                    token: "test-token".into(),
                    user_id: "user-1".into(),
                    created_at: "2026-01-01T00:00:00Z".into(),
                    expires_at: expires_at.into(),
                }],
                ..DbData::default()
            },
        }
    }

    #[test]
    fn rejects_expired_sessions() {
        let store = store_with_session("2020-01-01T00:00:00Z");
        assert_eq!(store.user_id_by_token("test-token"), None);
    }

    #[test]
    fn accepts_unexpired_sessions() {
        let store = store_with_session("2099-01-01T00:00:00Z");
        assert_eq!(store.user_id_by_token("test-token"), Some("user-1".into()));
    }
}
