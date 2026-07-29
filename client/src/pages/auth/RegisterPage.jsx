import AuthLayout from '@/components/auth/AuthLayout';
import RegisterForm from '@/components/auth/RegisterForm';

const RegisterPage = () => (
  <AuthLayout title="Create your account" subtitle="Set up your company's fleet dashboard">
    <RegisterForm />
  </AuthLayout>
);

export default RegisterPage;
