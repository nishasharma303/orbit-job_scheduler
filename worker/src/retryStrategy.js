// Computes the delay (ms) before the next retry attempt, based on the
// queue's configured retry policy.
//
//   FIXED       -> always baseDelayMs
//   LINEAR      -> baseDelayMs * attempt
//   EXPONENTIAL -> baseDelayMs * 2^(attempt - 1)

const computeRetryDelay = (strategy, baseDelayMs, attempt) => {
  switch (strategy) {
    case 'LINEAR':
      return baseDelayMs * attempt;
    case 'EXPONENTIAL':
      return baseDelayMs * Math.pow(2, attempt - 1);
    case 'FIXED':
    default:
      return baseDelayMs;
  }
};

module.exports = { computeRetryDelay };
