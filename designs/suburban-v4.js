// Suburban Home version 4, furnished. The settings are in SUBURBAN_VERSIONS in designs/suburban.js.
import { buildSuburban, SUBURBAN_VERSIONS } from './suburban.js';

export function buildSuburbanV4() {
  return buildSuburban({ ...SUBURBAN_VERSIONS.v4, furnished: true });
}
