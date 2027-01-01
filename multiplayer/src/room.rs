//! Who is in the world, and where.

use std::fmt::Write;
use std::time::{Duration, Instant};

use serde::Deserialize;

use crate::rounds::Rounds;
use crate::server::BUSY;

/// One person can be each of them; everybody else makes a figure of their own. The game knows the same names (public/world/game/together.js).
pub const CAST: [&str; 11] = ["emma", "dani", "alessandro", "erich", "camilo", "dion", "ysr", "olivia", "glenn", "keith", "daniela"];

/// So many people fit into the world.
pub const MOST_PLAYERS: usize = 50;
/// Everybody in one house has the same address.
pub const PER_VISITOR: usize = 12;
/// A figure is a list of choices (hair, colours, clothes…). What each number means is up to the game.
const MOST_CHOICES: usize = 24;
const CHOICE_END: u8 = 64;
const SILENCE: Duration = Duration::from_secs(30);
/// How long a character waits for its player after the connection broke.
const GRACE: Duration = Duration::from_secs(10);
/// The game knows so many reactions: wave, laugh, heart, follow me, let’s race.
const REACTIONS: u8 = 5;
/// Older reactions are not told any more.
const FRESH: Duration = Duration::from_secs(2);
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
    /// Aboard a ferry: which line, and how far its round is. 0 is none. The others then see the ship at the same place.
    #[serde(default)]
    sail: f64,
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
            && within(self.sail, 0.0, 100.0)
    }

    /// The same place and pose, only told again to show that the player is still there.
    fn repeats(&self, before: &Place) -> bool {
        Place { when: before.when, sail: before.sail, ..*self } == *before
    }

    fn near(&self, other: &Place) -> bool {
        (self.x - other.x).hypot(self.z - other.z) < NEAR
    }
}

/// Everything else a player can say. Numbers again, and at most one thing at a time makes sense.
#[derive(Clone, Copy, Debug, Default, Deserialize)]
#[serde(default)]
pub struct Wish {
    /// A reaction.
    say: Option<u8>,
    /// Join or start this game on this course.
    play: Option<(u8, u8)>,
    go: bool,
    quit: bool,
    /// How far they are in the round, when that was, and whether they are done.
    mark: Option<u16>,
    time: Option<u32>,
    done: bool,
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
    line: Option<u64>,
    /// Since when nobody listens for this character.
    alone: Option<Instant>,
    heard: Instant,
    place: Option<Place>,
    version: u64,
    /// The last reaction: which one, when, and its version.
    said: Option<(u8, Instant, u64)>,
}

#[derive(Debug, PartialEq)]
pub enum No {
    Nonsense,
    Taken,
    Full,
    TooMany,
}

impl No {
    pub fn text(&self) -> &'static str {
        match self {
            No::Nonsense => r#"{"ok":false}"#,
            No::Taken => r#"{"ok":false,"taken":true}"#,
            No::Full => r#"{"ok":false,"full":true}"#,
            No::TooMany => BUSY,
        }
    }
}

pub struct Pass {
    pub id: u64,
    pub token: String,
    /// The seat, and the number of the line that speaks for it.
    pub who: usize,
    pub line: u64,
}

/// What one listener has heard so far.
pub struct Heard {
    roster: u64,
    /// For each seat the newest place told. Versions are never used twice, so a new player in the seat is news.
    versions: [u64; MOST_PLAYERS],
    said: u64,
    rounds: u64,
}

impl Default for Heard {
    fn default() -> Self {
        Heard { roster: 0, versions: [0; MOST_PLAYERS], said: 0, rounds: 0 }
    }
}

