import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Alert, Chip } from '@mui/material';
import { Celebration } from '@mui/icons-material';
import { vehicleService, type VehicleFilters } from '../../../../services/vehicle.service';
import type { Product } from '@shared/models/product.model';
import type { Promotion } from '@shared/models/promotion.model';
import { VehicleCard } from '../../components/VehicleCard/VehicleCard';
import { VehicleFilter } from '../../components/VehicleFilter/VehicleFilter';
import { SearchBar, Loading, EmptyState } from '@shared/components';
import { formatCurrency } from '@shared/utils/formatters';
import { toast } from 'react-toastify';
import moment from 'moment';
import './VehicleBrowsePage.scss';

// Dummy data removed - using only localStorage and API

export const VehicleBrowsePage: React.FC = () => {
  const [vehicles, setVehicles] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<VehicleFilters>({
    page: 1,
    limit: 12,
  });
  const [totalCount, setTotalCount] = useState(0);
  const [activePromotions, setActivePromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    loadVehicles();
    loadActivePromotions();
  }, [filters, searchTerm]);

  const loadActivePromotions = () => {
    try {
      // Load promotions from admin localStorage
      const storedPromotions = JSON.parse(localStorage.getItem('promotions') || '[]');
      const now = moment();
      
      // Filter active promotions that are currently valid (show max 2)
      const active = storedPromotions
        .filter((promo: Promotion) => {
          if (promo.status !== 'active') return false;
          const startDate = moment(promo.startDate);
          const endDate = moment(promo.endDate);
          return now.isBetween(startDate, endDate, 'day', '[]'); // inclusive
        })
        .slice(0, 2); // Show max 2 promotions
      
      setActivePromotions(active);
    } catch (error) {
      console.error('Error loading promotions:', error);
    }
  };

  const loadVehicles = async () => {
    try {
      setLoading(true);
      const searchFilters: VehicleFilters = {
        ...filters,
        search: searchTerm || undefined,
      };

      // Try API first, then fallback to localStorage (from admin) + dummy data
      try {
        const response = await vehicleService.getVehicles(searchFilters);
        if (response.status === 'SUCCESS' && response.data) {
          // Filter to only show active vehicles
          const activeVehicles = response.data.filter((v) => v.status === 'active');
          setVehicles(activeVehicles);
          setTotalCount(response.meta?.total || activeVehicles.length);
          return;
        }
      } catch (error) {
        // API failed, use localStorage only
        console.log('API failed, using localStorage only:', error);
      }

      // Use localStorage only - no dummy data, filter to active vehicles only
      const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      const allProducts = storedProducts;
      // Only show active vehicles to customers
      let filteredVehicles = allProducts.filter((v) => v.status === 'active');

      // Apply search filter
      if (searchTerm) {
        filteredVehicles = filteredVehicles.filter(
          (v) =>
            v.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
            v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
            v.id.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      // Apply other filters
      if (filters.make) {
        filteredVehicles = filteredVehicles.filter((v) => v.make === filters.make);
      }
      if (filters.model) {
        filteredVehicles = filteredVehicles.filter((v) => v.model === filters.model);
      }
      if (filters.condition) {
        filteredVehicles = filteredVehicles.filter((v) => v.condition === filters.condition);
      }
      if (filters.minPrice) {
        filteredVehicles = filteredVehicles.filter((v) => v.price >= filters.minPrice!);
      }
      if (filters.maxPrice) {
        filteredVehicles = filteredVehicles.filter((v) => v.price <= filters.maxPrice!);
      }
      if (filters.minYear) {
        filteredVehicles = filteredVehicles.filter((v) => v.modelYear >= filters.minYear!);
      }
      if (filters.maxYear) {
        filteredVehicles = filteredVehicles.filter((v) => v.modelYear <= filters.maxYear!);
      }

      setVehicles(filteredVehicles);
      setTotalCount(filteredVehicles.length);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load vehicles');
      // Use localStorage only on error - no dummy data, filter to active vehicles
      const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      const allProducts = storedProducts;
      const activeVehicles = allProducts.filter((v) => v.status === 'active');
      setVehicles(activeVehicles);
      setTotalCount(activeVehicles.length);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setFilters({ ...filters, page: 1 }); // Reset to first page on search
  };

  const handleFilterChange = (newFilters: Partial<VehicleFilters>) => {
    setFilters({ ...filters, ...newFilters, page: 1 }); // Reset to first page on filter change
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Box className="vehicle-browse-page">
      <Box className="page-header">
        <Typography variant="h2">Browse Vehicles</Typography>
        <Typography variant="body2" className="vehicle-count">
          {totalCount} vehicle{totalCount !== 1 ? 's' : ''} available
        </Typography>
      </Box>

      <Box className="search-section">
        <SearchBar
          placeholder="Search by make, model, or ID..."
          onSearch={handleSearch}
          value={searchTerm}
        />
      </Box>

      {/* Active Promotions Banner */}
      {activePromotions.length > 0 && (
        <Box className="promotions-banner" sx={{ mb: 3 }}>
          {activePromotions.map((promo) => (
            <Alert
              key={promo.id}
              severity="success"
              icon={<Celebration />}
              sx={{
                mb: 1,
                backgroundColor: 'rgba(0, 207, 162, 0.1)',
                border: '1px solid #00CFA2',
                borderRadius: '8px',
                '& .MuiAlert-icon': { color: '#00CFA2' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                    {promo.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {promo.description}
                  </Typography>
                </Box>
                <Chip
                  label={
                    promo.discountType === 'percentage' 
                      ? `${promo.discountValue}% OFF`
                      : `SAVE ${formatCurrency(promo.discountValue)}`
                  }
                  sx={{
                    backgroundColor: '#00CFA2',
                    color: '#FFFFFF',
                    fontWeight: 700,
                  }}
                />
              </Box>
            </Alert>
          ))}
        </Box>
      )}

      <Box className="main-content-wrapper">
        <Paper className="filter-panel-wrapper">
          <VehicleFilter filters={filters} onChange={handleFilterChange} />
        </Paper>

        <Box className="vehicles-grid-wrapper">
          {loading ? (
            <Box className="loading-container">
              <Loading />
            </Box>
          ) : vehicles.length === 0 ? (
            <EmptyState
              title="No vehicles found"
              message="Try adjusting your search or filters to find more vehicles."
            />
          ) : (
            <>
              <Box className="vehicles-grid">
                {vehicles.map((vehicle) => (
                  <VehicleCard key={vehicle.id} vehicle={vehicle} />
                ))}
              </Box>

              {/* Pagination - Simple version for now */}
              {totalCount > (filters.limit || 12) && (
                <Box className="pagination-section">
                  <Typography variant="body2" className="pagination-text">
                    Showing {((filters.page || 1) - 1) * (filters.limit || 12) + 1} -{' '}
                    {Math.min((filters.page || 1) * (filters.limit || 12), totalCount)} of {totalCount}
                  </Typography>
                </Box>
              )}
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};

