// The one reader of `## standing` in `.afk/config.md`: which operator rulings
// stand, and why another does not. It only reads; the operator writes there.

import { readConfigSectionWhole } from './config.mjs';

const oneOf = (...values) => ({ form: `one of ${values.join(', ')}`, accepts: (value) => values.includes(value) });

export const STANDING_KEYS = Object.freeze({
  'pool-prompt-binds': oneOf('on', 'off'),
  'pool-self-clear': oneOf('on', 'off'),
  'pool-self-compact': oneOf('on', 'off'),
  'master-self-clear': oneOf('on', 'off'),
  'session-limit': { form: 'a positive integer or off', accepts: (value) => value === 'off' || /^[1-9]\d*$/.test(value) },
});

const UTC_TIME = /(\d{4}-\d{2}-\d{2})(?:T|[ ]~?)(\d{2}:\d{2})(:\d{2}(?:\.\d{1,3})?)?(?:Z| ?UTC)(?!\w| ?[+-]\d)/;

// The UTC time a grant names, or null.
export function grantTime(grant) {
  const parts = UTC_TIME.exec(grant);
  if (!parts) return null;
  const time = new Date(`${parts[1]}T${parts[2]}${parts[3] ?? ':00'}Z`);
  // Date rolls an impossible date over to the next month.
  return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(`${parts[1]}T${parts[2]}`) ? time : null;
}

function rulingOf(key, { fields, uncut, repeated }, now) {
  const grantKey = `${key}-grant`;
  if (!Object.hasOwn(fields, key) && !Object.hasOwn(fields, grantKey)) return { key, set: false, stands: false, reason: 'unset' };
  const value = fields[key] ?? '';
  // The words may hold a `#`.
  const grant = fields[grantKey] ? uncut[grantKey] : '';
  const refuse = (reason) => ({ key, set: true, stands: false, value, grant, reason });
  // The first of two lines would win in silence, also over a later withdrawal.
  for (const name of [key, grantKey]) if (repeated.includes(name)) return refuse(`${name} is set twice`);
  if (!value) return refuse(`${key} has no value`);
  if (!STANDING_KEYS[key].accepts(value)) return refuse(`value "${value}" is not ${STANDING_KEYS[key].form}`);
  if (!grant) return refuse(`no ${grantKey} line`);
  const time = grantTime(grant);
  if (!time) return refuse('the grant line gives no UTC time in the form YYYY-MM-DD HH:MM UTC');
  if (time.getTime() > now.getTime()) return refuse(`${grantKey} is granted in the future`);
  return { key, set: true, stands: true, value, grant, grantedAt: time.toISOString() };
}

export function readStanding(configPath, now = new Date()) {
  const section = readConfigSectionWhole(configPath, 'standing');
  const known = new Set(Object.keys(STANDING_KEYS).flatMap((key) => [key, `${key}-grant`]));
  return {
    rulings: Object.keys(STANDING_KEYS).map((key) => rulingOf(key, section, now)),
    unknown: [...Object.keys(section.fields).filter((name) => !known.has(name)), ...section.text],
  };
}

export function standingKey(configPath, key, now = new Date()) {
  if (!Object.hasOwn(STANDING_KEYS, key)) throw new Error(`unknown standing key ${key}`);
  return rulingOf(key, readConfigSectionWhole(configPath, 'standing'), now);
}
