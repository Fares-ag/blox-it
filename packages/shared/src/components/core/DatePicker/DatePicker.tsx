import React from 'react';
import { TextField } from '@mui/material';
import type { TextFieldProps } from '@mui/material';
import { DatePicker as MuiDatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import moment from 'moment';
type Moment = moment.Moment;

export interface DatePickerProps extends Omit<TextFieldProps, 'value' | 'onChange'> {
  value: string | Date | Moment | null;
  onChange: (value: Moment | null) => void;
  format?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  format = 'DD, MMMM YYYY',
  label,
  ...props
}) => {
  const momentValue = value ? moment(value) : null;

  return (
    <LocalizationProvider dateAdapter={AdapterMoment}>
      <MuiDatePicker
        value={momentValue}
        onChange={onChange}
        format={format}
        slotProps={{
          textField: {
            ...props,
            label,
            fullWidth: true,
            variant: 'outlined',
            sx: {
              '& .MuiOutlinedInput-root': {
                height: '48px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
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
                '& .MuiInputBase-input': {
                  padding: '0 16px',
                  height: '48px',
                  fontSize: '14px',
                  lineHeight: '1.5',
                  color: '#000000',
                  fontFamily: "'IBM Plex Sans', sans-serif",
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
              '& .MuiInputAdornment-root': {
                '& .MuiSvgIcon-root': {
                  color: '#6B7280',
                },
              },
            },
          },
        }}
      />
    </LocalizationProvider>
  );
};
