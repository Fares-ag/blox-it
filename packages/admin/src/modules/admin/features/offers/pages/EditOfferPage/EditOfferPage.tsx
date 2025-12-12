import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Paper, Switch, FormControlLabel } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { setSelected, setLoading, updateOffer } from '../../../../store/slices/offers.slice';
import { apiService } from '@shared/services/api.service';
import type { Offer } from '@shared/models/offer.model';
import type { InsuranceRate } from '@shared/models/insurance-rate.model';
import { Button, Input, Loading, Select, type SelectOption } from '@shared/components';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import './EditOfferPage.scss';

// Dummy data removed - using only localStorage and API

export const EditOfferPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { selected, loading } = useAppSelector((state) => state.offers);
  const [saving, setSaving] = useState(false);
  const [insuranceRates, setInsuranceRates] = useState<InsuranceRate[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<Offer>({
    defaultValues: selected || {},
  });

  useEffect(() => {
    loadInsuranceRates();
  }, []);

  useEffect(() => {
    if (id && (!selected || selected.id !== id)) {
      loadOffer();
    } else if (selected) {
      Object.keys(selected).forEach((key) => {
        setValue(key as keyof Offer, selected[key as keyof Offer] as any);
      });
      if (selected.insuranceRateId) {
        setValue('insuranceRateId', selected.insuranceRateId);
      }
    }
  }, [id, selected, setValue]);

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

  const loadOffer = async () => {
    if (!id) return;

    try {
      dispatch(setLoading(true));
      const response = await apiService.get<Offer>(`/sales/offer-details/${id}`);

      if (response.status === 'SUCCESS' && response.data) {
        dispatch(setSelected(response.data));
      } else {
        // Use localStorage only if API fails
        const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
        const storedOffer = storedOffers.find((o: Offer) => o.id === id);
        if (storedOffer) {
          dispatch(setSelected(storedOffer));
        }
      }
    } catch (error) {
      console.error('Failed to load offer:', error);
      // Use localStorage only on error
      const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
      const storedOffer = storedOffers.find((o: Offer) => o.id === id);
      if (storedOffer) {
        dispatch(setSelected(storedOffer));
      } else {
        toast.error('Failed to load offer');
        navigate('/admin/offers');
      }
    } finally {
      dispatch(setLoading(false));
    }
  };

  const onSubmit = async (data: any) => {
    if (!id) return;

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
        const response = await apiService.post<Offer>(`/sales/update-offer/${id}`, payload);

        if (response.status === 'SUCCESS' && response.data) {
          dispatch(updateOffer(response.data));
          toast.success('Offer updated successfully');
          navigate(`/admin/offers`);
          return;
        }
      } catch (error: any) {
        // Backend not available - use localStorage instead
        console.log('Backend not available, using localStorage:', error.message);
        
        const updatedOffer: Offer = {
          ...(selected || {}),
          ...payload,
          id,
          updatedAt: new Date().toISOString(),
        } as Offer;

        // Store in Redux
        dispatch(updateOffer(updatedOffer));

        // Update in localStorage
        const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
        const index = storedOffers.findIndex((o: Offer) => o.id === id);
        if (index !== -1) {
          storedOffers[index] = updatedOffer;
        } else {
          storedOffers.push(updatedOffer);
        }
        localStorage.setItem('offers', JSON.stringify(storedOffers));

        toast.success('Offer updated locally! (Backend not connected)');
        navigate(`/admin/offers`);
        return;
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update offer');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !selected) {
    return <Loading fullScreen message="Loading offer..." />;
  }

  return (
    <Box className="edit-offer-page">
      <Box className="page-header">
        <Button variant="secondary" onClick={() => navigate('/admin/offers')}>
          Cancel
        </Button>
        <Typography variant="h2">Edit Offer</Typography>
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
            {!watch('insuranceRateId') && (selected?.annualInsuranceRate || selected?.annualInsuranceRateProvider) && (
              <Grid item xs={12}>
                <Box sx={{ p: 2, backgroundColor: '#fff3cd', borderRadius: 2, border: '1px solid #ffc107' }}>
                  <Typography variant="body2" color="warning.main">
                    This offer currently uses legacy insurance rate fields. Select an Insurance Rate product above to migrate to the new system.
                  </Typography>
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      Current Legacy Rates: Annual Rate: {selected?.annualInsuranceRate}% | Provider Rate: {selected?.annualInsuranceRateProvider}%
                    </Typography>
                  </Box>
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
              Save Changes
            </Button>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};
