import {
  ArrowDownward as ArrowDownwardIcon,
  ArrowUpward as ArrowUpwardIcon,
  Clear as ClearIcon,
  Sort as SortIcon,
  Visibility as VisibilityIcon
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  DataGrid,
  GridToolbar,
} from '@mui/x-data-grid';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { productApi } from '../services/api';

const DEFAULT_IMAGE = 'https://via.placeholder.com/50x50?text=No+Image';

const ProductList = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const isMediumScreen = useMediaQuery(theme.breakpoints.down('md'));
  
  // State management
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [totalRows, setTotalRows] = useState(0);

  // DataGrid states
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 20,
  });
  const [sortModel, setSortModel] = useState([]);
  
  // Enhanced search states
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Mobile filter dialog state
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);

  // Price sort state
  const [priceSort, setPriceSort] = useState(''); // '', 'asc', 'desc'

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = {
        page: paginationModel.page + 1,
        pageSize: paginationModel.pageSize,
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
        params.searchFields = ['name', 'description', 'brand'];
      }

      if (category && category.trim()) {
        params.category = category.trim();
      }
      
      // Server-side sorting (optional)
      if (priceSort) {
        params.sortBy = 'mrp.mrp';
        params.sortOrder = priceSort;
      } else if (sortModel.length > 0) {
        const sort = sortModel[0];
        if (sort.field === 'mrp') {
          params.sortBy = 'mrp.mrp';
        } else {
          params.sortBy = sort.field;
        }
        params.sortOrder = sort.sort;
      }
      
      const response = await productApi.getProducts(params);
      
      const rawData = response.data || [];
      const processed = rawData.map((p, idx) => ({
        ...p,
        id: p.id || p.gtin || `row-${idx}`,
        image: p.image || (p.images && p.images.front) || '',
        priceValue: p.mrp && p.mrp.mrp ? Number(p.mrp.mrp) : 0,
        searchText: [
          p.name || '',
          p.description || '',
          p.brand || '',
          p.main_category || '',
        ].join(' ').toLowerCase(),
      }));

      let filteredData = processed;
      
      // Apply search filter
      if (debouncedSearch.trim()) {
        const searchTerm = debouncedSearch.toLowerCase().trim();
        filteredData = filteredData.filter(product => 
          (product.name && product.name.toLowerCase().includes(searchTerm)) ||
          (product.description && product.description.toLowerCase().includes(searchTerm)) ||
          (product.brand && product.brand.toLowerCase().includes(searchTerm)) ||
          (product.searchText && product.searchText.includes(searchTerm))
        );
      }

      // Apply category filter
      if (category && category.trim()) {
        filteredData = filteredData.filter(product => 
          product.main_category && product.main_category.trim() === category.trim()
        );
      }
      
      // ✅ Client-side sorting for price toggle
      if (priceSort === 'asc') {
        filteredData = [...filteredData].sort((a, b) => a.priceValue - b.priceValue);
      } else if (priceSort === 'desc') {
        filteredData = [...filteredData].sort((a, b) => b.priceValue - a.priceValue);
      }

      setProducts(filteredData);
      setTotalRows(response.total || filteredData.length);
    } catch (error) {
      console.error('Error fetching products:', error);
      setError(error.message || 'Failed to fetch products');
      setProducts([]);
      setTotalRows(0);
    } finally {
      setLoading(false);
      setSearchLoading(false);
    }
  }, [paginationModel, sortModel, debouncedSearch, category, priceSort]);

  useEffect(() => {
    if (debouncedSearch !== search) {
      setSearchLoading(true);
    }
    fetchProducts();
  }, [fetchProducts]);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const cats = await productApi.getCategories();
        setCategories(Array.isArray(cats) ? cats : []);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
        setCategories([]);
      }
    };
    fetchCategories();
  }, []);

  const handleViewDetails = useCallback((id) => {
    navigate(`/product/${id}`);
  }, [navigate]);

  const handleSortModelChange = useCallback((model) => {
    setSortModel(model);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
    setPriceSort('');
  }, []);

  const handlePriceSort = useCallback(() => {
    let newSort = '';
    if (priceSort === '') {
      newSort = 'asc';
    } else if (priceSort === 'asc') {
      newSort = 'desc';
    } else {
      newSort = '';
    }
    setPriceSort(newSort);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
    setSortModel([]);
  }, [priceSort]);

  const handleSearchChange = useCallback((event) => {
    setSearch(event.target.value);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, []);

  const handleCategoryChange = useCallback((event) => {
    const value = event.target.value;
    setCategory(value);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
    if (isSmallScreen) {
      setFilterDialogOpen(false);
    }
    if (value && search) {
      setSearch('');
      setDebouncedSearch('');
    }
  }, [search, isSmallScreen]);

  const handleClearSearch = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('');
    setPriceSort('');
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, []);

  const handleClearSearchOnly = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, []);

  const handleClearCategoryOnly = useCallback(() => {
    setCategory('');
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, []);

  const handleClearPriceSort = useCallback(() => {
    setPriceSort('');
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, []);

  const handleSearchSubmit = useCallback((event) => {
    event.preventDefault();
    setDebouncedSearch(search);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, [search]);

  const handleOpenFilterDialog = useCallback(() => {
    setFilterDialogOpen(true);
  }, []);

  const handleCloseFilterDialog = useCallback(() => {
    setFilterDialogOpen(false);
  }, []);

  const handleApplyFilters = useCallback(() => {
    setFilterDialogOpen(false);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  }, []);

  const columns = useMemo(() => [
    {
      field: 'image',
      headerName: 'Image',
      width: isSmallScreen ? 60 : 80,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Avatar
          src={params.row.image && params.row.image.trim() !== '' ? params.row.image : DEFAULT_IMAGE}
          alt={params.row.name || 'Product'}
          sx={{ width: isSmallScreen ? 40 : 50, height: isSmallScreen ? 40 : 50 }}
          variant="rounded"
        >
          {(params.row.name || 'P').charAt(0).toUpperCase()}
        </Avatar>
      ),
    },
    {
      field: 'name',
      headerName: 'Product Name',
      flex: 1,
      minWidth: isSmallScreen ? 150 : 200,
      sortable: true,
      valueGetter: (params) => params.row.name || '',
    },
    {
      field: 'main_category',
      headerName: 'Category',
      width: isSmallScreen ? 120 : 150,
      sortable: true,
      valueGetter: (params) => params.row.main_category || '',
    },
    {
      field: 'mrp',
      headerName: 'Price',
      width: isSmallScreen ? 90 : 120,
      type: 'number',
      sortable: true,
      valueGetter: (params) => {
        const price = params.row.mrp && params.row.mrp.mrp;
        return price ? Number(price) : 0;
      },
      renderCell: (params) => {
        const price = params.row.mrp && params.row.mrp.mrp;
        return (
          <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>
            {price ? `₹${Number(price).toFixed(2)}` : 'N/A'}
          </Typography>
        );
      },
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: isSmallScreen ? 70 : 100,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Tooltip title="View Details">
          <IconButton
            onClick={() => handleViewDetails(params.row.id)}
            color="primary"
            size="small"
          >
            <VisibilityIcon />
          </IconButton>
        </Tooltip>
      ),
    },
  ], [handleViewDetails, isSmallScreen]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (debouncedSearch.trim()) count++;
    if (category.trim()) count++;
    if (priceSort) count++;
    return count;
  }, [debouncedSearch, category, priceSort]);

  return (
    <Box sx={{ width: '100%', p: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Product Catalog
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filters and Search */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="flex-end">
          {/* Search */}
          <Grid item xs={12} md={6}>
            <form onSubmit={handleSearchSubmit}>
              <TextField
                fullWidth
                label="Search Products"
                variant="outlined"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search by name, brand, or description..."
              />
            </form>
          </Grid>

          {/* Category */}
          {!isSmallScreen && (
            <Grid item xs={12} md={3}>
              <FormControl variant="outlined" fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={category}
                  onChange={handleCategoryChange}
                  label="Category"
                >
                  <MenuItem value="">
                    <em>All Categories</em>
                  </MenuItem>
                  {categories.map(cat => (
                    <MenuItem key={cat} value={cat}>
                      {cat}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}

          {/* Price Sort */}
          {!isSmallScreen && (
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant={priceSort ? "contained" : "outlined"}
                onClick={handlePriceSort}
                startIcon={<SortIcon />}
                endIcon={
                  priceSort === 'asc' ? <ArrowUpwardIcon /> : 
                  priceSort === 'desc' ? <ArrowDownwardIcon /> : null
                }
              >
                {priceSort === 'asc' ? 'Low to High' : 
                 priceSort === 'desc' ? 'High to Low' : 
                 'Price'}
              </Button>
            </Grid>
          )}

          {/* Clear All */}
          <Grid item xs={12} md={1}>
            {activeFiltersCount > 0 && (
              <Button
                variant="outlined"
                onClick={handleClearSearch}
                startIcon={<ClearIcon />}
                color="secondary"
              >
                Clear ({activeFiltersCount})
              </Button>
            )}
          </Grid>
        </Grid>
      </Paper>

      {/* DataGrid */}
      <Paper sx={{ height: 600, width: '100%' }}>
        <DataGrid
          rows={products}
          columns={columns}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          rowCount={totalRows}
          paginationMode="server"
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={handleSortModelChange}
          loading={loading}
          disableRowSelectionOnClick
          initialState={{
            pagination: { paginationModel: { pageSize: isSmallScreen ? 10 : 20 } },
          }}
          pageSizeOptions={[5, 10, 20, 50]}
          slots={{ toolbar: isMediumScreen ? null : GridToolbar }}
        />
      </Paper>
    </Box>
  );
};

export default ProductList;
