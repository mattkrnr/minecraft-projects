// Suburban Home version 3, furnished. The settings are in SUBURBAN_VERSIONS in designs/suburban.js.
import { buildSuburban, SUBURBAN_VERSIONS } from './suburban.js';

export function buildSuburbanV3() {
  return buildSuburban({ ...SUBURBAN_VERSIONS.v3, furnished: true });
}
