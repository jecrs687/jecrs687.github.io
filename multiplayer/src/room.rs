//! Who is in the world, and where.

use std::fmt::Write;
use std::time::{Duration, Instant};

use serde::Deserialize;

use crate::limits::{Bucket, Rate};

/// One person can be each of them; everybody else makes a figure of their own. The game knows the same names (public/world/game/together.js).
pub const CAST: [&str; 10] = ["emma", "dani", "erich", "camilo", "dion", "ysr", "olivia", "glenn", "keith", "daniela"];

/// So many people fit into the world.
pub const MOST_PLAYERS: usize = 24;
pub const PER_VISITOR: usize = 4;
/// A figure is a list of choices (hair, colours, clothes…). What each number means is up to the game.
const MOST_CHOICES: usize = 24;
const CHOICE_END: u8 = 64;
const MOVES: Rate = Rate { per_second: 12.0, burst: 24.0 };
const SILENCE: Duration = Duration::from_secs(30);
/// How long a character waits for its stream, after joining and after the connection broke.
const GRACE: Duration = Duration::from_secs(10);
const TICKET_LIFE: Duration = Duration::from_secs(10);
/// Further apart than this (in metres) people hear of each other once a second instead of ten times.
const NEAR: f64 = 400.0;

/// What a player says about themselves. All of it is numbers, and unknown fields are ignored.
#[derive(Clone, Copy, Debug, Deserialize, PartialEq)]
pub struct Place {
    x: f64,
    y: f64,
    z: f64,
    turn: f64,
    #[serde(default)]
    mode: u8,
    #[serde(default)]
    doing: u8,
    #[serde(default)]
    ride: u8,
    /// 1: does not want to be shown on the others' maps.
    #[serde(default)]
    hidden: u8,
    /// Milliseconds on the player's own clock. The others need it to show an even walk, whatever the network did to it.
    #[serde(default)]
    when: u32,
}

impl Place {
    /// Inside the map, which reaches from the home island over the bay of Naples to Malta.
    pub fn fits(&self) -> bool {
        let within = |value: f64, low: f64, high: f64| value.is_finite() && (low..=high).contains(&value);
        within(self.x, -3_000.0, 60_000.0)
            && within(self.y, -200.0, 6_000.0)
            && within(self.z, -6_000.0, 45_000.0)
            && within(self.turn, -7.0, 7.0)
            && self.mode < 16
            && self.doing < 16
            && self.ride < 16
            && self.hidden < 2
    }

    /// The same place and pose, only told again to show that the player is still there.
    fn repeats(&self, before: &Place) -> bool {
        Place { when: before.when, ..*self } == *before
    }

    fn near(&self, other: &Place) -> bool {
        (self.x - other.x).hypot(self.z - other.z) < NEAR
    }
}

#[derive(Clone, Debug, PartialEq)]
pub enum Figure {
    Cast(usize),
    Own(Vec<u8>),
}

impl Figure {
    pub fn cast(name: &str) -> Option<Self> {
        CAST.iter().position(|known| *known == name).map(Figure::Cast)
    }

    pub fn own(look: Vec<u8>) -> Option<Self> {
        let fits = (1..=MOST_CHOICES).contains(&look.len()) && look.iter().all(|choice| *choice < CHOICE_END);
        fits.then_some(Figure::Own(look))
    }
}

struct Player {
    /// The number the others know this player by. It is never given twice.
    id: u64,
    figure: Figure,
    token: String,
    visitor: u64,
    ticket: Option<(String, Instant)>,
    stream: Option<u64>,
    /// Since when nobody listens for this character.
    alone: Option<Instant>,
    heard: Instant,
    moves: Bucket,
    place: Option<Place>,
    version: u64,
}

#[derive(Debug, PartialEq)]
pub enum No {
    Unknown,
    Taken,
    Full,
    TooMany,
    TooFast,
}

pub struct Pass {
    pub id: u64,
    pub token: String,
    pub ticket: String,
}

/// What one listener has heard so far.
#[derive(Default)]
pub struct Heard {
    roster: u64,
    /// For each seat the newest place told. Versions are never used twice, so a new player in the seat is news.
    versions: [u64; MOST_PLAYERS],
}

pub struct Room {
    players: [Option<Player>; MOST_PLAYERS],
    joined: u64,
    roster: u64,
    version: u64,
    streams: u64,
}

