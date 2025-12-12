import React from 'react';
import { TextField } from '@mui/material';
import type { TextFieldProps } from '@mui/material';
import './Input.scss';

export interface InputProps extends Omit<TextFieldProps, 'variant'> {
  variant?: 'outlined' | 'filled' | 'standard';
}

export const Input: React.FC<InputProps> = ({
  variant = 'outlined',
  className = '',
  ...props
}) => {
  return (
    <TextField
      className={`custom-input ${className}`}
      variant={variant}
      fullWidth
      {...props}
      sx={{
        '& .MuiOutlinedInput-root': {
          height: props.multiline ? 'auto' : '48px',
          minHeight: props.multiline ? '48px' : 'auto',
          borderRadius: '8px',
          backgroundColor: '#ffffff',
          transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
          alignItems: props.multiline ? 'flex-start' : 'center',
          '& fieldset': {
            borderColor: '#E5E7EB',
            borderWidth: '1px',
          },
          '&:hover': {
            backgroundColor: '#ffffff',
            '& fieldset': {
              borderColor: '#00CFA2',
              borderWidth: '1px',
            },
          },
          '&.Mui-focused': {
            backgroundColor: '#ffffff',
            '& fieldset': {
              borderColor: '#00CFA2',
              borderWidth: '2px',
            },
          },
          '&.Mui-error': {
            '& fieldset': {
              borderColor: '#F95668',
              borderWidth: '1px',
            },
          },
          '&.Mui-disabled': {
            backgroundColor: '#F9FAFB',
            '& fieldset': {
              borderColor: '#E5E7EB',
            },
          },
        },
        '& .MuiInputBase-input': {
          padding: props.multiline ? '12px 16px' : '0 16px',
          height: props.multiline ? 'auto' : '48px',
          minHeight: props.multiline ? '48px' : 'auto',
          fontSize: '14px',
          lineHeight: '1.5',
          color: '#000000',
          fontFamily: "'IBM Plex Sans', sans-serif",
          fontWeight: 400,
          '&::placeholder': {
            color: '#9CA3AF',
            opacity: 1,
            fontWeight: 400,
          },
        },
        '& .MuiInputLabel-root': {
          color: '#16535B',
          fontSize: '14px',
          fontWeight: 500,
          fontFamily: "'IBM Plex Sans', sans-serif",
          transform: 'translate(14px, 14px) scale(1)',
          '&.MuiInputLabel-shrink': {
            transform: 'translate(14px, -9px) scale(0.85)',
          },
          '&.Mui-focused': {
            color: '#00CFA2',
          },
          '&.Mui-error': {
            color: '#F95668',
          },
        },
        '& .MuiFormHelperText-root': {
          fontSize: '12px',
          marginTop: '6px',
          marginLeft: '0',
          fontFamily: "'IBM Plex Sans', sans-serif",
          fontWeight: 400,
          '&.Mui-error': {
            color: '#F95668',
          },
        },
      }}
    />
  );
};
