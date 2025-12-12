import React from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Grid, Box, Typography } from '@mui/material';
import * as yup from 'yup';
import { Input, DatePicker, Select, type SelectOption, type StepProps } from '@shared/components';
import moment from 'moment';
import moment from 'moment';
type Moment = moment.Moment;
import './CustomerInfoStep.scss';

const schema = yup.object().shape({
  firstName: yup.string().required('First name is required'),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  phone: yup.string().required('Phone number is required'),
  dateOfBirth: yup.string().required('Date of birth is required'),
  nationality: yup.string().required('Nationality is required'),
  street: yup.string().required('Street address is required'),
  city: yup.string().required('City is required'),
  country: yup.string().required('Country is required'),
  postalCode: yup.string().required('Postal code is required'),
  company: yup.string().required('Company name is required'),
  position: yup.string().required('Position is required'),
  employmentType: yup.string().required('Employment type is required'),
  employmentDuration: yup.string().required('Employment duration is required'),
  monthlyIncome: yup.number().required('Monthly income is required').min(0),
});

export const CustomerInfoStep: React.FC<StepProps> = ({ data, updateData }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: data.customerInfo || {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: null,
      nationality: '',
      street: '',
      city: '',
      country: '',
      postalCode: '',
      company: '',
      position: '',
      employmentType: '',
      employmentDuration: '',
      monthlyIncome: 0,
    },
  });

  const dateOfBirth = watch('dateOfBirth');

  React.useEffect(() => {
    const subscription = watch((value) => {
      updateData({ customerInfo: value });
    });
    return () => subscription.unsubscribe();
  }, [watch, updateData]);

  const handleDateChange = (value: Moment | null) => {
    setValue('dateOfBirth', value ? value.format('YYYY-MM-DD') : '', { shouldValidate: true });
  };

  const employmentTypes: SelectOption[] = [
    { value: 'gov-or-semi-gov', label: 'Government or Semi-Government' },
    { value: 'private-international', label: 'Private International' },
    { value: 'private-local', label: 'Private Local' },
    { value: 'self-employed', label: 'Self-Employed' },
  ];

  const employmentDurations: SelectOption[] = [
    { value: 'less-than-6-months', label: 'Less than 6 months' },
    { value: 'between-6-12-months', label: 'Between 6 and 12 months' },
    { value: 'more-than-12-months', label: 'More than 12 months' },
  ];

  return (
    <Box component="form" className="customer-info-step">
      <Typography variant="h3" className="section-title">
        Personal Information
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} sm={6}>
          <Input
            label="First Name"
            {...register('firstName')}
            error={!!errors.firstName}
            helperText={errors.firstName?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Last Name"
            {...register('lastName')}
            error={!!errors.lastName}
            helperText={errors.lastName?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Email"
            type="email"
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Phone Number"
            {...register('phone')}
            error={!!errors.phone}
            helperText={errors.phone?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <DatePicker
            label="Date of Birth"
            value={dateOfBirth ? moment(dateOfBirth) : null}
            onChange={handleDateChange}
            format="DD/MM/YYYY"
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Nationality"
            {...register('nationality')}
            error={!!errors.nationality}
            helperText={errors.nationality?.message as string}
          />
        </Grid>
      </Grid>

      <Typography variant="h3" className="section-title" sx={{ mt: 4 }}>
        Address
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Input
            label="Street Address"
            {...register('street')}
            error={!!errors.street}
            helperText={errors.street?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="City"
            {...register('city')}
            error={!!errors.city}
            helperText={errors.city?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Country"
            {...register('country')}
            error={!!errors.country}
            helperText={errors.country?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Postal Code"
            {...register('postalCode')}
            error={!!errors.postalCode}
            helperText={errors.postalCode?.message as string}
          />
        </Grid>
      </Grid>

      <Typography variant="h3" className="section-title" sx={{ mt: 4 }}>
        Employment Information
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} sm={6}>
          <Input
            label="Company Name"
            {...register('company')}
            error={!!errors.company}
            helperText={errors.company?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Position"
            {...register('position')}
            error={!!errors.position}
            helperText={errors.position?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Select
            label="Employment Type"
            value={watch('employmentType')}
            onChange={(e) => setValue('employmentType', e.target.value)}
            options={employmentTypes}
            error={!!errors.employmentType}
            helperText={errors.employmentType?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Select
            label="Employment Duration"
            value={watch('employmentDuration')}
            onChange={(e) => setValue('employmentDuration', e.target.value)}
            options={employmentDurations}
            error={!!errors.employmentDuration}
            helperText={errors.employmentDuration?.message as string}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Input
            label="Monthly Income (QAR)"
            type="number"
            {...register('monthlyIncome', { valueAsNumber: true })}
            error={!!errors.monthlyIncome}
            helperText={errors.monthlyIncome?.message as string}
          />
        </Grid>
      </Grid>
    </Box>
  );
};
