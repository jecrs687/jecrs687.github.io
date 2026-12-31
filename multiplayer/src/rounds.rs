//! Games that several people play at the same time: races, hide and seek, and the dance. The server invites, starts and
//! ends them and keeps the results. What a course looks like and how points are made is up to the game.

use std::fmt::Write;
use std::time::{Duration, Instant};

pub const RACE: u8 = 1;
pub const HIDE: u8 = 2;
pub const DANCE: u8 = 3;
/// So many races, hiding places and dance floors the game has at most.
const COURSES: u8 = 8;
const MOST_ROUNDS: usize = 6;

/// Everybody hears of a new round and has so long to come.
const INVITING: Duration = Duration::from_secs(30);
/// The one who invited may start earlier. That much is left for the countdown.
const COUNTDOWN: Duration = Duration::from_secs(4);
/// Whoever comes later than this before the start would not be there in time.
const TOO_LATE: Duration = Duration::from_secs(2);
/// The results stay for so long.
const RESULTS: Duration = Duration::from_secs(12);

const LONGEST_RACE: Duration = Duration::from_secs(240);
/// Once somebody has won, the others have so long to arrive.
const STRAGGLERS: Duration = Duration::from_secs(45);
/// The seeker looks away first.
pub const HIDING: Duration = Duration::from_secs(30);
const SEEKING: Duration = Duration::from_secs(180);
/// How close the seeker has to come, in metres: along the ground, and up or down.
const CAUGHT: (f64, f64) = (1.7, 1.6);
/// 128 beats of the song and a moment for the last points to arrive.
const SONG: Duration = Duration::from_millis(67_000);

/// Somebody's place: x, y, z.
pub type Spot = (f64, f64, f64);

#[derive(Clone, Copy, Debug, PartialEq)]
enum Phase {
    Inviting,
    Running,
    Over,
}

struct Member {
    id: u64,
    /// Race: gates passed. Hide and seek: 1 when found. Dance: points.
    mark: u16,
    /// Milliseconds since the start, when the mark was made.
    time: u32,
    done: bool,
}

struct Round {
    id: u64,
    game: u8,
    course: u8,
    phase: Phase,
    /// The start, also while it is still to come.
    start: Instant,
    /// The end, once it is over.
    end: Instant,
    /// The first one who arrived.
    won: Option<Instant>,
    seeker: u64,
    people: Vec<Member>,
}

impl Round {
    fn close(&mut self, now: Instant) {
        self.phase = Phase::Over;
        self.end = now;
    }

    /// Everybody who does not seek.
    fn hiders(&mut self) -> impl Iterator<Item = &mut Member> {
        let seeker = self.seeker;
        self.people.iter_mut().filter(move |member| member.id != seeker)
    }
}

#[derive(Default)]
pub struct Rounds {
    list: Vec<Round>,
    made: u64,
    /// Goes up with every change, so that listeners hear of it once.
    pub version: u64,
}

fn millis(time: Duration) -> u32 {
    u32::try_from(time.as_millis()).unwrap_or(u32::MAX)
}

/// Any of them, as fair as it has to be for a game.
fn one_of(count: usize) -> usize {
    let mut byte = [0u8; 4];
    getrandom::fill(&mut byte).expect("the system gives no random numbers");
    u32::from_le_bytes(byte) as usize % count
}

