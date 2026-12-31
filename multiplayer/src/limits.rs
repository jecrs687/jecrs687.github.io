//! How often somebody may ask for something.

use std::collections::HashMap;
use std::hash::{BuildHasher, RandomState};
use std::time::Instant;

/// Fills up at a steady rate; every request takes one drop out.
#[derive(Clone, Copy)]
pub struct Bucket {
    left: f64,
    at: Instant,
}

#[derive(Clone, Copy)]
pub struct Rate {
    pub per_second: f64,
    pub burst: f64,
}

impl Bucket {
    pub fn full(rate: Rate, now: Instant) -> Self {
        Bucket { left: rate.burst, at: now }
    }

    fn fill(&mut self, rate: Rate, now: Instant) {
        self.left = (self.left + now.saturating_duration_since(self.at).as_secs_f64() * rate.per_second).min(rate.burst);
        self.at = now;
    }

    pub fn take(&mut self, rate: Rate, now: Instant) -> bool {
        self.fill(rate, now);
        let enough = self.left >= 1.0;
        if enough {
            self.left -= 1.0;
        }
        enough
    }
}

/// One bucket per address. The addresses themselves are not kept, only a number made from them with a key that changes at
/// every start. Whoever has been quiet long enough for a full bucket is forgotten.
pub struct Limiter {
    rate: Rate,
    room: usize,
    buckets: HashMap<u64, Bucket>,
    /// Shared by everybody who finds the table full, so a flood from many addresses cannot make it grow.
    rest: Bucket,
}

impl Limiter {
    pub fn new(rate: Rate, room: usize, now: Instant) -> Self {
        Limiter { rate, room, buckets: HashMap::new(), rest: Bucket::full(rate, now) }
    }

    pub fn allow(&mut self, visitor: u64, now: Instant) -> bool {
        let rate = self.rate;
        if let Some(bucket) = self.buckets.get_mut(&visitor) {
            return bucket.take(rate, now);
        }
        if self.buckets.len() >= self.room {
            return self.rest.take(rate, now);
        }
        self.buckets.entry(visitor).or_insert(Bucket::full(rate, now)).take(rate, now)
    }

    pub fn forget_quiet(&mut self, now: Instant) {
        let rate = self.rate;
        self.buckets.retain(|_, bucket| {
            bucket.fill(rate, now);
            bucket.left < rate.burst
        });
    }

    pub fn len(&self) -> usize {
        self.buckets.len()
    }

    pub fn is_empty(&self) -> bool {
        self.buckets.is_empty()
    }
}

/// Turns an address into the number the limits work with.
#[derive(Default)]
pub struct Disguise(RandomState);

impl Disguise {
    pub fn of(&self, address: &str) -> u64 {
        self.0.hash_one(address)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    const RATE: Rate = Rate { per_second: 2.0, burst: 3.0 };

    #[test]
    fn a_bucket_runs_dry_and_fills_again() {
        let start = Instant::now();
        let mut bucket = Bucket::full(RATE, start);
        assert_eq!([0; 4].map(|_| bucket.take(RATE, start)), [true, true, true, false]);
        assert!(bucket.take(RATE, start + Duration::from_millis(600)));
        assert!(!bucket.take(RATE, start + Duration::from_millis(600)));
    }

    #[test]
    fn one_visitor_does_not_use_up_the_share_of_another() {
        let start = Instant::now();
        let mut limiter = Limiter::new(RATE, 10, start);
        (0..5).for_each(|_| {
            limiter.allow(1, start);
        });
        assert!(!limiter.allow(1, start));
        assert!(limiter.allow(2, start));
    }

    #[test]
    fn many_addresses_do_not_make_the_table_grow() {
        let start = Instant::now();
        let mut limiter = Limiter::new(RATE, 10, start);
        let allowed = (0..10_000).filter(|visitor| limiter.allow(*visitor, start)).count();
        assert_eq!(limiter.len(), 10);
        assert_eq!(allowed, 10 + RATE.burst as usize);
        limiter.forget_quiet(start + Duration::from_secs(5));
        assert!(limiter.is_empty());
    }
}
