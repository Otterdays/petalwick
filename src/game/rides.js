// Any ride that carries a child: a boat, a balloon, a coaster, a big friendly animal.
//   getOn(g, p, host, { pose, cam })   the child climbs on. pose: 'sit' (default), 'ride' (astride) or 'glide' (lying forward)
//   host.carry(p, dt, g)               called every frame: set p.x, p.y (the seat), p.z, p.yaw and p.speed
//   host.unride(p)                     the child pressed Hop off (or the ride ended): call getOff
// cam: [distance, look height, pitch], or leave it out.
export function getOn(g, p, host, { pose = 'sit', cam = [8, 1.4, -0.22] } = {}) {
  if (p.mode !== 'foot') return false;
  p.board('ride'); p.host = host; p.ride = p; /* places that ask for a ride's x, y, z get the child's own */ p.pose = pose; p.rideCam = cam; p.emote = null; p.vx = p.vy = p.vz = 0; g.fx('mount', p); g.rumble(p, 0.2, 0.4, 100); return true;
}
/** set the child down at x, y, z with a small happy hop */
export function getOff(g, p, x = p.x, y = p.y, z = p.z) {
  p.host = null; p.ride = null; p.mode = 'foot'; p.hopFrom = null; p.x = x; p.y = y; p.z = z; p.vx = p.vz = 0; p.vy = 4.5; p.grounded = false; p.coyote = 0; p.flutter = 1; p.emote = null; g.world.push(p, 0.35); g.fx('jump', p);
}
