import React, { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, Chip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Visibility, FileDownload } from '@mui/icons-material';
import type { Application } from '@shared/models/application.model';
import { StatusBadge, Loading, EmptyState } from '@shared/components';
import { formatDateTime, formatCurrency } from '@shared/utils/formatters';
import { apiService } from '@shared/services/api.service';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { setApplications, setLoading, setError } from '../../../../store/slices/application.slice';
import { toast } from 'react-toastify';
import './ApplicationsListPage.scss';

// Dummy data removed - using only localStorage and API

export const ApplicationsListPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { list, loading } = useAppSelector((state) => state.application);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      dispatch(setLoading(true));
      // TODO: Replace with actual API call when backend is ready
      // const response = await apiService.get<Application[]>('/customer/applications');
      // if (response.status === 'SUCCESS' && response.data) {
      //   dispatch(setApplications(response.data));
      // }

      // Use localStorage only - no dummy data
      // Check both customer-applications and admin's applications (for approved apps)
      const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
      const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
      
      // Merge applications, prioritizing customer-applications for duplicates
      const appMap = new Map<string, Application>();
      [...adminApps, ...customerApps].forEach((app) => {
        appMap.set(app.id, app);
      });
      const allApplications = Array.from(appMap.values());
      
      dispatch(setApplications(allApplications));
    } catch (error: any) {
      dispatch(setError(error.message || 'Failed to load applications'));
      toast.error('Failed to load applications');
      // Use localStorage only on error - no dummy data
      const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
      const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
      
      // Merge applications, prioritizing customer-applications for duplicates
      const appMap = new Map<string, Application>();
      [...adminApps, ...customerApps].forEach((app) => {
        appMap.set(app.id, app);
      });
      const allApplications = Array.from(appMap.values());
      
      dispatch(setApplications(allApplications));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleViewDetails = (applicationId: string) => {
    navigate(`/customer/my-applications/${applicationId}`);
  };

  if (loading) {
    return (
      <Box className="applications-list-page">
        <Loading />
      </Box>
    );
  }

  return (
    <Box className="applications-list-page">
      <Typography variant="h4" className="page-title">
        My Applications
      </Typography>
      <Typography variant="body2" color="text.secondary" className="page-subtitle">
        View and manage your vehicle financing applications
      </Typography>

      {list.length === 0 ? (
        <EmptyState
          title="No applications found"
          message="You haven't submitted any applications yet. Browse vehicles to get started."
          action={
            <Button
              variant="contained"
              onClick={() => navigate('/customer/vehicles')}
              sx={{
                backgroundColor: '#00CFA2',
                '&:hover': {
                  backgroundColor: '#0A6B6A',
                },
              }}
            >
              Browse Vehicles
            </Button>
          }
        />
      ) : (
        <Box className="applications-grid">
          {list.map((application) => (
            <Card key={application.id} className="application-card">
              <CardContent>
                <Box className="card-header">
                  <Box>
                    <Typography variant="h6" className="application-id">
                      Application #{application.id}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {application.vehicle
                        ? `${application.vehicle.make} ${application.vehicle.model} ${application.vehicle.trim}`
                        : 'Vehicle Information'}
                    </Typography>
                  </Box>
                  <StatusBadge status={application.status} />
                </Box>

                <Box className="card-details">
                  <Box className="detail-row">
                    <Typography variant="caption" color="text.secondary">
                      Vehicle Price
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {application.vehicle
                        ? formatCurrency(application.vehicle.price)
                        : 'N/A'}
                    </Typography>
                  </Box>
                  <Box className="detail-row">
                    <Typography variant="caption" color="text.secondary">
                      Down Payment
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {formatCurrency(application.downPayment)}
                    </Typography>
                  </Box>
                  <Box className="detail-row">
                    <Typography variant="caption" color="text.secondary">
                      Loan Amount
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {formatCurrency(application.loanAmount)}
                    </Typography>
                  </Box>
                  <Box className="detail-row">
                    <Typography variant="caption" color="text.secondary">
                      Created
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {application.createdAt ? formatDateTime(application.createdAt) : 'N/A'}
                    </Typography>
                  </Box>
                </Box>

                <Box className="card-actions">
                  <Button
                    variant="outlined"
                    startIcon={<Visibility />}
                    onClick={() => handleViewDetails(application.id)}
                    className="view-button"
                  >
                    View Details
                  </Button>
                  {application.contractGenerated && (
                    <Button
                      variant="outlined"
                      startIcon={<FileDownload />}
                      className="download-button"
                    >
                      Download Contract
                    </Button>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
};