/// 128 random bits. Without them nobody can be let in, so a failure stops the request and not more.
fn secret() -> String {
    let mut bytes = [0u8; 16];
    getrandom::fill(&mut bytes).expect("the system gives no random numbers");
    bytes.iter().fold(String::with_capacity(32), |mut text, byte| {
        let _ = write!(text, "{byte:02x}");
        text
    })
}

/// Takes the same time wherever the difference is.
fn same(one: &str, other: &str) -> bool {
    one.len() == other.len() && one.bytes().zip(other.bytes()).fold(0, |sum, (a, b)| sum | (a ^ b)) == 0
}

impl Room {
    #[allow(clippy::new_without_default)]
    pub fn new() -> Self {
        Room { players: Default::default(), joined: 0, roster: 1, version: 0, streams: 0 }
    }

    pub fn taken(&self) -> Vec<&'static str> {
        let name = |player: &Player| if let Figure::Cast(who) = player.figure { Some(CAST[who]) } else { None };
        self.players.iter().flatten().filter_map(name).collect()
    }

    pub fn people(&self) -> usize {
        self.players.iter().flatten().count()
    }

    pub fn join(&mut self, figure: Figure, visitor: u64, now: Instant) -> Result<Pass, No> {
        self.sweep(now);
        if matches!(figure, Figure::Cast(_)) && self.players.iter().flatten().any(|player| player.figure == figure) {
            return Err(No::Taken);
        }
        if self.players.iter().flatten().filter(|player| player.visitor == visitor).count() >= PER_VISITOR {
            return Err(No::TooMany);
        }
        let seat = self.players.iter_mut().find(|seat| seat.is_none()).ok_or(No::Full)?;
        self.joined += 1;
        let pass = Pass { id: self.joined, token: secret(), ticket: secret() };
        *seat = Some(Player {
            id: pass.id,
            figure,
            token: pass.token.clone(),
            visitor,
            ticket: Some((pass.ticket.clone(), now)),
            stream: None,
            alone: Some(now),
            heard: now,
            moves: Bucket::full(MOVES, now),
            place: None,
            version: 0,
        });
        self.roster += 1;
        Ok(pass)
    }

    fn holder(&mut self, token: &str) -> Option<usize> {
        self.players.iter().position(|player| player.as_ref().is_some_and(|player| same(&player.token, token)))
    }

    /// A new ticket for a stream that broke.
    pub fn ticket(&mut self, token: &str, now: Instant) -> Result<String, No> {
        let who = self.holder(token).ok_or(No::Unknown)?;
        let player = self.players[who].as_mut().ok_or(No::Unknown)?;
        if !player.moves.take(MOVES, now) {
            return Err(No::TooFast);
        }
        let ticket = secret();
        player.ticket = Some((ticket.clone(), now));
        Ok(ticket)
    }

    /// Opens the stream that belongs to a ticket. A ticket works once.
    pub fn listen(&mut self, ticket: &str, now: Instant) -> Result<(usize, u64), No> {
        let fits = |player: &Player| {
            player.ticket.as_ref().is_some_and(|(known, since)| now.saturating_duration_since(*since) < TICKET_LIFE && same(known, ticket))
        };
        let who = self.players.iter().position(|player| player.as_ref().is_some_and(fits)).ok_or(No::Unknown)?;
        self.streams += 1;
        let stream = self.streams;
        if let Some(player) = &mut self.players[who] {
            player.ticket = None;
            player.stream = Some(stream);
            player.alone = None;
            player.heard = now;
        }
        Ok((who, stream))
    }

    pub fn moved(&mut self, token: &str, place: Place, now: Instant) -> Result<(), No> {
        let who = self.holder(token).ok_or(No::Unknown)?;
        let player = self.players[who].as_mut().ok_or(No::Unknown)?;
        if !player.moves.take(MOVES, now) {
            return Err(No::TooFast);
        }
        player.heard = now;
        if !player.place.is_some_and(|before| place.repeats(&before)) {
            self.version += 1;
            player.version = self.version;
            player.place = Some(place);
        }
        Ok(())
    }

    pub fn leave(&mut self, token: &str) {
        if let Some(who) = self.holder(token) {
            self.players[who] = None;
            self.roster += 1;
        }
    }

    pub fn holds(&self, who: usize, stream: u64) -> bool {
        self.players[who].as_ref().is_some_and(|player| player.stream == Some(stream))
    }

    pub fn hung_up(&mut self, who: usize, stream: u64, now: Instant) {
        if let Some(player) = self.players[who].as_mut().filter(|player| player.stream == Some(stream)) {
            player.stream = None;
            player.alone = Some(now);
        }
    }

    /// Frees the characters of everybody who went away without saying so.
    pub fn sweep(&mut self, now: Instant) {
        for slot in &mut self.players {
            let gone = slot.as_ref().is_some_and(|player| {
                now.saturating_duration_since(player.heard) > SILENCE
                    || player.alone.is_some_and(|since| now.saturating_duration_since(since) > GRACE)
            });
            if gone {
                *slot = None;
                self.roster += 1;
            }
        }
    }

    /// Everybody as [number, name or figure].
    fn everybody(&self) -> String {
        let mut text = String::new();
        for player in self.players.iter().flatten() {
            let comma = if text.is_empty() { "" } else { "," };
            let _ = match &player.figure {
                Figure::Cast(who) => write!(text, r#"{comma}[{},"{}"]"#, player.id, CAST[*who]),
                Figure::Own(look) => write!(text, "{comma}[{},{look:?}]", player.id),
            };
        }
        text.replace(' ', "")
    }

    /// The news for one listener, or nothing. It holds only names from the cast and numbers.
    pub fn news(&self, who: usize, heard: &mut Heard, far_too: bool) -> Option<String> {
        let own = self.players[who].as_ref()?.place;
        let mut places = String::new();
        for (other, player) in self.players.iter().enumerate() {
            let Some((player, place)) = player.as_ref().and_then(|player| Some((player, player.place?))) else { continue };
            if other == who || player.version == heard.versions[other] {
                continue;
            }
            if !far_too && !own.is_some_and(|own| own.near(&place)) {
                continue;
            }
            heard.versions[other] = player.version;
            let comma = if places.is_empty() { "" } else { "," };
            let Place { x, y, z, turn, mode, doing, ride, hidden, when } = place;
            let _ = write!(places, r#"{comma}"{}":[{x:.2},{y:.2},{z:.2},{turn:.2},{mode},{doing},{ride},{hidden},{when}]"#, player.id);
        }
        let new_roster = heard.roster != self.roster;
        if places.is_empty() && !new_roster {
            return None;
        }
        let at = format!(r#""at":{{{places}}}"#);
        if !new_roster {
            return Some(format!("{{{at}}}"));
        }
        heard.roster = self.roster;
        Some(format!(r#"{{"here":[{}],{at}}}"#, self.everybody()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(x: f64, z: f64) -> Place {
        Place { x, y: 1.0, z, turn: 0.5, mode: 0, doing: 0, ride: 0, hidden: 0, when: 7 }
    }

    fn cast(name: &str) -> Figure {
        Figure::cast(name).unwrap()
    }

    fn later(start: Instant, seconds: u64) -> Instant {
        start + Duration::from_secs(seconds)
    }

    #[test]
    fn a_character_belongs_to_one_person() {
        let now = Instant::now();
        let mut room = Room::new();
        let pass = room.join(cast("dani"), 1, now).ok().unwrap();
        assert_eq!(room.join(cast("dani"), 2, now).err(), Some(No::Taken));
        assert_eq!(Figure::cast("<b>"), None);
        room.leave(&pass.token);
        assert!(room.join(cast("dani"), 2, now).is_ok());
    }

    #[test]
    fn one_visitor_cannot_take_every_character() {
        let now = Instant::now();
        let mut room = Room::new();
        let joined = CAST.iter().filter(|name| room.join(cast(name), 7, now).is_ok()).count();
        assert_eq!(joined, PER_VISITOR);
        assert!(room.join(cast("daniela"), 8, now).is_ok());
    }

    #[test]
    fn many_can_have_a_figure_of_their_own_until_the_world_is_full() {
        let now = Instant::now();
        let mut room = Room::new();
        let own = || Figure::own(vec![1, 2, 3]).unwrap();
        for visitor in 0..MOST_PLAYERS as u64 {
            assert_eq!(room.join(own(), visitor, now).ok().unwrap().id, visitor + 1);
        }
        assert_eq!(room.join(own(), 99, now).err(), Some(No::Full));
        assert!(room.taken().is_empty() && room.people() == MOST_PLAYERS);
        room.sweep(later(now, 11));
        assert_eq!(room.join(own(), 99, now).ok().unwrap().id, MOST_PLAYERS as u64 + 1);
    }

    #[test]
    fn a_figure_is_a_short_list_of_small_numbers() {
        assert!(Figure::own(vec![63; 24]).is_some());
        for look in [vec![], vec![64], vec![0; 25]] {
            assert_eq!(Figure::own(look), None);
        }
    }

    #[test]
    fn a_ticket_works_once_and_not_for_long() {
        let now = Instant::now();
        let mut room = Room::new();
        let pass = room.join(cast("emma"), 1, now).ok().unwrap();
        assert!(room.listen(&pass.ticket, now).is_ok());
        assert_eq!(room.listen(&pass.ticket, now).err(), Some(No::Unknown));
        let next = room.ticket(&pass.token, now).unwrap();
        assert_eq!(room.listen(&next, later(now, 11)).err(), Some(No::Unknown));
        assert_eq!(room.listen("", now).err(), Some(No::Unknown));
    }

    #[test]
    fn whoever_goes_quiet_is_freed() {
        let now = Instant::now();
        let mut room = Room::new();
        let pass = room.join(cast("emma"), 1, now).ok().unwrap();
        let (who, stream) = room.listen(&pass.ticket, now).unwrap();
        room.sweep(later(now, 29));
        assert_eq!(room.taken(), ["emma"]);
        room.moved(&pass.token, at(1.0, 1.0), later(now, 29)).unwrap();
        room.sweep(later(now, 58));
        assert_eq!(room.taken(), ["emma"]);
        room.hung_up(who, stream, later(now, 58));
        room.sweep(later(now, 59));
        assert_eq!(room.taken(), ["emma"]);
        room.sweep(later(now, 70));
        assert!(room.taken().is_empty());
        assert_eq!(room.moved(&pass.token, at(1.0, 1.0), later(now, 70)).err(), Some(No::Unknown));
    }

    #[test]
    fn a_newer_stream_replaces_the_old_one() {
        let now = Instant::now();
        let mut room = Room::new();
        let pass = room.join(cast("emma"), 1, now).ok().unwrap();
        let (who, old) = room.listen(&pass.ticket, now).unwrap();
        let ticket = room.ticket(&pass.token, now).unwrap();
        let (_, new) = room.listen(&ticket, now).unwrap();
        assert!(!room.holds(who, old) && room.holds(who, new));
        room.hung_up(who, old, now);
        room.sweep(later(now, 20));
        assert!(room.holds(who, new));
    }

    #[test]
    fn news_tells_of_others_and_only_once() {
        let now = Instant::now();
        let mut room = Room::new();
        let emma = room.join(cast("emma"), 1, now).ok().unwrap();
        let dani = room.join(Figure::own(vec![5, 0, 12]).unwrap(), 2, now).ok().unwrap();
        room.moved(&emma.token, at(0.0, 0.0), now).unwrap();
        room.moved(&dani.token, at(3.0, 4.0), now).unwrap();
        let mut heard = Heard::default();
        let news = room.news(0, &mut heard, false).unwrap();
        assert_eq!(news, r#"{"here":[[1,"emma"],[2,[5,0,12]]],"at":{"2":[3.00,1.00,4.00,0.50,0,0,0,0,7]}}"#);
        assert_eq!(room.news(0, &mut heard, true), None);
        room.moved(&dani.token, Place { when: 99, ..at(3.0, 4.0) }, now).unwrap();
        assert_eq!(room.news(0, &mut heard, true), None);
        assert!(!news.contains(&dani.token));
    }

    #[test]
    fn people_far_away_come_once_a_second_but_nothing_is_lost() {
        let now = Instant::now();
        let mut room = Room::new();
        let emma = room.join(cast("emma"), 1, now).ok().unwrap();
        let dani = room.join(cast("dani"), 2, now).ok().unwrap();
        room.moved(&emma.token, at(0.0, 0.0), now).unwrap();
        let mut heard = Heard::default();
        room.news(0, &mut heard, true);
        room.moved(&dani.token, at(40_000.0, 0.0), now).unwrap();
        assert_eq!(room.news(0, &mut heard, false), None);
        assert!(room.news(0, &mut heard, true).unwrap().contains("40000.00"));
    }

    #[test]
    fn moving_too_often_is_refused() {
        let now = Instant::now();
        let mut room = Room::new();
        let pass = room.join(cast("emma"), 1, now).ok().unwrap();
        let through = (0..100).filter(|step| room.moved(&pass.token, at(f64::from(*step), 0.0), now).is_ok()).count();
        assert_eq!(through, 24);
    }

    #[test]
    fn places_outside_the_map_do_not_fit() {
        assert!(at(42_100.0, 22_890.0).fits());
        for place in [at(f64::NAN, 0.0), at(f64::INFINITY, 0.0), at(1e9, 0.0), at(0.0, -1e9), Place { mode: 200, ..at(0.0, 0.0) }] {
            assert!(!place.fits());
        }
    }
}
