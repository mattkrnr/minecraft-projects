// Suburban Home version 1, furnished. The settings are in SUBURBAN_VERSIONS in designs/suburban.js.
import { buildSuburban, SUBURBAN_VERSIONS } from './suburban.js';

export function buildSuburbanV1() {
  return buildSuburban({ ...SUBURBAN_VERSIONS.v1, furnished: true });
}
