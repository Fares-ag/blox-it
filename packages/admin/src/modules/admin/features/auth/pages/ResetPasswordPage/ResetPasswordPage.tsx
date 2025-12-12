import React from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Box, Typography, Link } from '@mui/material';
import { useAuth } from '../../../hooks/useAuth';
import { useSearchParams, Link as RouterLink, useNavigate } from 'react-router-dom';
import { Input, Button } from '@shared/components';
import { resetPasswordSchema } from '@shared/utils/validators';
import { toast } from 'react-toastify';
import './ResetPasswordPage.scss';

interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

export const ResetPasswordPage: React.FC = () => {
  const { resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(false);
  const token = searchParams.get('token');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      toast.error('Invalid reset token');
      return;
    }

    setLoading(true);
    const result = await resetPassword(token, data.password);
    setLoading(false);

    if (result.success) {
      toast.success('Password reset successful!');
      navigate('/admin/auth/login');
    } else {
      toast.error(result.error || 'Failed to reset password');
    }
  };

  if (!token) {
    return (
      <Box className="reset-password-page">
        <Box className="reset-password-container">
          <Typography variant="h3">Invalid Reset Token</Typography>
          <Link component={RouterLink} to="/admin/auth/login">
            Back to Login
          </Link>
        </Box>
      </Box>
    );
  }

  return (
    <Box className="reset-password-page">
      <Box className="reset-password-container">
        <Box className="reset-password-header">
          <img src="/BloxLogo.png" alt="Blox Logo" className="logo-image" />
          <Typography variant="h3">Reset Password</Typography>
          <Typography variant="body2" className="subtitle-text">
            Enter your new password
          </Typography>
        </Box>

        <Box component="form" className="reset-password-form" onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="New Password"
            type="password"
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message}
            autoComplete="new-password"
          />

          <Input
            label="Confirm Password"
            type="password"
            {...register('confirmPassword')}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
            autoComplete="new-password"
          />

          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Reset Password
          </Button>

          <Box className="back-to-login">
            <Link component={RouterLink} to="/admin/auth/login">
              Back to Login
            </Link>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
