'use strict';
/**
 * Admin authorization.
 * Azure Static Web Apps authenticates the user (Microsoft account via /.auth/login/aad)
 * and forwards the identity to the API in the x-ms-client-principal header.
 * We then check the e-mail against an allow-list.
 *
 * ✏️  Edit HARDCODED_ADMINS below, or set the ADMIN_EMAILS app setting
 *     (comma separated) in the Azure portal — both lists are combined.
 */
const HARDCODED_ADMINS = [
  // 'president@colombohostlions.lk',
  // 'secretary@colombohostlions.lk',
];

function adminList() {
  const fromEnv = (process.env.ADMIN_EMAILS || '')
    .split(/[,;\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set([...HARDCODED_ADMINS.map((e) => e.toLowerCase()), ...fromEnv])];
}

function getPrincipal(request) {
  const header = request.headers.get('x-ms-client-principal');
  if (!header) return null;
  try {
    return JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

/** Returns { ok, email, principal, status, error } */
function checkAdmin(request) {
  const principal = getPrincipal(request);
  if (!principal || !principal.userDetails) {
    return { ok: false, status: 401, error: 'Not signed in.' };
  }
  const email = String(principal.userDetails).toLowerCase();
  const allowed = adminList();
  if (!allowed.includes(email)) {
    return { ok: false, status: 403, email, error: `${email} is not on the admin list.` };
  }
  return { ok: true, email, principal };
}

module.exports = { checkAdmin, getPrincipal, adminList };
