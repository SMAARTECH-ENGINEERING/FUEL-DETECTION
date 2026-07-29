import { SOCKET_URL } from '../constants/config';

// Uploaded files (vehicle/driver photos, ...) are served statically from the
// server root (e.g. "/uploads/vehicles/x.jpg"), not under the /api/v1
// prefix — SOCKET_URL is already the bare server origin, so it doubles as
// the asset base URL.
export default function getAssetUrl(relativePath) {
  if (!relativePath) return null;
  if (/^https?:\/\//.test(relativePath)) return relativePath;
  return `${SOCKET_URL}${relativePath}`;
}
