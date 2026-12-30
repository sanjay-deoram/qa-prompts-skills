const highest = process.env.BUG === 'wrong-limit' ? 99 : 100;

/** A quantity is a whole number from 1 to 100. */
export function isValidQuantity(value) {
  return Number.isInteger(value) && value >= 1 && value <= highest;
}
