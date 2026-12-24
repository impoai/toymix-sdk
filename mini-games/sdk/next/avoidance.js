'use strict';
const { Vector2, clamp } = require('./math');
class NavigationCrowd2D {
  static solve(agents, dt) {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 1) throw RangeError('Crowd delta must be in (0,1]');
    if (agents.length > 256) throw RangeError('Crowd supports at most 256 agents');
    const snapshots = agents.map((a, index) => {
      if (
        ![a.radius, a.max_speed, a.neighbor_distance, a.time_horizon].every(Number.isFinite) ||
        a.radius < 0 ||
        a.radius > 4096 ||
        !Number.isInteger(a.max_neighbors) ||
        a.max_neighbors < 0 ||
        a.max_neighbors > 32 ||
        a.max_speed < 0 ||
        a.max_speed > 10000 ||
        a.neighbor_distance <= 0 ||
        a.neighbor_distance > 4096 ||
        a.time_horizon <= 0 ||
        a.time_horizon > 10
      )
        throw RangeError('Invalid navigation agent settings');
      const p = a.get_agent_position(),
        preferred = a._preferred_velocity ?? a.get_desired_velocity(),
        v = a._safe_velocity ?? Vector2.ZERO;
      if (
        ![
          p.x,
          p.y,
          preferred.x,
          preferred.y,
          v.x,
          v.y,
          a.path_desired_distance,
          a.target_desired_distance,
        ].every(Number.isFinite) ||
        a.path_desired_distance < 0 ||
        a.target_desired_distance < 0
      )
        throw RangeError('Expected finite navigation motion');
      return {
        a,
        index,
        p,
        v,
        preferred,
      };
    });
    const bins = new Map(),
      size = 128;
    for (const s of snapshots) {
      const key = Math.floor(s.p.x / size) + ',' + Math.floor(s.p.y / size);
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(s);
    }
    const results = [];
    for (const s of snapshots) {
      const { a, p } = s,
        preferred = s.preferred.limit_length(a.max_speed);
      if (!a.avoidance_enabled) {
        results.push(preferred);
        continue;
      }
      const nearby = [],
        range = Math.ceil(a.neighbor_distance / size),
        cx = Math.floor(p.x / size),
        cy = Math.floor(p.y / size);
      for (let y = cy - range; y <= cy + range; y++)
        for (let x = cx - range; x <= cx + range; x++)
          for (const n of bins.get(x + ',' + y) ?? []) {
            if (n !== s && p.distance_squared_to(n.p) < a.neighbor_distance ** 2) nearby.push(n);
          }
      nearby.sort((x, y) => p.distance_squared_to(x.p) - p.distance_squared_to(y.p) || x.index - y.index);
      nearby.length = Math.min(nearby.length, clamp(Math.floor(a.max_neighbors ?? 12), 0, 32));
      const candidates = [preferred, new Vector2()];
      const angle = preferred.length_squared() ? preferred.angle() : 0;
      for (const speed of [1, 0.6, 0.25])
        for (let i = 0; i < 24; i++)
          candidates.push(Vector2.from_angle(angle + (i / 24) * Math.PI * 2).mul(a.max_speed * speed));
      let best = new Vector2(),
        bestScore = Infinity;
      for (const v of candidates) {
        if (
          a.navigation_map &&
          !a.navigation_map.is_segment_walkable(p, p.add(v.mul(Math.min(a.time_horizon, Math.max(dt, 0.2)))))
        )
          continue;
        let score = v.distance_squared_to(preferred) + 0.005 * (preferred.x * v.y - preferred.y * v.x);
        for (const n of nearby) {
          const relative = n.p.sub(p),
            rv = v.sub(n.v).mul(0.5).add(v.sub(n.preferred).mul(0.5)),
            sq = rv.length_squared();
          const t = sq > 1e-8 ? clamp(relative.dot(rv) / sq, 0, a.time_horizon) : 0;
          const clearance = relative.sub(rv.mul(t)).length() - (a.radius + n.a.radius + 0.5);
          if (clearance < 0) score += ((a.max_speed * a.max_speed + 1) * (20 + -clearance * 10)) / (0.1 + t);
          if (relative.length() < a.radius + n.a.radius) {
            const separation = relative.normalized();
            score += Math.max(0, v.dot(separation)) * 1000;
          }
        }
        if (score < bestScore) {
          bestScore = score;
          best = v;
        }
      }
      results.push(best);
    }
    snapshots.forEach((s, i) => {
      s.a._safe_velocity = results[i];
      s.a._preferred_velocity = null;
    });
    snapshots.forEach((s, i) => s.a.velocity_computed?.emit(results[i].clone()));
    return results;
  }
}
module.exports = { NavigationCrowd2D };
