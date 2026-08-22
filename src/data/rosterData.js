/**
 * Mock data for the Weekly Shift Roster module.
 *
 * - staff: array of employees with role (kitchen | floor)
 * - stationRequirements: static ruleset defining minimum headcount
 *   per day x shift x station combination
 */

export const staff = [
  { id: 's-1', name: 'Alice Martin', role: 'kitchen' },
  { id: 's-2', name: 'Bob Chen', role: 'kitchen' },
  { id: 's-3', name: 'Carla Reyes', role: 'kitchen' },
  { id: 's-4', name: 'David Okafor', role: 'kitchen' },
  { id: 's-5', name: 'Emma Wilson', role: 'floor' },
  { id: 's-6', name: 'Frank Müller', role: 'floor' },
  { id: 's-7', name: 'Grace Kim', role: 'floor' },
  { id: 's-8', name: 'Hiro Tanaka', role: 'floor' },
  { id: 's-9', name: 'Isabelle Dubois', role: 'floor' },
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const SHIFTS = ['Morning', 'Evening', 'Night'];
export const STATIONS = ['Kitchen', 'Floor'];

/**
 * Static station requirements.
 * Weekdays (Mon–Fri) vs weekend (Sat–Sun) have different staffing levels.
 * Night shift universally needs fewer staff.
 */
function buildRequirements() {
  const rules = [];

  const weekdayRequirements = {
    Morning: { Kitchen: 3, Floor: 3 },
    Evening: { Kitchen: 3, Floor: 4 },
    Night: { Kitchen: 2, Floor: 2 },
  };

  const weekendRequirements = {
    Morning: { Kitchen: 2, Floor: 2 },
    Evening: { Kitchen: 2, Floor: 3 },
    Night: { Kitchen: 1, Floor: 2 },
  };

  for (const day of DAYS) {
    const reqs = (day === 'Sat' || day === 'Sun') ? weekendRequirements : weekdayRequirements;
    for (const shift of SHIFTS) {
      for (const station of STATIONS) {
        rules.push({
          day,
          shift,
          station,
          minRequired: reqs[shift][station],
        });
      }
    }
  }

  return rules;
}

export const stationRequirements = buildRequirements();

/**
 * Look up the minimum required headcount for a specific slot.
 * @param {string} day
 * @param {string} shift
 * @param {string} station
 * @returns {number}
 */
export function getMinRequired(day, shift, station) {
  const rule = stationRequirements.find(
    (r) => r.day === day && r.shift === shift && r.station === station
  );
  return rule ? rule.minRequired : 0;
}
