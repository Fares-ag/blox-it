import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import { MultiStepForm, type StepConfig } from '@shared/components';
import { CustomerInfoStep } from '../../components/CustomerInfoStep/CustomerInfoStep';
import { VehicleSelectionStep } from '../../components/VehicleSelectionStep/VehicleSelectionStep';
import { OfferSelectionStep } from '../../components/OfferSelectionStep/OfferSelectionStep';
import { InstallmentPlanStep } from '../../components/InstallmentPlanStep/InstallmentPlanStep';
import { DocumentUploadStep } from '../../components/DocumentUploadStep/DocumentUploadStep';
import { ReviewStep } from '../../components/ReviewStep/ReviewStep';
import { apiService } from '@shared/services/api.service';
import { useAppDispatch } from '../../../../store/hooks';
import { addApplication } from '../../../../store/slices/applications.slice';
import { toast } from 'react-toastify';
import type { Application } from '@shared/models/application.model';
import './AddApplicationPage.scss';

export const AddApplicationPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const steps: StepConfig[] = [
    { label: 'Customer Information', component: CustomerInfoStep },
    { label: 'Vehicle Selection', component: VehicleSelectionStep },
    { label: 'Select Offer', component: OfferSelectionStep },
    { label: 'Installment Plan', component: InstallmentPlanStep },
    { label: 'Upload Documents', component: DocumentUploadStep },
    { label: 'Review Application', component: ReviewStep },
  ];

  const handleSubmit = async (data: any) => {
    try {
      console.log('Submit handler called with data:', data);
      
      // Validate required data before submission
      if (!data.customerInfo) {
        toast.error('Customer information is required');
        return;
      }
      if (!data.vehicle) {
        toast.error('Vehicle selection is required');
        return;
      }
      if (!data.offer) {
        toast.error('Offer selection is required');
        return;
      }
      if (!data.installmentPlan) {
        toast.error('Installment plan is required');
        return;
      }

      // Since there's no backend yet, create a mock Application object
      const mockApplication: Application = {
        id: `APP${Date.now()}`,
        customerName: `${data.customerInfo.firstName || ''} ${data.customerInfo.lastName || ''}`.trim(),
        customerEmail: data.customerInfo.email || '',
        customerPhone: data.customerInfo.phone || '',
        vehicleId: data.vehicle.id || '',
        vehicle: data.vehicle,
        offerId: data.offer.id || '',
        offer: data.offer,
        status: 'draft',
        loanAmount: data.vehicle.price - (data.installmentPlan.downPayment || 0),
        downPayment: data.installmentPlan.downPayment || 0,
        installmentPlan: data.installmentPlan,
        documents: data.documents || [],
        paymentHistory: data.paymentHistory || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        customerInfo: data.customerInfo,
      };

      // Try to submit to backend, but if it fails (no backend), use local storage
      try {
        const response = await apiService.post<Application>('/sales/create-application', data);
        if (response.status === 'SUCCESS' && response.data) {
          dispatch(addApplication(response.data));
          toast.success('Application created successfully!');
          navigate('/admin/applications');
          return;
        }
      } catch (error: any) {
        // Backend not available - use local storage instead
        console.log('Backend not available, using local storage:', error.message);
        
        // Store in Redux for now (works without backend)
        dispatch(addApplication(mockApplication));
        
        // Also store in localStorage for persistence
        const storedApplications = JSON.parse(localStorage.getItem('applications') || '[]');
        storedApplications.push(mockApplication);
        localStorage.setItem('applications', JSON.stringify(storedApplications));
        
        toast.success('Application saved locally! (Backend not connected)');
        navigate('/admin/applications');
        return;
      }
    } catch (error: any) {
      console.error('Submission error details:', error);
      toast.error(error.message || 'Failed to create application. Please try again.');
    }
  };

  const handleCancel = () => {
    navigate('/admin/applications');
  };

  return (
    <Box className="add-application-page">
      <Typography variant="h2" className="page-title">
        Create New Application
      </Typography>
      <MultiStepForm steps={steps} onSubmit={handleSubmit} onCancel={handleCancel} />
    </Box>
  );
};
