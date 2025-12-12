import React from 'react';
import { Button as MuiButton, CircularProgress } from '@mui/material';
import type { ButtonProps as MuiButtonProps } from '@mui/material';
import './Button.scss';

export type ButtonVariant = 'primary' | 'secondary' | 'icon' | 'small';

export interface ButtonProps extends Omit<MuiButtonProps, 'variant'> {
  variant?: ButtonVariant;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}) => {
  const getVariantClass = () => {
    switch (variant) {
      case 'primary':
        return 'btn-primary';
      case 'secondary':
        return 'btn-secondary';
      case 'icon':
        return 'btn-icon';
      case 'small':
        return 'btn-small';
      default:
        return 'btn-primary';
    }
  };

  const isIconButton = variant === 'icon';

  return (
    <MuiButton
      className={`custom-button ${getVariantClass()} ${className}`}
      disabled={disabled || loading}
      {...props}
      sx={
        isIconButton
          ? {
              minWidth: '40px',
              width: '40px',
              height: '40px',
              padding: 0,
            }
          : undefined
      }
    >
      {loading ? (
        <CircularProgress size={20} color={variant === 'primary' ? 'inherit' : 'primary'} />
      ) : (
        children
      )}
    </MuiButton>
  );
};
