import * as yup from 'yup';

const addressSchema = yup.object({
  street: yup.string().trim().max(200).nullable().notRequired(),
  city: yup.string().trim().max(100).nullable().notRequired(),
  state: yup.string().trim().max(100).nullable().notRequired(),
  country: yup.string().trim().max(100).nullable().notRequired(),
  postalCode: yup.string().trim().max(20).nullable().notRequired(),
});

// Mirrors server/src/validators/company.validator.js - name/email required,
// everything else optional. Same shape for create and update; the backend
// itself strips isActive/subscriptionPlan from a company_admin's update
// regardless of what's sent, so those are display-only in the UI too.
export const companySchema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').max(150).required('Company name is required'),
  email: yup.string().trim().email('Enter a valid email address').required('Company email is required'),
  phone: yup.string().trim().max(20, 'Phone number is too long').nullable().notRequired(),
  registrationNumber: yup.string().trim().max(50).nullable().notRequired(),
  industry: yup.string().trim().max(100).nullable().notRequired(),
  address: addressSchema,
});

export const companyDefaultValues = {
  name: '',
  email: '',
  phone: '',
  registrationNumber: '',
  industry: '',
  address: { street: '', city: '', state: '', country: '', postalCode: '' },
};
