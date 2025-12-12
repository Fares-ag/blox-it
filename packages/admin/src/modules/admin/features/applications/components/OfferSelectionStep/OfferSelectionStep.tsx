import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, Paper, RadioGroup, FormControlLabel, Radio } from '@mui/material';
import { type StepProps, Loading } from '@shared/components';
import { apiService } from '@shared/services/api.service';
import type { Offer } from '@shared/models/offer.model';
import './OfferSelectionStep.scss';

// Dummy data removed - using only localStorage and API

export const OfferSelectionStep: React.FC<StepProps> = ({ data, updateData }) => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string>(data.offerId || '');

  useEffect(() => {
    loadOffers();
  }, []);

  const loadOffers = async () => {
    setLoading(true);
    try {
      const response = await apiService.get<Offer[]>('/sales/list-offers');

      if (response.status === 'SUCCESS' && response.data) {
        const offersList = Array.isArray(response.data) ? response.data : [];
        setOffers(offersList);
        if (!selectedOfferId && offersList.length > 0) {
          const defaultOffer = offersList.find((o) => o.isDefault) || offersList[0];
          setSelectedOfferId(defaultOffer.id);
          updateData({ offerId: defaultOffer.id, offer: defaultOffer });
        }
      } else {
        // Use localStorage only if API fails
        const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
        setOffers(storedOffers);
        if (!selectedOfferId && storedOffers.length > 0) {
          const defaultOffer = storedOffers.find((o: Offer) => o.isDefault) || storedOffers[0];
          setSelectedOfferId(defaultOffer.id);
          updateData({ offerId: defaultOffer.id, offer: defaultOffer });
        }
      }
    } catch (error) {
      console.error('Failed to load offers:', error);
      // Use localStorage only on error
      const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
      setOffers(storedOffers);
      if (!selectedOfferId && storedOffers.length > 0) {
        const defaultOffer = storedOffers.find((o: Offer) => o.isDefault) || storedOffers[0];
        setSelectedOfferId(defaultOffer.id);
        updateData({ offerId: defaultOffer.id, offer: defaultOffer });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOfferChange = (offerId: string) => {
    setSelectedOfferId(offerId);
    const selectedOffer = offers.find((o) => o.id === offerId);
    if (selectedOffer) {
      updateData({ offerId: selectedOffer.id, offer: selectedOffer });
    }
  };

  if (loading) {
    return <Loading />;
  }

  if (offers.length === 0) {
    return (
      <Box className="offer-selection-step">
        <Typography variant="h3" className="section-title">
          Select Offer
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
          No offers available. Please contact administrator.
        </Typography>
      </Box>
    );
  }

  return (
    <Box className="offer-selection-step">
      <Typography variant="h3" className="section-title">
        Select Offer
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Choose an offer to calculate the rental rate for this application. The annual rental rate from the selected offer will be used for installment calculations.
      </Typography>

      <RadioGroup value={selectedOfferId || ''} onChange={(e) => handleOfferChange(e.target.value)}>
        <Grid container spacing={2}>
          {offers.map((offer) => (
            <Grid item xs={12} md={6} key={offer.id}>
              <Paper
                className={`offer-card ${selectedOfferId === offer.id ? 'selected' : ''} ${offer.isDefault ? 'default' : ''}`}
                onClick={() => handleOfferChange(offer.id)}
              >
                <FormControlLabel
                  value={offer.id}
                  control={<Radio />}
                  label=""
                  sx={{ margin: 0 }}
                />
                <Box className="offer-content">
                  <Box className="offer-header">
                    <Typography variant="h4">{offer.name}</Typography>
                    {offer.isDefault && (
                      <Typography variant="caption" className="default-badge">
                        Default
                      </Typography>
                    )}
                  </Box>
                  <Box className="offer-details">
                    <Typography variant="body2">
                      Annual Rent Rate: <strong>{offer.annualRentRate}%</strong>
                    </Typography>
                    <Typography variant="body2">
                      Insurance: <strong>
                        {offer.insuranceRate?.name || offer.insuranceRateId 
                          ? (offer.insuranceRate?.annualRate || offer.annualInsuranceRate || 'N/A') + '%'
                          : offer.annualInsuranceRate 
                            ? offer.annualInsuranceRate + '%'
                            : 'Not set'}
                      </strong>
                      {offer.insuranceRate?.coverageType && (
                        <Typography variant="caption" display="block" sx={{ mt: 0.5, textTransform: 'capitalize' }}>
                          {offer.insuranceRate.coverageType}
                        </Typography>
                      )}
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </RadioGroup>
    </Box>
  );
};
