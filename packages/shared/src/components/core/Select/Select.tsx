import React from 'react';
import {
  Select as MuiSelect,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
} from '@mui/material';
import type { SelectProps as MuiSelectProps } from '@mui/material';
import './Select.scss';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<MuiSelectProps, 'variant'> {
  options: SelectOption[];
  error?: boolean;
  helperText?: string;
  variant?: 'outlined' | 'filled' | 'standard';
}

export const Select: React.FC<SelectProps> = ({
  options,
  label,
  error,
  helperText,
  variant = 'outlined',
  className = '',
  fullWidth = true,
  ...props
}) => {
  return (
    <FormControl
      className={`custom-select ${className}`}
      fullWidth={fullWidth}
      error={error}
      variant={variant}
    >
      {label && (
        <InputLabel
          sx={{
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
          }}
        >
          {label}
        </InputLabel>
      )}
      <MuiSelect
        label={label}
        {...props}
        sx={{
          height: '48px',
          borderRadius: '8px',
          backgroundColor: '#ffffff',
          transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#E5E7EB',
            borderWidth: '1px',
          },
          '&:hover': {
            backgroundColor: '#ffffff',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#00CFA2',
              borderWidth: '1px',
            },
          },
          '&.Mui-focused': {
            backgroundColor: '#ffffff',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#00CFA2',
              borderWidth: '2px',
            },
          },
          '&.Mui-error': {
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#F95668',
              borderWidth: '1px',
            },
          },
          '&.Mui-disabled': {
            backgroundColor: '#F9FAFB',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#E5E7EB',
            },
          },
          '& .MuiSelect-select': {
            padding: '0 16px',
            height: '48px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '14px',
            lineHeight: '1.5',
            color: '#000000',
            fontFamily: "'IBM Plex Sans', sans-serif",
            fontWeight: 400,
          },
          '& .MuiSelect-icon': {
            color: '#6B7280',
            right: '12px',
          },
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </MenuItem>
        ))}
      </MuiSelect>
      {helperText && (
        <FormHelperText
          sx={{
            fontSize: '12px',
            marginTop: '6px',
            marginLeft: '0',
            color: error ? '#F95668' : '#6B7280',
            fontFamily: "'IBM Plex Sans', sans-serif",
            fontWeight: 400,
          }}
        >
          {helperText}
        </FormHelperText>
      )}
    </FormControl>
  );
};
