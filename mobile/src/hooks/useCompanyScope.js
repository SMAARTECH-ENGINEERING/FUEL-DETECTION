import { useSelector } from 'react-redux';
import { ROLES } from '../constants/roles';

// Any screen calling a company-scoped endpoint (dashboard, devices,
// geofences, maintenance, reports, predictions, billing...) should read
// `params` and spread it into the request query — it's `{}` for every role
// except super_admin, where it's `{ company: selectedCompanyId }` (or
// omitted until one is picked, via `isReady`).
export default function useCompanyScope() {
  const role = useSelector((state) => state.auth.role);
  const selectedCompanyId = useSelector((state) => state.companyContext.selectedCompanyId);

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const isReady = !isSuperAdmin || !!selectedCompanyId;

  return {
    isSuperAdmin,
    isReady,
    companyId: isSuperAdmin ? selectedCompanyId : null,
    params: isSuperAdmin && selectedCompanyId ? { company: selectedCompanyId } : {},
  };
}
