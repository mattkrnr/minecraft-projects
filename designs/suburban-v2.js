// Suburban Home version 2, furnished. The settings are in SUBURBAN_VERSIONS in designs/suburban.js.
import { buildSuburban, SUBURBAN_VERSIONS } from './suburban.js';

export function buildSuburbanV2() {
  return buildSuburban({ ...SUBURBAN_VERSIONS.v2, furnished: true });
}
