// The one reader of `## standing` in `.afk/config.md`: which operator rulings
// stand, and why another does not. It only reads; the operator writes there.

import { createHash } from 'node:crypto';

import { readConfigSectionStrict } from './config.mjs';
import { FAMILIES } from './gate/review-receipt.mjs';

const oneOf = (...values) => ({ form: `one of ${values.join(', ')}`, accepts: (value) => values.includes(value) });
const listOf = (form, accepts) => ({
  form: `off or a comma-separated list of ${form}`,
  accepts: (value) => {
    if (value === 'off') return true;
    const names = value.split(',').map((name) => name.trim());
    return new Set(names).size === names.length && names.every(accepts);
  },
});
const className = (name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) && name !== 'on' && name !== 'off';

export const STANDING_KEYS = Object.freeze({
  'pool-prompt-binds': oneOf('on', 'off'),
  'pool-self-clear': oneOf('on', 'off'),
  'pool-self-compact': oneOf('on', 'off'),
  'session-limit': { form: 'a positive integer or off', accepts: (value) => value === 'off' || /^[1-9]\d*$/.test(value) },
  'gate-ratifies': listOf('reviewer families', (name) => FAMILIES.has(name)),
  'gate-waiver': oneOf('on', 'off'),
  'waiver-classes': listOf('class names', className),
});

const UTC_TIME = /(\d{4}-\d{2}-\d{2})(?:T|[ ]~?)(\d{2}:\d{2})(:\d{2}(?:\.\d{1,3})?)?(?:Z| ?UTC)\b/;

function grantTime(grant) {
  const parts = UTC_TIME.exec(grant);
  if (!parts) return null;
  const time = new Date(`${parts[1]}T${parts[2]}${parts[3] ?? ':00'}Z`);
  // Date rolls an impossible date over to the next month.
  return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(`${parts[1]}T${parts[2]}`) ? time : null;
}

function rulingOf(key, { fields, repeated }, now) {
  const grantKey = `${key}-grant`;
  if (!Object.hasOwn(fields, key) && !Object.hasOwn(fields, grantKey)) return { key, set: false, stands: false, reason: 'unset' };
  const value = fields[key] ?? '';
  const grant = fields[grantKey] ?? '';
  const refuse = (reason) => ({ key, set: true, stands: false, value, grant, reason });
  // The first of two lines would win in silence, also over a later withdrawal.
  for (const name of [key, grantKey]) if (repeated.includes(name)) return refuse(`${name} is set twice`);
  if (!value) return refuse(`${key} has no value`);
  if (!STANDING_KEYS[key].accepts(value)) return refuse(`value "${value}" is not ${STANDING_KEYS[key].form}`);
  if (!grant) return refuse(`no ${grantKey} line`);
  const time = grantTime(grant);
  if (!time) return refuse('the grant line gives no UTC time');
  if (time.getTime() > now.getTime()) return refuse(`${grantKey} is granted in the future`);
  const digest = createHash('sha256').update(JSON.stringify([key, value, grant])).digest('hex').slice(0, 8);
  return { key, set: true, stands: true, value, grant, grantedAt: time.toISOString(), id: `${key}@${digest}` };
}

export function readStanding(configPath, now = new Date()) {
  const section = readConfigSectionStrict(configPath, 'standing');
  const known = new Set(Object.keys(STANDING_KEYS).flatMap((key) => [key, `${key}-grant`]));
  return {
    rulings: Object.keys(STANDING_KEYS).map((key) => rulingOf(key, section, now)),
    unknown: [...Object.keys(section.fields).filter((name) => !known.has(name)), ...section.text],
  };
}

export function standingKey(configPath, key, now = new Date()) {
  if (!Object.hasOwn(STANDING_KEYS, key)) throw new Error(`unknown standing key ${key}`);
  return rulingOf(key, readConfigSectionStrict(configPath, 'standing'), now);
}
