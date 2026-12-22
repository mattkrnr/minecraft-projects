// Suburban Home version 6, furnished. The settings are in SUBURBAN_VERSIONS in designs/suburban.js.
import { buildSuburban, SUBURBAN_VERSIONS } from './suburban.js';

export function buildSuburbanV6() {
  return buildSuburban({ ...SUBURBAN_VERSIONS.v6, furnished: true });
}
