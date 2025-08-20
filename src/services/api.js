import axios from 'axios';

const API_BASE_URL = 'https://catalog-management-system-dev-ak3ogf6zea-uc.a.run.app/cms/products';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 100000,
});

// Add request interceptor for logging
apiClient.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.url, config.params);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const productApi = {
  // Fetch products with pagination, search, and filters
  getProducts: async (params = {}) => {
    try {
      const queryParams = {
        page: params.page || 1,
        pageSize: params.pageSize || 20,
      };

      // Search by product name
      if (params.search) {
        queryParams.name = params.search;
      }

      // Filter by category
      if (params.category) {
        queryParams.main_category = params.category;
      }

      // Sorting by price
      if (params.sortBy === 'price') {
        queryParams.sortBy = 'mrp';
        queryParams.sortOrder = params.sortOrder || 'asc';
      }

      const response = await apiClient.get('', { params: queryParams });
      
      // Process products to ensure they have proper IDs and structure
      const products = (response.data.products || []).map((product, index) => ({
        ...product,
        // Use gtin as fallback ID if id is null
        id: product.id || product.gtin || `product-${index}`,
        // Extract price from nested mrp object
        price: product.mrp?.mrp || 0,
        // Use main_category as category
        category: product.main_category || '',
        // Set default image for all products
        image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSVGHL9r9OucwArH8yO3rEDPryG4V3tSCBw-w&s',
        // Add stock as a default value since it's not in API
        stock: Math.floor(Math.random() * 50) + 1, // Random stock for demo
      }));
      
      return {
        data: products,
        total: parseInt(response.data.totalResults) || 0,
        page: parseInt(response.data.currentPage) || params.page || 1,
        pageSize: parseInt(response.data.currentPageResults) || params.pageSize || 20,
        totalPages: parseInt(response.data.totalPages) || 1,
      };
    } catch (error) {
      throw new Error(`Failed to fetch products: ${error.message}`);
    }
  },

  // Fetch single product by ID
  getProductById: async (id) => {
    try {
      const response = await apiClient.get(`/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch product ${id}: ${error.message}`);
    }
  },

  // Get unique categories for filter dropdown
  getCategories: async () => {
    try {
      // Fetch products and extract unique categories from main_category field
      const products = await productApi.getProducts({ pageSize: 100 });
      const categories = [...new Set(products.data.map(product => product.main_category).filter(Boolean))];
      return categories;
    } catch (error) {
      console.warn('Could not fetch categories:', error.message);
      return [];
    }
  },
};

export default productApi;
