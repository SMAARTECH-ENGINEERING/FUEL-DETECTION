import AuthLayout from '@/components/auth/AuthLayout';
import ResetPasswordForm from '@/components/auth/ResetPasswordForm';

const ResetPasswordPage = () => (
  <AuthLayout title="Reset password" subtitle="Choose a new password for your account">
    <ResetPasswordForm />
  </AuthLayout>
);

export default ResetPasswordPage;