impl Rounds {
    /// Joins the round that is being prepared, or invites to a new one.
    pub fn play(&mut self, id: u64, game: u8, course: u8, now: Instant) {
        if !(RACE..=DANCE).contains(&game) || course >= COURSES {
            return;
        }
        let at = self.list.iter().position(|round| round.phase != Phase::Over && (round.game, round.course) == (game, course));
        let open = at.is_none_or(|at| {
            let round = &self.list[at];
            round.phase == Phase::Inviting && round.start.saturating_duration_since(now) > TOO_LATE
        });
        if !open || at.is_some_and(|at| self.list[at].people.iter().any(|member| member.id == id)) {
            return;
        }
        if at.is_none() && self.list.iter().filter(|round| round.phase != Phase::Over).count() >= MOST_ROUNDS {
            return;
        }
        let member = Member { id, mark: 0, time: 0, done: false };
        match at {
            Some(at) => {
                let round = self.list[at].id;
                self.quit(id, now);
                if let Some(round) = self.list.iter_mut().find(|other| other.id == round) {
                    round.people.push(member);
                }
            }
            None => {
                self.quit(id, now);
                self.made += 1;
                let start = now + INVITING;
                self.list.push(Round {
                    id: self.made, game, course, phase: Phase::Inviting, start, end: start, won: None, seeker: 0, people: vec![member],
                });
            }
        }
        self.version += 1;
    }

    /// Whoever invited does not want to wait any longer.
    pub fn go(&mut self, id: u64, now: Instant) {
        for round in &mut self.list {
            let first = round.people.first().is_some_and(|member| member.id == id);
            if first && round.phase == Phase::Inviting && round.start > now + COUNTDOWN {
                round.start = now + COUNTDOWN;
                self.version += 1;
            }
        }
    }

    pub fn quit(&mut self, id: u64, now: Instant) {
        for round in self.list.iter_mut().filter(|round| round.phase != Phase::Over) {
            let before = round.people.len();
            round.people.retain(|member| member.id != id);
            if round.people.len() == before {
                continue;
            }
            self.version += 1;
            if round.phase == Phase::Running && round.seeker == id {
                round.close(now);
            }
        }
        self.list.retain(|round| !round.people.is_empty());
    }

    /// A gate, some points, or the end of it. Marks only go up.
    pub fn mark(&mut self, id: u64, mark: u16, time: Option<u32>, done: bool, now: Instant) {
        for round in self.list.iter_mut().filter(|round| round.phase == Phase::Running) {
            let since = millis(now.saturating_duration_since(round.start));
            let seeker = round.seeker;
            let Some(member) = round.people.iter_mut().find(|member| member.id == id && !member.done && member.id != seeker) else { continue };
            if mark < member.mark || (mark == member.mark && !done) {
                continue;
            }
            member.mark = mark;
            // their own clock is fairer than the way through the network, as long as both nearly agree
            member.time = time.filter(|time| time.abs_diff(since) < 3000).unwrap_or(since);
            member.done = done || round.game == HIDE;
            if member.done && round.game == RACE {
                round.won.get_or_insert(now);
            }
            self.version += 1;
        }
    }

    /// Starts and ends what is due. `spot` tells where somebody is.
    pub fn tick(&mut self, now: Instant, spot: impl Fn(u64) -> Option<Spot>) {
        let mut changes = 0;
        for round in &mut self.list {
            let before = round.phase;
            match round.phase {
                Phase::Inviting if now >= round.start => {
                    round.phase = Phase::Running;
                    if round.game == HIDE {
                        if round.people.len() < 2 {
                            round.close(now);
                        } else {
                            round.seeker = round.people[one_of(round.people.len())].id;
                        }
                    }
                }
                Phase::Running => changes += u64::from(play_on(round, now, &spot)),
                _ => {}
            }
            changes += u64::from(round.phase != before);
        }
        let all = self.list.len();
        self.list.retain(|round| round.phase != Phase::Over || now.saturating_duration_since(round.end) < RESULTS);
        self.version += changes + (all - self.list.len()) as u64;
    }

    /// Every round as [number, game, course, phase, ms since the start (or since the end), seeker, [[player, mark, ms, done]]].
    pub fn text(&self, now: Instant) -> String {
        let mut text = String::new();
        for round in &self.list {
            let comma = if text.is_empty() { "" } else { "," };
            let from = if round.phase == Phase::Over { round.end } else { round.start };
            let since = match now.checked_duration_since(from) {
                Some(time) => i64::from(millis(time)),
                None => -i64::from(millis(from - now)),
            };
            let _ = write!(text, "{comma}[{},{},{},{},{since},{},[", round.id, round.game, round.course, round.phase as u8, round.seeker);
            for (n, member) in round.people.iter().enumerate() {
                let comma = if n == 0 { "" } else { "," };
                let _ = write!(text, "{comma}[{},{},{},{}]", member.id, member.mark, member.time, u8::from(member.done));
            }
            text.push_str("]]");
        }
        text
    }
}

