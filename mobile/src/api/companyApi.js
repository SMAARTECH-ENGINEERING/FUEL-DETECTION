import axiosInstance from './axiosInstance';

const unwrapCompany = (promise) => promise.then((envelope) => envelope.data.company);

// Still not a full Company Management module (there isn't one in the build
// order — see README) — this covers exactly what Profile (Module 16) needs
// for self-service: view/edit/create *your own* company, plus the existing
// read-only list used by the super_admin company picker.
export function listCompanies() {
  return axiosInstance.get('/companies', { params: { limit: 100, sort: 'name' } });
}

// POST /companies returns { company, user } (the user record reflects the
// newly-attached companyId) — both matter to the caller, so this is kept
// separate from the unwrap-to-just-company convention the other functions
// here use.
export function createCompanyForSelf(payload) {
  return axiosInstance.post('/companies', payload).then((envelope) => envelope.data);
}

export function getCompanyById(id) {
  return unwrapCompany(axiosInstance.get(`/companies/${id}`));
}

export function updateCompany(id, payload) {
  return unwrapCompany(axiosInstance.patch(`/companies/${id}`, payload));
}
