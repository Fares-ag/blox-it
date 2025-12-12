import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Grid, Paper } from '@mui/material';
import { type StepProps, Input, Button, Loading } from '@shared/components';
import { apiService } from '@shared/services/api.service';
import type { Product } from '@shared/models/product.model';
import { formatCurrency } from '@shared/utils/formatters';
import { toast } from 'react-toastify';
import './VehicleSelectionStep.scss';

// Dummy data removed - using only localStorage and API

export const VehicleSelectionStep: React.FC<StepProps> = ({ data, updateData }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Product | null>(
    data.vehicleId ? { id: data.vehicleId } as Product : null
  );

  const searchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      // Use the same approach as ProductsListPage to fetch all admin vehicles
      const params: any = {
        page: 1,
        limit: 100, // Increased limit to show more vehicles from admin platform
      };
      
      if (searchTerm) {
        params.search = searchTerm;
      }

      const response = await apiService.get<{ products: Product[]; total: number }>('/product/list-products', {
        params,
      });

      if (response.status === 'SUCCESS' && response.data) {
        const productsList = Array.isArray(response.data.products) ? response.data.products : [];
        setProducts(productsList);
        if (productsList.length === 0 && !searchTerm) {
          console.log('No vehicles found in the admin platform');
        }
      } else {
        // Use localStorage only if API response is not successful
        const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
        let filtered = storedProducts;
        if (searchTerm) {
          filtered = storedProducts.filter(
            (v: Product) =>
              v.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
              v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
              v.id.toLowerCase().includes(searchTerm.toLowerCase())
          );
        }
        setProducts(filtered);
      }
    } catch (error: any) {
      console.error('Failed to load vehicles from admin platform:', error);
      // Use localStorage only on error
      const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      let filtered = storedProducts;
      if (searchTerm) {
        filtered = storedProducts.filter(
          (v: Product) =>
            v.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
            v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
            v.id.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      setProducts(filtered);
      // Only show error toast if it's not a network error (which suggests API is down)
      if (error.message && !error.message.includes('Network error')) {
        toast.warning('Using offline data. Some vehicles may not be available.');
      }
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    searchVehicles();
  }, [searchVehicles]);

  const handleSelectVehicle = (vehicle: Product) => {
    setSelectedVehicle(vehicle);
    updateData({ vehicleId: vehicle.id, vehicle });
  };

  return (
    <Box className="vehicle-selection-step">
      <Typography variant="h3" className="section-title">
        Search and Select Vehicle
      </Typography>

      <Box className="search-section">
        <Input
          label="Search by Make, Model, or ID"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Enter vehicle details..."
        />
      </Box>

      {loading ? (
        <Loading />
      ) : products.length > 0 ? (
        <Grid container spacing={2} className="vehicles-grid">
          {products.map((vehicle) => (
            <Grid item xs={12} sm={6} md={4} key={vehicle.id}>
              <Paper
                className={`vehicle-card ${selectedVehicle?.id === vehicle.id ? 'selected' : ''}`}
                onClick={() => handleSelectVehicle(vehicle)}
              >
                <Typography variant="h4">{vehicle.make} {vehicle.model}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {vehicle.trim} • {vehicle.modelYear}
                </Typography>
                <Typography variant="h5" className="price">
                  {formatCurrency(vehicle.price)}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {vehicle.condition} • {vehicle.mileage.toLocaleString()} km
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ mt: 3, textAlign: 'center', py: 4 }}>
          <Typography variant="body1" color="text.secondary">
            {searchTerm ? 'No vehicles found matching your search.' : 'No vehicles available. Please try searching or check back later.'}
          </Typography>
        </Box>
      )}

      {selectedVehicle && (
        <Box className="selected-vehicle-info">
          <Typography variant="h4">Selected Vehicle</Typography>
          <Typography variant="body1">
            {selectedVehicle.make} {selectedVehicle.model} {selectedVehicle.trim} ({selectedVehicle.modelYear})
          </Typography>
          <Typography variant="body2">
            Price: {formatCurrency(selectedVehicle.price)}
          </Typography>
        </Box>
      )}
    </Box>
  );
};