/// True when there is something to tell.
fn play_on(round: &mut Round, now: Instant, spot: &impl Fn(u64) -> Option<Spot>) -> bool {
    let since = now.saturating_duration_since(round.start);
    let mut news = false;
    let end = match round.game {
        RACE => since > LONGEST_RACE || round.won.is_some_and(|won| now.saturating_duration_since(won) > STRAGGLERS),
        HIDE => {
            if since > HIDING
                && let Some((x, y, z)) = spot(round.seeker)
            {
                for hider in round.hiders().filter(|hider| !hider.done) {
                    let near = |(a, b, c): Spot| (a - x).hypot(c - z) < CAUGHT.0 && (b - y).abs() < CAUGHT.1;
                    if spot(hider.id).is_some_and(near) {
                        (hider.mark, hider.time, hider.done) = (1, millis(since), true);
                        news = true;
                    }
                }
            }
            since > HIDING + SEEKING
        }
        _ => since > SONG,
    };
    if end || round.hiders().all(|member| member.done) {
        round.close(now);
    }
    news
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(start: Instant, seconds: f64) -> Instant {
        start + Duration::from_secs_f64(seconds)
    }

    fn nowhere(_: u64) -> Option<Spot> {
        None
    }

    #[test]
    fn a_race_from_the_invitation_to_the_results() {
        let now = Instant::now();
        let mut rounds = Rounds::default();
        rounds.play(1, RACE, 0, now);
        rounds.play(2, RACE, 0, at(now, 5.0));
        rounds.play(2, RACE, 0, at(now, 6.0));
        assert_eq!(rounds.text(at(now, 10.0)), "[1,1,0,0,-20000,0,[[1,0,0,0],[2,0,0,0]]]");
        rounds.go(2, at(now, 10.0));
        assert!(rounds.text(at(now, 10.0)).contains("-20000"), "only the one who invited can start it");
        rounds.go(1, at(now, 10.0));
        rounds.play(3, RACE, 0, at(now, 13.0));
        rounds.tick(at(now, 14.0), nowhere);
        assert_eq!(rounds.text(at(now, 14.0)), "[1,1,0,1,0,0,[[1,0,0,0],[2,0,0,0]]]");
        rounds.play(3, RACE, 0, at(now, 15.0));
        rounds.mark(2, 1, Some(5900), false, at(now, 20.0));
        rounds.mark(2, 1, Some(6000), false, at(now, 20.0));
        rounds.mark(1, 1, Some(99_000), false, at(now, 21.0));
        rounds.mark(2, 2, Some(29_500), true, at(now, 44.0));
        rounds.mark(2, 9, None, true, at(now, 45.0));
        rounds.tick(at(now, 60.0), nowhere);
        assert_eq!(rounds.text(at(now, 60.0)), "[1,1,0,1,46000,0,[[1,1,7000,0],[2,2,29500,1]]]");
        rounds.tick(at(now, 89.5), nowhere);
        assert!(rounds.text(at(now, 90.0)).starts_with("[1,1,0,2,500,"));
        // the next one can begin while the results of the last are still there
        rounds.play(3, RACE, 0, at(now, 91.0));
        rounds.tick(at(now, 102.0), nowhere);
        assert_eq!(rounds.text(at(now, 102.0)), "[2,1,0,0,-19000,0,[[3,0,0,0]]]");
    }

    #[test]
    fn hiders_are_found_by_coming_close() {
        let now = Instant::now();
        let mut rounds = Rounds::default();
        for id in 1..=3 {
            rounds.play(id, HIDE, 1, now);
        }
        rounds.tick(at(now, 30.0), nowhere);
        let seeker = rounds.list[0].seeker;
        let hiders: Vec<u64> = (1..=3).filter(|id| *id != seeker).collect();
        let together = |id: u64| Some(if id == hiders[1] { (0.0, 9.0, 0.0) } else { (id as f64 * 0.1, 0.0, 0.0) });
        rounds.tick(at(now, 59.0), together);
        assert!(rounds.list[0].people.iter().all(|member| !member.done), "the seeker still looks away");
        rounds.mark(seeker, 1, None, true, at(now, 60.0));
        rounds.tick(at(now, 60.1), together);
        let found = |rounds: &Rounds| rounds.list[0].people.iter().filter(|member| member.done).map(|member| member.id).collect::<Vec<_>>();
        assert_eq!(found(&rounds), [hiders[0]], "one floor up is not found");
        rounds.tick(at(now, 60.2), together);
        assert_eq!(rounds.list[0].phase, Phase::Running);
        rounds.mark(hiders[1], 1, None, false, at(now, 61.0));
        rounds.tick(at(now, 61.0), together);
        assert_eq!((rounds.list[0].phase, found(&rounds).len()), (Phase::Over, 2));
    }

    #[test]
    fn hiding_needs_two_and_a_seeker() {
        let now = Instant::now();
        let mut rounds = Rounds::default();
        rounds.play(1, HIDE, 0, now);
        rounds.tick(at(now, 30.0), nowhere);
        assert_eq!(rounds.list[0].phase, Phase::Over);
        rounds.play(1, HIDE, 1, now);
        rounds.play(2, HIDE, 1, now);
        rounds.tick(at(now, 30.0), nowhere);
        let seeker = rounds.list[1].seeker;
        rounds.quit(seeker, at(now, 40.0));
        assert_eq!(rounds.list[1].phase, Phase::Over);
        rounds.play(1, HIDE, 1, at(now, 50.0));
        rounds.play(2, HIDE, 1, at(now, 50.0));
        rounds.tick(at(now, 80.0), nowhere);
        rounds.tick(at(now, 291.0), nowhere);
        assert_eq!(rounds.list.last().unwrap().phase, Phase::Over, "whoever is not found in time has won");
    }

    #[test]
    fn everybody_is_in_one_round_and_nonsense_starts_none() {
        let now = Instant::now();
        let mut rounds = Rounds::default();
        for (game, course) in [(0, 0), (4, 0), (RACE, COURSES), (255, 255)] {
            rounds.play(1, game, course, now);
        }
        assert_eq!((rounds.text(now).as_str(), rounds.version), ("", 0));
        rounds.play(1, RACE, 0, now);
        rounds.play(1, DANCE, 0, now);
        assert_eq!(rounds.text(now), "[2,3,0,0,-30000,0,[[1,0,0,0]]]");
        rounds.quit(1, now);
        assert_eq!(rounds.text(now), "");
        for id in 0..20 {
            rounds.play(id, RACE + (id % 3) as u8, (id / 3) as u8, now);
        }
        assert_eq!(rounds.list.len(), MOST_ROUNDS);
    }

    #[test]
    fn a_dance_ends_with_the_song() {
        let now = Instant::now();
        let mut rounds = Rounds::default();
        rounds.play(1, DANCE, 0, now);
        rounds.tick(at(now, 30.0), nowhere);
        rounds.mark(1, 40, None, false, at(now, 60.0));
        rounds.mark(1, 30, None, false, at(now, 61.0));
        rounds.tick(at(now, 90.0), nowhere);
        assert!(rounds.text(at(now, 90.0)).ends_with("[[1,40,30000,0]]]"));
        rounds.tick(at(now, 98.0), nowhere);
        assert_eq!(rounds.list[0].phase, Phase::Over);
        let version = rounds.version;
        rounds.tick(at(now, 111.0), nowhere);
        assert!(rounds.list.is_empty() && rounds.version > version);
    }
}
