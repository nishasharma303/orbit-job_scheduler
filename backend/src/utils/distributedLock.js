const crypto = require('crypto');
const prisma = require('../config/db');

// BONUS FEATURE: a small reusable distributed-locking abstraction on top of
// PostgreSQL session-level advisory locks (pg_try_advisory_lock /
// pg_advisory_unlock). This is separate from the FOR UPDATE SKIP LOCKED used
// for job claiming -- that pattern is specific to "claim one row from a
// queue of many". This is a general-purpose named mutex any part of the app
// can use to serialize an operation across multiple backend/worker
// processes (e.g. "only one process may retry this DLQ entry at a time").
//
// Advisory locks take a bigint key, so we hash the caller's string key down
// to a 32-bit int deterministically.
const lockKeyToInt = (key) => {
  const hash = crypto.createHash('md5').update(key).digest();
  return hash.readInt32BE(0);
};

// Runs `fn` while holding a distributed lock named `key`. If the lock is
// already held elsewhere, throws immediately rather than blocking (callers
// should treat this as "someone else is already doing this, skip/report").
const withLock = async (key, fn) => {
  const lockId = lockKeyToInt(key);

  const [{ acquired }] = await prisma.$queryRawUnsafe(
    `SELECT pg_try_advisory_lock($1) AS acquired`,
    lockId
  );

  if (!acquired) {
    throw new Error(`Could not acquire lock "${key}" — another process holds it`);
  }

  try {
    return await fn();
  } finally {
    await prisma.$queryRawUnsafe(`SELECT pg_advisory_unlock($1)`, lockId);
  }
};

module.exports = { withLock };
