// Suburban Home version 5, furnished. The settings are in SUBURBAN_VERSIONS in designs/suburban.js.
import { buildSuburban, SUBURBAN_VERSIONS } from './suburban.js';

export function buildSuburbanV5() {
  return buildSuburban({ ...SUBURBAN_VERSIONS.v5, furnished: true });
}
