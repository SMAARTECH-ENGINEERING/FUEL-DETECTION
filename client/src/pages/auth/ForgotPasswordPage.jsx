import AuthLayout from '@/components/auth/AuthLayout';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';

const ForgotPasswordPage = () => (
  <AuthLayout title="Forgot password" subtitle="We'll email you a link to get back in">
    <ForgotPasswordForm />
  </AuthLayout>
);

export default ForgotPasswordPage;
