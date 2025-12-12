import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Paper, Switch, FormControlLabel } from '@mui/material';
import { useAppDispatch } from '../../../../store/hooks';
import { addOffer, setLoading } from '../../../../store/slices/offers.slice';
import { apiService } from '@shared/services/api.service';
import type { Offer } from '@shared/models/offer.model';
import type { InsuranceRate } from '@shared/models/insurance-rate.model';
import { Button, Input, Select, type SelectOption, Loading } from '@shared/components';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import './AddOfferPage.scss';

// Dummy data removed - using only localStorage and API

export const AddOfferPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [saving, setSaving] = useState(false);
  const [insuranceRates, setInsuranceRates] = useState<InsuranceRate[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>>({
    defaultValues: {
      name: '',
      annualRentRate: 0,
      annualRentRateFunder: 0,
      insuranceRateId: '',
      isDefault: false,
      status: 'active',
      isAdmin: false,
    },
  });

  useEffect(() => {
    loadInsuranceRates();
  }, []);

  const loadInsuranceRates = async () => {
    try {
      setLoadingRates(true);
      const response = await apiService.get<InsuranceRate[]>('/insurance-rates/list');

      if (response.status === 'SUCCESS' && response.data) {
        const activeRates = (Array.isArray(response.data) ? response.data : []).filter(
          (ir) => ir.status === 'active'
        );
        setInsuranceRates(activeRates);
      } else {
        // Use localStorage only if API fails
        const storedRates = JSON.parse(localStorage.getItem('insurance-rates') || '[]');
        setInsuranceRates(storedRates.filter((ir: InsuranceRate) => ir.status === 'active'));
      }
    } catch (error) {
      console.error('Failed to load insurance rates:', error);
      // Use localStorage only on error
      const storedRates = JSON.parse(localStorage.getItem('insurance-rates') || '[]');
      setInsuranceRates(storedRates.filter((ir: InsuranceRate) => ir.status === 'active'));
    } finally {
      setLoadingRates(false);
    }
  };

  const insuranceRateOptions: SelectOption[] = insuranceRates.map((ir) => ({
    value: ir.id,
    label: `${ir.name} (${ir.annualRate}%)`,
  }));

  const selectedInsuranceRate = insuranceRates.find((ir) => ir.id === watch('insuranceRateId'));

  const onSubmit = async (data: any) => {
    try {
      setSaving(true);
      // Only send insuranceRateId, not the full object
      const payload = {
        ...data,
        insuranceRateId: data.insuranceRateId || undefined,
      };
      // Remove legacy fields if insuranceRateId is provided
      if (payload.insuranceRateId) {
        delete payload.annualInsuranceRate;
        delete payload.annualInsuranceRateProvider;
      }

      try {
        const response = await apiService.post<Offer>('/sales/create-offer', payload);

        if (response.status === 'SUCCESS' && response.data) {
          dispatch(addOffer(response.data));
          toast.success('Offer created successfully');
          navigate('/admin/offers');
          return;
        }
      } catch (error: any) {
        // Backend not available - use localStorage instead
        console.log('Backend not available, using localStorage:', error.message);
        
        const mockOffer: Offer = {
          id: `OFFER${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Store in Redux
        dispatch(addOffer(mockOffer));

        // Store in localStorage
        const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
        storedOffers.push(mockOffer);
        localStorage.setItem('offers', JSON.stringify(storedOffers));

        toast.success('Offer saved locally! (Backend not connected)');
        navigate('/admin/offers');
        return;
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create offer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box className="add-offer-page">
      <Box className="page-header">
        <Button variant="secondary" onClick={() => navigate('/admin/offers')}>
          Cancel
        </Button>
        <Typography variant="h2">Create New Offer</Typography>
      </Box>

      <Paper className="form-container">
        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Input
                label="Offer Name"
                {...register('name', { required: 'Offer name is required' })}
                error={!!errors.name}
                helperText={errors.name?.message}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Input
                label="Annual Rent Rate (%)"
                type="number"
                {...register('annualRentRate', { required: true, valueAsNumber: true })}
                error={!!errors.annualRentRate}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Input
                label="Annual Rent Rate for Funder (%)"
                type="number"
                {...register('annualRentRateFunder', { valueAsNumber: true })}
                error={!!errors.annualRentRateFunder}
              />
            </Grid>
            <Grid item xs={12}>
              <Select
                label="Insurance Rate"
                value={watch('insuranceRateId') || ''}
                onChange={(e) => setValue('insuranceRateId', e.target.value)}
                options={insuranceRateOptions}
                loading={loadingRates}
                required
                error={!!errors.insuranceRateId}
                helperText={errors.insuranceRateId?.message || 'Select an insurance rate product from the Insurance & Rates catalog'}
              />
            </Grid>
            {selectedInsuranceRate && (
              <Grid item xs={12}>
                <Box sx={{ p: 2, backgroundColor: '#f0f9ff', borderRadius: 2, border: '1px solid #0ea5e9' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Selected Insurance: {selectedInsuranceRate.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Coverage Type: <strong>{selectedInsuranceRate.coverageType}</strong> | Annual Rate: <strong>{selectedInsuranceRate.annualRate}%</strong> | Provider Rate: <strong>{selectedInsuranceRate.providerRate}%</strong>
                  </Typography>
                  {selectedInsuranceRate.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {selectedInsuranceRate.description}
                    </Typography>
                  )}
                </Box>
              </Grid>
            )}
            {insuranceRateOptions.length === 0 && !loadingRates && (
              <Grid item xs={12}>
                <Box sx={{ p: 2, backgroundColor: '#fef3c7', borderRadius: 2, border: '1px solid #f59e0b' }}>
                  <Typography variant="body2" color="warning.main">
                    No active insurance rates available. Please create insurance rates in the <strong>Insurance & Rates</strong> section first.
                  </Typography>
                </Box>
              </Grid>
            )}
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={watch('isDefault') || false}
                    onChange={(e) => setValue('isDefault', e.target.checked)}
                  />
                }
                label="Set as Default Offer"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={watch('status') === 'active'}
                    onChange={(e) => setValue('status', e.target.checked ? 'active' : 'deactive')}
                  />
                }
                label="Active"
              />
            </Grid>
          </Grid>

          <Box className="form-actions">
            <Button variant="secondary" onClick={() => navigate('/admin/offers')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Create Offer
            </Button>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};
