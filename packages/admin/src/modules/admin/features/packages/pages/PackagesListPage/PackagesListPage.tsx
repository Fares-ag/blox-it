import React, { useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { useNavigate } from 'react-router-dom';
import { setList, setLoading } from '../../../../store/slices/packages.slice';
import { apiService } from '@shared/services/api.service';
import type { Package } from '@shared/models/package.model';
import { Table, type Column, Button } from '@shared/components';
import { formatCurrency } from '@shared/utils/formatters';
import './PackagesListPage.scss';

// Dummy data removed - using only localStorage and API

export const PackagesListPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { list, loading } = useAppSelector((state) => state.packages);

  useEffect(() => {
    loadPackages();
  }, []);

  const loadPackages = async () => {
    try {
      dispatch(setLoading(true));
      const response = await apiService.get<Package[]>('/packages/list');

      if (response.status === 'SUCCESS' && response.data) {
        dispatch(setList(Array.isArray(response.data) ? response.data : []));
      } else {
        // Use localStorage only if API fails
        const storedPackages = JSON.parse(localStorage.getItem('packages') || '[]');
        dispatch(setList(storedPackages));
      }
    } catch (error) {
      console.error('Failed to load packages:', error);
      // Use localStorage only on error
      const storedPackages = JSON.parse(localStorage.getItem('packages') || '[]');
      dispatch(setList(storedPackages));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const columns: Column<Package>[] = [
    { id: 'id', label: 'ID', minWidth: 100 },
    {
      id: 'name',
      label: 'Name',
      minWidth: 200,
    },
    {
      id: 'description',
      label: 'Description',
      minWidth: 300,
    },
    {
      id: 'price',
      label: 'Price',
      minWidth: 120,
      align: 'right',
      format: (value) => formatCurrency(value),
    },
  ];

  return (
    <Box className="packages-list-page">
      <Box className="page-header">
        <Typography variant="h2">Packages</Typography>
        <Button variant="primary" onClick={() => navigate('/admin/packages/add')}>
          Create Package
        </Button>
      </Box>

      <Table
        columns={columns}
        rows={list}
        loading={loading}
        onRowClick={(row) => navigate(`/admin/packages/${row.id}`)}
      />
    </Box>
  );
};
