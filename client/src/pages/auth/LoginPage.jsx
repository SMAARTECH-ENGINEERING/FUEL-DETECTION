import AuthLayout from '@/components/auth/AuthLayout';
import LoginForm from '@/components/auth/LoginForm';

const LoginPage = () => (
  <AuthLayout title="Welcome back" subtitle="Sign in to your fleet dashboard">
    <LoginForm />
  </AuthLayout>
);

export default LoginPage;
