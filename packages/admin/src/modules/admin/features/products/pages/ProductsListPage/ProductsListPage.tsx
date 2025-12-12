import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, IconButton } from '@mui/material';
import { Edit, Delete } from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { useNavigate } from 'react-router-dom';
import { setList, setLoading, setPage, setLimit, setFilters, clearFilters, removeProduct } from '../../../../store/slices/products.slice';
import { apiService } from '@shared/services/api.service';
import type { Product } from '@shared/models/product.model';
import { Table, type Column, Button, StatusBadge, SearchBar, FilterPanel, type FilterConfig, ExportButton, ConfirmDialog } from '@shared/components';
import { formatCurrency } from '@shared/utils/formatters';
import { toast } from 'react-toastify';
import './ProductsListPage.scss';

// Dummy data removed - using only localStorage and API

export const ProductsListPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { list, loading, pagination, filters } = useAppSelector((state) => state.products);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);

  useEffect(() => {
    loadProducts();
  }, [pagination.page, pagination.limit, filters, searchTerm]);

  const loadProducts = async () => {
    try {
      dispatch(setLoading(true));
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      };
      
      if (searchTerm) {
        params.search = searchTerm;
      }

      const response = await apiService.get<{ products: Product[]; total: number }>('/product/list-products', {
        params,
      });

      if (response.status === 'SUCCESS' && response.data) {
        dispatch(setList({ products: response.data.products || [], total: response.data.total || 0 }));
      } else {
        // Use localStorage only if API fails
        const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
        dispatch(setList({ products: storedProducts, total: storedProducts.length }));
      }
    } catch (error) {
      console.error('Failed to load products:', error);
      // Use localStorage only on error
      const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      dispatch(setList({ products: storedProducts, total: storedProducts.length }));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    dispatch(setPage(1));
  };

  const handleFilterChange = (newFilters: Record<string, any>) => {
    dispatch(setFilters(newFilters));
  };

  const handleClearFilters = () => {
    dispatch(clearFilters());
    setSearchTerm('');
  };

  const handleDelete = async (productId: string) => {
    setProductToDelete(productId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;

    try {
      try {
        const response = await apiService.delete(`/product/delete-product/${productToDelete}`);
        
        if (response.status === 'SUCCESS') {
          // Remove from Redux
          dispatch(removeProduct(productToDelete));
          
          // Also remove from localStorage
          const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
          const filteredProducts = storedProducts.filter((p: Product) => p.id !== productToDelete);
          localStorage.setItem('products', JSON.stringify(filteredProducts));
          
          toast.success('Vehicle deleted successfully');
          loadProducts();
          return;
        }
      } catch (error: any) {
        // Backend not available - use localStorage instead
        console.log('Backend not available, using localStorage:', error.message);
        
        // Remove from Redux
        dispatch(removeProduct(productToDelete));
        
        // Remove from localStorage
        const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
        const filteredProducts = storedProducts.filter((p: Product) => p.id !== productToDelete);
        localStorage.setItem('products', JSON.stringify(filteredProducts));
        
        toast.success('Vehicle deleted successfully (Backend not connected)');
        loadProducts();
        return;
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete vehicle');
    } finally {
      setDeleteDialogOpen(false);
      setProductToDelete(null);
    }
  };

  const filterConfigs: FilterConfig[] = [
    { id: 'condition', label: 'Condition', type: 'multiselect', options: [
      { value: 'new', label: 'New' },
      { value: 'old', label: 'Old' },
    ]},
    { id: 'status', label: 'Status', type: 'multiselect', options: [
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
    ]},
    { id: 'priceRange', label: 'Price Range', type: 'range', min: 0, max: 500000, step: 1000 },
  ];

  const columns: Column<Product>[] = [
    { id: 'id', label: 'ID', minWidth: 100 },
    {
      id: 'make',
      label: 'Make',
      minWidth: 100,
    },
    {
      id: 'model',
      label: 'Model',
      minWidth: 150,
    },
    {
      id: 'modelYear',
      label: 'Year',
      minWidth: 80,
    },
    {
      id: 'price',
      label: 'Price',
      minWidth: 120,
      align: 'right',
      format: (value) => formatCurrency(value),
    },
    {
      id: 'status',
      label: 'Status',
      minWidth: 100,
      format: (value) => <StatusBadge status={value === 'active' ? 'Active' : 'Inactive'} type="application" />,
    },
    {
      id: 'actions',
      label: 'Actions',
      minWidth: 120,
      align: 'center',
      format: (value, row) => (
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/admin/vehicles/${row.id}/edit`);
            }}
            color="primary"
          >
            <Edit fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row.id);
            }}
            color="error"
          >
            <Delete fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  return (
    <Box className="products-list-page">
      <Box className="page-header">
        <Typography variant="h2">Vehicles</Typography>
        <Box className="header-actions">
          <ExportButton data={list} filename="vehicles" />
          <Button variant="primary" onClick={() => navigate('/admin/vehicles/add')}>
            Add Vehicle
          </Button>
        </Box>
      </Box>

      <Box className="search-section">
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          onSearch={handleSearch}
          placeholder="Search products by make, model, or ID..."
        />
      </Box>

      <Box className="filter-section">
        <FilterPanel
          filters={filterConfigs}
          values={filters}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
          title="Vehicle Filters"
        />
      </Box>

      <Box className="table-section">
        <Table
          columns={columns}
          rows={list}
          loading={loading}
          page={pagination.page - 1}
          rowsPerPage={pagination.limit}
          totalRows={pagination.total}
          onPageChange={(page) => dispatch(setPage(page + 1))}
          onRowsPerPageChange={(limit) => dispatch(setLimit(limit))}
          onRowClick={(row) => navigate(`/admin/vehicles/${row.id}`)}
        />
      </Box>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete Vehicle"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteDialogOpen(false);
          setProductToDelete(null);
        }}
      />
    </Box>
  );
};
