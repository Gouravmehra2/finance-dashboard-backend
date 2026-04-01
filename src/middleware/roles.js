// Role hierarchy: admin > analyst > viewer
const ROLE_LEVELS = { viewer: 1, analyst: 2, admin: 3 };

/**
 * Require a minimum role level to access a route.
 * Usage: requireRole('analyst') — allows analyst and admin
 */
function requireRole(minRole) {
  return (req, res, next) => {
    const userLevel = ROLE_LEVELS[req.user?.role] ?? 0;
    const requiredLevel = ROLE_LEVELS[minRole] ?? 99;
    if (userLevel < requiredLevel) {
      return res.status(403).json({ error: `Access denied. Requires '${minRole}' role or higher.` });
    }
    next();
  };
}

module.exports = { requireRole };