pub struct Room {
    players: [Option<Player>; MOST_PLAYERS],
    joined: u64,
    roster: u64,
    version: u64,
    lines: u64,
    rounds: Rounds,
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
        Room { players: std::array::from_fn(|_| None), joined: 0, roster: 1, version: 0, lines: 0, rounds: Rounds::default() }
    }

    pub fn taken(&self) -> Vec<&'static str> {
        let name = |player: &Player| if let Figure::Cast(who) = player.figure { Some(CAST[who]) } else { None };
        self.players.iter().flatten().filter_map(name).collect()
    }

    pub fn people(&self) -> usize {
        self.players.iter().flatten().count()
    }

    /// With the token of somebody who is here already the seat stays the same: they come back, or change their figure.
    pub fn join(&mut self, figure: Figure, visitor: u64, token: Option<&str>, now: Instant) -> Result<Pass, No> {
        self.sweep(now);
        let before = token.and_then(|token| self.players.iter().position(|player| player.as_ref().is_some_and(|player| same(&player.token, token))));
        let others = || self.players.iter().enumerate().filter(|(who, _)| Some(*who) != before).filter_map(|(_, player)| player.as_ref());
        if matches!(figure, Figure::Cast(_)) && others().any(|player| player.figure == figure) {
            return Err(No::Taken);
        }
        if others().filter(|player| player.visitor == visitor).count() >= PER_VISITOR {
            return Err(No::TooMany);
        }
        let who = before.or_else(|| self.players.iter().position(Option::is_none)).ok_or(No::Full)?;
        let token = secret();
        let old = self.players[who].take();
        let id = match &old {
            Some(old) if old.figure == figure => old.id,
            _ => {
                self.joined += 1;
                self.roster += 1;
                self.joined
            }
        };
        let replaced = old.as_ref().map(|old| old.id).filter(|old| *old != id);
        self.lines += 1;
        self.version += 1;
        self.players[who] = Some(Player {
            id,
            figure,
            token: token.clone(),
            visitor,
            line: Some(self.lines),
            alone: None,
            heard: now,
            place: old.and_then(|old| old.place),
            version: self.version,
            said: None,
        });
        if let Some(gone) = replaced {
            self.rounds.quit(gone, now);
        }
        Ok(Pass { id, token, who, line: self.lines })
    }

    fn on_line(&mut self, who: usize, line: u64) -> Option<&mut Player> {
        self.players[who].as_mut().filter(|player| player.line == Some(line))
    }

    pub fn moved(&mut self, who: usize, line: u64, place: Place, now: Instant) {
        let version = self.version + 1;
        let Some(player) = self.on_line(who, line) else { return };
        player.heard = now;
        if !player.place.is_some_and(|before| place.repeats(&before)) {
            player.version = version;
            player.place = Some(place);
            self.version = version;
        }
    }

    pub fn wished(&mut self, who: usize, line: u64, wish: Wish, now: Instant) {
        let version = self.version + 1;
        let Some(player) = self.on_line(who, line) else { return };
        let id = player.id;
        if let Some(what) = wish.say.filter(|what| (1..=REACTIONS).contains(what)) {
            player.said = Some((what, now, version));
            self.version = version;
        }
        if wish.quit {
            self.rounds.quit(id, now);
        }
        if let Some((game, course)) = wish.play {
            self.rounds.play(id, game, course, now);
        }
        if wish.go {
            self.rounds.go(id, now);
        }
        if let Some(mark) = wish.mark {
            self.rounds.mark(id, mark, wish.time, wish.done, now);
        }
    }

    /// Goes on with the games.
    pub fn tick(&mut self, now: Instant) {
        let players = &self.players;
        self.rounds.tick(now, |id| {
            let place = players.iter().flatten().find(|player| player.id == id)?.place?;
            Some((place.x, place.y, place.z))
        });
    }

    pub fn leave(&mut self, who: usize, line: u64, now: Instant) {
        if let Some(id) = self.on_line(who, line).map(|player| player.id) {
            self.players[who] = None;
            self.roster += 1;
            self.rounds.quit(id, now);
        }
    }

    pub fn holds(&self, who: usize, line: u64) -> bool {
        self.players[who].as_ref().is_some_and(|player| player.line == Some(line))
    }

    pub fn hung_up(&mut self, who: usize, line: u64, now: Instant) {
        if let Some(player) = self.on_line(who, line) {
            player.line = None;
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
            if gone && let Some(player) = slot.take() {
                self.rounds.quit(player.id, now);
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
    pub fn news(&self, who: usize, heard: &mut Heard, far_too: bool, now: Instant) -> Option<String> {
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
            let Place { x, y, z, turn, mode, doing, ride, hidden, when, sail } = place;
            let _ = write!(places, r#"{comma}"{}":[{x:.2},{y:.2},{z:.2},{turn:.2},{mode},{doing},{ride},{hidden},{when}"#, player.id);
            if sail > 0.0 {
                let _ = write!(places, ",{sail:.5}");
            }
            places.push(']');
        }
        let mut said = String::new();
        for (other, player) in self.players.iter().enumerate() {
            let Some((id, (what, when, version))) = player.as_ref().and_then(|player| Some((player.id, player.said?))) else { continue };
            if other != who && version > heard.said && now.saturating_duration_since(when) < FRESH {
                let comma = if said.is_empty() { "" } else { "," };
                let _ = write!(said, "{comma}[{id},{what}]");
            }
        }
        heard.said = self.version;
        let new_roster = heard.roster != self.roster;
        let new_rounds = heard.rounds != self.rounds.version;
        if places.is_empty() && said.is_empty() && !new_roster && !new_rounds {
            return None;
        }
        let mut news = String::from("{");
        if new_roster {
            heard.roster = self.roster;
            let _ = write!(news, r#""here":[{}],"#, self.everybody());
        }
        if new_rounds {
            heard.rounds = self.rounds.version;
            let _ = write!(news, r#""rounds":[{}],"#, self.rounds.text(now));
        }
        if !said.is_empty() {
            let _ = write!(news, r#""said":[{said}],"#);
        }
        let _ = write!(news, r#""at":{{{places}}}}}"#);
        Some(news)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(x: f64, z: f64) -> Place {
        Place { x, y: 1.0, z, turn: 0.5, mode: 0, doing: 0, ride: 0, hidden: 0, when: 7, sail: 0.0 }
    }

    fn cast(name: &str) -> Figure {
        Figure::cast(name).unwrap()
    }

    fn later(start: Instant, seconds: u64) -> Instant {
        start + Duration::from_secs(seconds)
    }

    fn enter(room: &mut Room, figure: Figure, visitor: u64, now: Instant) -> Pass {
        room.join(figure, visitor, None, now).ok().unwrap()
    }

    fn own() -> Figure {
        Figure::own(vec![1, 2, 3]).unwrap()
    }

    #[test]
    fn a_character_belongs_to_one_person() {
        let now = Instant::now();
        let mut room = Room::new();
        let pass = enter(&mut room, cast("dani"), 1, now);
        assert_eq!(room.join(cast("dani"), 2, None, now).err(), Some(No::Taken));
        assert_eq!(room.join(cast("dani"), 2, Some("guess"), now).err(), Some(No::Taken));
        assert_eq!(Figure::cast("<b>"), None);
        room.leave(pass.who, pass.line, now);
        assert!(room.join(cast("dani"), 2, None, now).is_ok());
    }

    #[test]
    fn one_visitor_cannot_fill_the_world() {
        let now = Instant::now();
        let mut room = Room::new();
        let passes: Vec<_> = (0..PER_VISITOR).map(|_| enter(&mut room, own(), 7, now)).collect();
        assert_eq!(room.join(own(), 7, None, now).err(), Some(No::TooMany));
        assert!(room.join(cast("emma"), 7, Some(&passes[3].token), now).is_ok(), "changing is still possible");
        assert!(room.join(own(), 8, None, now).is_ok());
    }

    #[test]
    fn many_can_have_a_figure_of_their_own_until_the_world_is_full() {
        let now = Instant::now();
        let mut room = Room::new();
        for visitor in 0..MOST_PLAYERS as u64 {
            assert_eq!(enter(&mut room, own(), visitor, now).id, visitor + 1);
        }
        assert_eq!(room.join(own(), 99, None, now).err(), Some(No::Full));
        assert!(room.taken().is_empty() && room.people() == MOST_PLAYERS);
        assert_eq!(enter(&mut room, own(), 99, later(now, 31)).id, MOST_PLAYERS as u64 + 1);
    }

    #[test]
    fn a_figure_is_a_short_list_of_small_numbers() {
        assert!(Figure::own(vec![63; 24]).is_some());
        for look in [vec![], vec![64], vec![0; 25]] {
            assert_eq!(Figure::own(look), None);
        }
    }

    #[test]
    fn whoever_goes_quiet_is_freed() {
        let now = Instant::now();
        let mut room = Room::new();
        let Pass { who, line, .. } = enter(&mut room, cast("emma"), 1, now);
        room.sweep(later(now, 29));
        assert_eq!(room.taken(), ["emma"]);
        room.moved(who, line, at(1.0, 1.0), later(now, 29));
        room.sweep(later(now, 58));
        assert_eq!(room.taken(), ["emma"]);
        room.hung_up(who, line, later(now, 58));
        room.sweep(later(now, 59));
        assert_eq!(room.taken(), ["emma"]);
        room.sweep(later(now, 70));
        assert!(room.taken().is_empty() && !room.holds(who, line));
    }

    #[test]
    fn whoever_comes_back_is_the_same_person() {
        let now = Instant::now();
        let mut room = Room::new();
        let old = enter(&mut room, cast("emma"), 1, now);
        room.moved(old.who, old.line, at(3.0, 4.0), now);
        let new = room.join(cast("emma"), 5, Some(&old.token), now).ok().unwrap();
        assert!(new.id == old.id && new.who == old.who && new.token != old.token);
        assert!(!room.holds(old.who, old.line) && room.holds(new.who, new.line));
        // whatever still comes from the old line changes nothing
        room.moved(old.who, old.line, at(9.0, 9.0), now);
        room.hung_up(old.who, old.line, now);
        room.leave(old.who, old.line, now);
        room.sweep(later(now, 20));
        assert!(room.holds(new.who, new.line));
        assert_eq!(room.join(cast("emma"), 5, Some(&old.token), now).err(), Some(No::Taken));
    }

    #[test]
    fn a_new_figure_is_a_new_person_in_the_same_place() {
        let now = Instant::now();
        let mut room = Room::new();
        let dani = enter(&mut room, cast("dani"), 2, now);
        let emma = enter(&mut room, cast("emma"), 1, now);
        room.moved(emma.who, emma.line, at(3.0, 4.0), now);
        let mut heard = Heard::default();
        room.news(dani.who, &mut heard, true, now);
        assert_eq!(room.join(cast("dani"), 1, Some(&emma.token), now).err(), Some(No::Taken));
        assert!(room.holds(emma.who, emma.line), "a refused change leaves everything as it was");
        room.join(own(), 1, Some(&emma.token), now).ok().unwrap();
        let news = room.news(dani.who, &mut heard, true, now).unwrap();
        assert_eq!(news, r#"{"here":[[1,"dani"],[3,[1,2,3]]],"at":{"3":[3.00,1.00,4.00,0.50,0,0,0,0,7]}}"#);
    }

    #[test]
    fn news_tells_of_others_and_only_once() {
        let now = Instant::now();
        let mut room = Room::new();
        let emma = enter(&mut room, cast("emma"), 1, now);
        let dani = enter(&mut room, Figure::own(vec![5, 0, 12]).unwrap(), 2, now);
        room.moved(emma.who, emma.line, at(0.0, 0.0), now);
        room.moved(dani.who, dani.line, at(3.0, 4.0), now);
        let mut heard = Heard::default();
        let news = room.news(0, &mut heard, false, now).unwrap();
        assert_eq!(news, r#"{"here":[[1,"emma"],[2,[5,0,12]]],"at":{"2":[3.00,1.00,4.00,0.50,0,0,0,0,7]}}"#);
        assert_eq!(room.news(0, &mut heard, true, now), None);
        room.moved(dani.who, dani.line, Place { when: 99, ..at(3.0, 4.0) }, now);
        assert_eq!(room.news(0, &mut heard, true, now), None);
        assert!(!news.contains(&dani.token));
    }

    /// The buffer of a line holds 64 KB (sockets.rs). Everybody at once, all in one game and reacting, is far below that.
    #[test]
    fn the_longest_news_fits_well() {
        let now = Instant::now();
        let mut room = Room::new();
        let mut last = None;
        for visitor in 0..MOST_PLAYERS as u64 {
            let look = Figure::own(vec![63; MOST_CHOICES]).unwrap();
            let pass = enter(&mut room, look, visitor, now);
            room.moved(pass.who, pass.line, Place { y: 123.45, turn: -3.05, mode: 8, when: 4_000_000_000, ..at(42_123.45, 22_123.45) }, now);
            room.wished(pass.who, pass.line, Wish { say: Some(3), play: Some((1, 0)), ..Wish::default() }, now);
            last = Some(pass);
        }
        let news = room.news(last.unwrap().who, &mut Heard::default(), true, now).unwrap();
        assert!(news.contains("rounds") && news.contains("said"));
        assert!((4_000..16_000).contains(&news.len()), "{} bytes", news.len());
    }

    #[test]
    fn reactions_are_told_once_while_they_are_new() {
        let now = Instant::now();
        let mut room = Room::new();
        let emma = enter(&mut room, cast("emma"), 1, now);
        let dani = enter(&mut room, cast("dani"), 2, now);
        let (mut one, mut two) = (Heard::default(), Heard::default());
        room.news(dani.who, &mut one, true, now);
        let say = |what| Wish { say: Some(what), ..Wish::default() };
        room.wished(emma.who, emma.line, say(3), now);
        assert_eq!(room.news(dani.who, &mut one, true, now).unwrap(), r#"{"said":[[1,3]],"at":{}}"#);
        assert_eq!(room.news(dani.who, &mut one, true, now), None);
        assert!(!room.news(emma.who, &mut Heard::default(), true, now).unwrap().contains("said"), "not to oneself");
        assert!(!room.news(dani.who, &mut two, true, later(now, 3)).unwrap().contains("said"), "not to somebody who comes later");
        for what in [0, 6, 255] {
            room.wished(emma.who, emma.line, say(what), now);
        }
        assert_eq!(room.news(dani.who, &mut one, true, now), None);
    }

    #[test]
    fn whoever_leaves_or_changes_leaves_their_round_too() {
        let now = Instant::now();
        let mut room = Room::new();
        let emma = enter(&mut room, cast("emma"), 1, now);
        let dani = enter(&mut room, cast("dani"), 2, now);
        let play = Wish { play: Some((1, 2)), ..Wish::default() };
        room.wished(emma.who, emma.line, play, now);
        room.wished(dani.who, dani.line, play, now);
        let mut heard = Heard::default();
        assert!(room.news(dani.who, &mut heard, true, now).unwrap().contains(r#""rounds":[[1,1,2,0,-30000,0,[[1,0,0,0],[2,0,0,0]]]]"#));
        let again = room.join(cast("emma"), 1, Some(&emma.token), now).ok().unwrap();
        assert_eq!(room.news(dani.who, &mut heard, true, now), None, "the same person after a broken connection");
        room.join(own(), 1, Some(&again.token), now).ok().unwrap();
        assert!(room.news(dani.who, &mut heard, true, now).unwrap().contains("[[2,0,0,0]]"));
        room.leave(dani.who, dani.line, now);
        assert!(room.rounds.text(now).is_empty());
    }

    #[test]
    fn people_far_away_come_once_a_second_but_nothing_is_lost() {
        let now = Instant::now();
        let mut room = Room::new();
        let emma = enter(&mut room, cast("emma"), 1, now);
        let dani = enter(&mut room, cast("dani"), 2, now);
        room.moved(emma.who, emma.line, at(0.0, 0.0), now);
        let mut heard = Heard::default();
        room.news(0, &mut heard, true, now);
        room.moved(dani.who, dani.line, at(40_000.0, 0.0), now);
        assert_eq!(room.news(0, &mut heard, false, now), None);
        assert!(room.news(0, &mut heard, true, now).unwrap().contains("40000.00"));
    }

    #[test]
    fn places_outside_the_map_do_not_fit() {
        assert!(at(42_100.0, 22_890.0).fits());
        for place in [at(f64::NAN, 0.0), at(f64::INFINITY, 0.0), at(1e9, 0.0), at(0.0, -1e9), Place { mode: 200, ..at(0.0, 0.0) }] {
            assert!(!place.fits());
        }
    }
}
