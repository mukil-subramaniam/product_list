import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardMedia,
  CardContent,
  Typography,
  Button,
  Chip,
  Grid,
  Paper,
  Divider,
  Alert,
  CircularProgress,
  IconButton,
  Breadcrumbs,
  Link,
  useTheme,
  useMediaQuery,
  Container,
  Stack,
  Fab
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  ShoppingCart as ShoppingCartIcon,
  Favorite as FavoriteIcon,
  Share as ShareIcon,
  Star as StarIcon,
} from '@mui/icons-material';
import { productApi } from '../services/api';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const isMediumScreen = useMediaQuery(theme.breakpoints.down('md'));
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Since the API doesn't have individual product endpoints,
        // we'll search for the product by ID across all products
        const response = await productApi.getProducts({ pageSize: 100 });
        const foundProduct = response.data.find(p => p.id === id || p.gtin === id);
        
        if (foundProduct) {
          setProduct(foundProduct);
        } else {
          setError('Product not found');
        }
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProduct();
    }
  }, [id]);

  const handleGoBack = () => {
    navigate(-1); // Go back to previous page
  };

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: 400 
      }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 2 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={handleGoBack}
          sx={{ mb: 2 }}
        >
          Back to Products
        </Button>
        <Alert severity="error">
          {error}
        </Alert>
      </Container>
    );
  }

  if (!product) {
    return (
      <Container maxWidth="lg" sx={{ py: 2 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={handleGoBack}
          sx={{ mb: 2 }}
        >
          Back to Products
        </Button>
        <Alert severity="warning">
          Product not found
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: isSmallScreen ? 1 : 2 }}>
      {/* Floating Back Button for Mobile */}
      {isSmallScreen && (
        <Fab
          color="primary"
          aria-label="back"
          onClick={handleGoBack}
          sx={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            zIndex: 1000,
          }}
          size="small"
        >
          <ArrowBackIcon />
        </Fab>
      )}

      {/* Breadcrumbs */}
      <Breadcrumbs sx={{ mb: isSmallScreen ? 1 : 2 }}>
        <Link
          component="button"
          variant="body1"
          onClick={handleGoBack}
          sx={{ 
            textDecoration: 'none',
            fontSize: isSmallScreen ? '0.875rem' : 'inherit'
          }}
        >
          Products
        </Link>
        <Typography 
          color="text.primary" 
          sx={{ 
            fontSize: isSmallScreen ? '0.875rem' : 'inherit',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: isSmallScreen ? '120px' : 'none'
          }}
        >
          {product.name || 'Product Details'}
        </Typography>
      </Breadcrumbs>

      {/* Back Button for Desktop */}
      {!isSmallScreen && (
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={handleGoBack}
          sx={{ mb: 3 }}
          variant="outlined"
        >
          Back to Products
        </Button>
      )}

      <Grid container spacing={isSmallScreen ? 2 : 4}>
        {/* Product Image */}
        <Grid item xs={12} md={6}>
          <Card sx={{ 
            height: '100%', 
            display: 'flex', 
            flexDirection: 'column',
            borderRadius: isSmallScreen ? 1 : 2
          }}>
            <CardMedia
              component="img"
              sx={{
                height: isSmallScreen ? 250 : isMediumScreen ? 350 : 400,
                objectFit: 'contain',
                backgroundColor: '#f5f5f5',
                p: isSmallScreen ? 1 : 2
              }}
              image={product.image || product.images?.front || '/api/placeholder/400/400'}
              alt={product.name}
              onError={(e) => {
                e.target.src = '/api/placeholder/400/400';
              }}
            />
          </Card>
        </Grid>

        {/* Product Information */}
        <Grid item xs={12} md={6}>
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Product Name */}
            <Typography 
              variant={isSmallScreen ? "h5" : "h4"} 
              component="h1" 
              gutterBottom
              sx={{ 
                fontWeight: 600,
                fontSize: isSmallScreen ? '1.5rem' : '2.125rem'
              }}
            >
              {product.name || 'Product Name'}
            </Typography>

            {/* Category */}
            {product.category && (
              <Box sx={{ mb: 2 }}>
                <Chip 
                  label={product.category} 
                  color="primary" 
                  variant="outlined"
                  size={isSmallScreen ? "small" : "medium"}
                />
              </Box>
            )}

            {/* Price */}
            <Typography 
              variant={isSmallScreen ? "h4" : "h3"} 
              color="primary" 
              sx={{ 
                mb: 2, 
                fontWeight: 600,
                fontSize: isSmallScreen ? '1.5rem' : '2.5rem'
              }}
            >
              ₹{product.price ? Number(product.price).toFixed(2) : product.mrp?.mrp ? Number(product.mrp.mrp).toFixed(2) : 'N/A'}
            </Typography>

            {/* Rating */}
            {product.rating && (
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <StarIcon color="warning" fontSize={isSmallScreen ? "small" : "medium"} />
                <Typography 
                  variant="body1" 
                  sx={{ 
                    ml: 0.5, 
                    mr: 1,
                    fontSize: isSmallScreen ? '0.875rem' : 'inherit'
                  }}
                >
                  {product.rating}
                </Typography>
                {product.reviewCount && (
                  <Typography 
                    variant="body2" 
                    color="text.secondary"
                    sx={{ fontSize: isSmallScreen ? '0.75rem' : 'inherit' }}
                  >
                    ({product.reviewCount} reviews)
                  </Typography>
                )}
              </Box>
            )}

            {/* Action Buttons */}
            <Stack 
              direction={isSmallScreen ? "column" : "row"} 
              spacing={isSmallScreen ? 1 : 2} 
              sx={{ mb: 3 }}
            >
              <Button
                variant="contained"
                size={isSmallScreen ? "medium" : "large"}
                startIcon={<ShoppingCartIcon />}
                disabled={!product.stock || product.stock === 0}
                sx={{ 
                  flex: 1,
                  py: isSmallScreen ? 1 : 1.5
                }}
              >
                Add to Cart
              </Button>
              <Stack 
                direction="row" 
                spacing={1} 
                sx={{ 
                  justifyContent: isSmallScreen ? 'space-between' : 'flex-start',
                  width: isSmallScreen ? '100%' : 'auto'
                }}
              >
                <IconButton 
                  color="primary" 
                  size={isSmallScreen ? "medium" : "large"}
                  sx={{ 
                    border: isSmallScreen ? '1px solid' : 'none',
                    borderColor: 'divider'
                  }}
                >
                  <FavoriteIcon fontSize={isSmallScreen ? "small" : "medium"} />
                </IconButton>
                <IconButton 
                  color="primary" 
                  size={isSmallScreen ? "medium" : "large"}
                  sx={{ 
                    border: isSmallScreen ? '1px solid' : 'none',
                    borderColor: 'divider'
                  }}
                >
                  <ShareIcon fontSize={isSmallScreen ? "small" : "medium"} />
                </IconButton>
              </Stack>
            </Stack>

            {/* Description */}
            {product.description && (
              <Paper sx={{ 
                p: isSmallScreen ? 1.5 : 2, 
                mt: 'auto',
                borderRadius: isSmallScreen ? 1 : 2
              }}>
                <Typography 
                  variant="h6" 
                  gutterBottom
                  sx={{ fontSize: isSmallScreen ? '1rem' : '1.25rem' }}
                >
                  Description
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Typography 
                  variant="body1" 
                  color="text.secondary"
                  sx={{ 
                    fontSize: isSmallScreen ? '0.875rem' : 'inherit',
                    lineHeight: 1.6
                  }}
                >
                  {String(product.description || 'No description available')}
                </Typography>
              </Paper>
            )}
          </Box>
        </Grid>
      </Grid>

      {/* Additional Product Details */}
      <Box sx={{ mt: isSmallScreen ? 2 : 4 }}>
        <Paper sx={{ 
          p: isSmallScreen ? 2 : 3,
          borderRadius: isSmallScreen ? 1 : 2
        }}>
          <Typography 
            variant="h6" 
            gutterBottom
            sx={{ fontSize: isSmallScreen ? '1rem' : '1.25rem' }}
          >
            Product Specifications
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={isSmallScreen ? 1 : 2}>
            <Grid item xs={6} sm={6} md={3}>
              <Typography 
                variant="subtitle2" 
                color="text.secondary"
                sx={{ fontSize: isSmallScreen ? '0.75rem' : 'inherit' }}
              >
                Product ID
              </Typography>
              <Typography 
                variant="body1"
                sx={{ 
                  fontSize: isSmallScreen ? '0.875rem' : 'inherit',
                  wordBreak: 'break-word'
                }}
              >
                {product.id || 'N/A'}
              </Typography>
            </Grid>
            
            {product.brand && (
              <Grid item xs={6} sm={6} md={3}>
                <Typography 
                  variant="subtitle2" 
                  color="text.secondary"
                  sx={{ fontSize: isSmallScreen ? '0.75rem' : 'inherit' }}
                >
                  Brand
                </Typography>
                <Typography 
                  variant="body1"
                  sx={{ 
                    fontSize: isSmallScreen ? '0.875rem' : 'inherit',
                    wordBreak: 'break-word'
                  }}
                >
                  {String(product.brand)}
                </Typography>
              </Grid>
            )}
            
            {product.weights_and_measures?.net_weight && (
              <Grid item xs={6} sm={6} md={3}>
                <Typography 
                  variant="subtitle2" 
                  color="text.secondary"
                  sx={{ fontSize: isSmallScreen ? '0.75rem' : 'inherit' }}
                >
                  Weight
                </Typography>
                <Typography 
                  variant="body1"
                  sx={{ 
                    fontSize: isSmallScreen ? '0.875rem' : 'inherit',
                    wordBreak: 'break-word'
                  }}
                >
                  {String(product.weights_and_measures.net_weight)} {product.weights_and_measures.measurement_unit || ''}
                </Typography>
              </Grid>
            )}
            
            {product.gtin && (
              <Grid item xs={6} sm={6} md={3}>
                <Typography 
                  variant="subtitle2" 
                  color="text.secondary"
                  sx={{ fontSize: isSmallScreen ? '0.75rem' : 'inherit' }}
                >
                  GTIN
                </Typography>
                <Typography 
                  variant="body1"
                  sx={{ 
                    fontSize: isSmallScreen ? '0.875rem' : 'inherit',
                    wordBreak: 'break-word'
                  }}
                >
                  {String(product.gtin)}
                </Typography>
              </Grid>
            )}
          </Grid>
        </Paper>
      </Box>
    </Container>
  );
};

export default ProductDetails;