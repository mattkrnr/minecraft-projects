// Suburban Home, furnished: the same house as designs/suburban.js with furniture in every room,
// upstairs and in the basement. Built from the same code, so the two stay in sync.
import { buildSuburban } from './suburban.js';

export function buildSuburbanInterior() {
  return buildSuburban({ furnished: true });
}
