import axios from 'axios';

const API_BASE_URL = 'https://catalog-management-system-dev-ak3ogf6zea-uc.a.run.app/cms/products';


const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});


apiClient.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.url, config.params);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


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
  
  getProducts: async (params = {}) => {
    try {
      const queryParams = {
        page: params.page || 1,
        pageSize: params.pageSize || 20,
      };

     
      if (params.search) {
        queryParams.name = params.search;
      }

     
      if (params.category) {
        queryParams.main_category = params.category;
      }

    
      if (params.sortBy === 'price') {
        queryParams.sortBy = 'mrp';
        queryParams.sortOrder = params.sortOrder || 'asc';
      }

      const response = await apiClient.get('', { params: queryParams });
      
    
      const products = (response.data.products || []).map((product, index) => ({
        ...product,
       
        id: product.id || product.gtin || `product-${index}`,
        
        price: product.mrp?.mrp || 0,
     
        category: product.main_category || '',
       
        image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSVGHL9r9OucwArH8yO3rEDPryG4V3tSCBw-w&s',
       
        stock: Math.floor(Math.random() * 50) + 1, 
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

  
  getProductById: async (id) => {
    try {
      const response = await apiClient.get(`/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch product ${id}: ${error.message}`);
    }
  },

 
  getCategories: async () => {
    try {
      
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
