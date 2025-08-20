"use client"

import {
  ArrowDownward as ArrowDownwardIcon,
  ArrowUpward as ArrowUpwardIcon,
  Clear as ClearIcon,
  Search as SearchIcon,
  Sort as SortIcon,
  Visibility as VisibilityIcon,
} from "@mui/icons-material"
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Fade,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Slide,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material"
import { DataGrid } from "@mui/x-data-grid"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { productApi } from "../services/api"

const DEFAULT_IMAGE = "https://via.placeholder.com/50x50?text=No+Image"

const ProductList = () => {
  const navigate = useNavigate()
  const theme = useTheme()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("md"))
  const isExtraSmall = useMediaQuery(theme.breakpoints.down("sm"))

  // State management
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [totalRows, setTotalRows] = useState(0)

  // DataGrid states
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: isExtraSmall ? 10 : 20,
  })
  const [sortModel, setSortModel] = useState([])

  // Enhanced search states
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [category, setCategory] = useState("")
  const [categories, setCategories] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)

  // Price sort state
  const [priceSort, setPriceSort] = useState("")

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = {
        page: paginationModel.page + 1,
        pageSize: paginationModel.pageSize,
      }

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim()
        params.searchFields = ["name", "description", "brand"]
      }

      if (category && category.trim()) {
        params.category = category.trim()
      }

      if (priceSort) {
        params.sortBy = "mrp.mrp"
        params.sortOrder = priceSort
      } else if (sortModel.length > 0) {
        const sort = sortModel[0]
        if (sort.field === "mrp") {
          params.sortBy = "mrp.mrp"
        } else {
          params.sortBy = sort.field
        }
        params.sortOrder = sort.sort
      }

      const response = await productApi.getProducts(params)

      const rawData = response.data || []
      const processed = rawData.map((p, idx) => ({
        ...p,
        id: p.id || p.gtin || `row-${idx}`,
        image: p.image || (p.images && p.images.front) || "",
        priceValue: p.mrp && p.mrp.mrp ? Number(p.mrp.mrp) : 0,
        searchText: [p.name || "", p.description || "", p.brand || "", p.main_category || ""].join(" ").toLowerCase(),
      }))

      let filteredData = processed

      if (debouncedSearch.trim()) {
        const searchTerm = debouncedSearch.toLowerCase().trim()
        filteredData = filteredData.filter(
          (product) =>
            (product.name && product.name.toLowerCase().includes(searchTerm)) ||
            (product.description && product.description.toLowerCase().includes(searchTerm)) ||
            (product.brand && product.brand.toLowerCase().includes(searchTerm)) ||
            (product.searchText && product.searchText.includes(searchTerm)),
        )
      }

      if (category && category.trim()) {
        filteredData = filteredData.filter(
          (product) => product.main_category && product.main_category.trim() === category.trim(),
        )
      }

      if (priceSort === "asc") {
        filteredData = [...filteredData].sort((a, b) => a.priceValue - b.priceValue)
      } else if (priceSort === "desc") {
        filteredData = [...filteredData].sort((a, b) => b.priceValue - a.priceValue)
      }

      setProducts(filteredData)
      setTotalRows(response.total || filteredData.length)
    } catch (error) {
      console.error("Error fetching products:", error)
      setError(error.message || "Failed to fetch products")
      setProducts([])
      setTotalRows(0)
    } finally {
      setLoading(false)
      setSearchLoading(false)
    }
  }, [paginationModel, sortModel, debouncedSearch, category, priceSort])

  useEffect(() => {
    if (debouncedSearch !== search) {
      setSearchLoading(true)
    }
    fetchProducts()
  }, [fetchProducts])

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const cats = await productApi.getCategories()
        setCategories(Array.isArray(cats) ? cats : [])
      } catch (error) {
        console.error("Failed to fetch categories:", error)
        setCategories([])
      }
    }
    fetchCategories()
  }, [])

  const handleViewDetails = useCallback(
    (id) => {
      navigate(`/product/${id}`)
    },
    [navigate],
  )

  const handleSortModelChange = useCallback((model) => {
    setSortModel(model)
    setPaginationModel((prev) => ({ ...prev, page: 0 }))
    setPriceSort("")
  }, [])

  const handlePriceSort = useCallback(() => {
    let newSort = ""
    if (priceSort === "") {
      newSort = "asc"
    } else if (priceSort === "asc") {
      newSort = "desc"
    } else {
      newSort = ""
    }
    setPriceSort(newSort)
    setPaginationModel((prev) => ({ ...prev, page: 0 }))
    setSortModel([])
  }, [priceSort])

  const handleSearchChange = useCallback((event) => {
    setSearch(event.target.value)
    setPaginationModel((prev) => ({ ...prev, page: 0 }))
  }, [])

  const handleCategoryChange = useCallback(
    (event) => {
      const value = event.target.value
      setCategory(value)
      setPaginationModel((prev) => ({ ...prev, page: 0 }))
      if (value && search) {
        setSearch("")
        setDebouncedSearch("")
      }
    },
    [search],
  )

  const handleClearSearch = useCallback(() => {
    setSearch("")
    setDebouncedSearch("")
    setCategory("")
    setPriceSort("")
    setPaginationModel((prev) => ({ ...prev, page: 0 }))
  }, [])

  const handleSearchSubmit = useCallback(
    (event) => {
      event.preventDefault()
      setDebouncedSearch(search)
      setPaginationModel((prev) => ({ ...prev, page: 0 }))
    },
    [search],
  )

  const columns = useMemo(
    () => [
      {
        field: "image",
        headerName: "Image",
        width: isExtraSmall ? 70 : 90,
        sortable: false,
        filterable: false,
        renderCell: (params) => (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              transition: "transform 0.2s ease-in-out",
              "&:hover": {
                transform: "scale(1.05)",
              },
            }}
          >
            <Avatar
              src={params.row.image && params.row.image.trim() !== "" ? params.row.image : DEFAULT_IMAGE}
              alt={params.row.name || "Product"}
              sx={{
                width: isExtraSmall ? 45 : 55,
                height: isExtraSmall ? 45 : 55,
                boxShadow: theme.shadows[2],
                transition: "box-shadow 0.2s ease-in-out",
                "&:hover": {
                  boxShadow: theme.shadows[4],
                },
              }}
              variant="rounded"
            >
              {(params.row.name || "P").charAt(0).toUpperCase()}
            </Avatar>
          </Box>
        ),
      },
      {
        field: "name",
        headerName: "Product Name",
        flex: 1,
        minWidth: isExtraSmall ? 180 : 220,
        sortable: true,
        valueGetter: (params) => params.row.name || "",
        renderCell: (params) => (
          <Typography
            variant="body2"
            sx={{
              fontWeight: 500,
              color: "text.primary",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              transition: "color 0.2s ease-in-out",
              "&:hover": {
                color: "primary.main",
              },
            }}
          >
            {params.row.name || "N/A"}
          </Typography>
        ),
      },
      {
        field: "main_category",
        headerName: "Category",
        width: isExtraSmall ? 130 : 160,
        sortable: true,
        valueGetter: (params) => params.row.main_category || "",
        renderCell: (params) => (
          <Chip
            label={params.row.main_category || "N/A"}
            size="small"
            variant="outlined"
            sx={{
              fontSize: "0.75rem",
              height: 24,
              transition: "all 0.2s ease-in-out",
              "&:hover": {
                backgroundColor: "primary.light",
                color: "primary.contrastText",
              },
            }}
          />
        ),
      },
      {
        field: "mrp",
        headerName: "Price",
        width: isExtraSmall ? 100 : 130,
        type: "number",
        sortable: true,
        valueGetter: (params) => {
          const price = params.row.mrp && params.row.mrp.mrp
          return price ? Number(price) : 0
        },
        renderCell: (params) => {
          const price = params.row.mrp && params.row.mrp.mrp
          return (
            <Typography
              variant="body2"
              sx={{
                fontWeight: 700,
                color: "success.main",
                fontSize: isExtraSmall ? "0.875rem" : "1rem",
                transition: "transform 0.2s ease-in-out",
                "&:hover": {
                  transform: "scale(1.05)",
                },
              }}
            >
              {price ? `₹${Number(price).toFixed(2)}` : "N/A"}
            </Typography>
          )
        },
      },
      {
        field: "actions",
        headerName: "Actions",
        width: isExtraSmall ? 80 : 110,
        sortable: false,
        filterable: false,
        renderCell: (params) => (
          <Tooltip title="View Details" arrow>
            <IconButton
              onClick={() => handleViewDetails(params.row.id)}
              color="primary"
              size="small"
              sx={{
                transition: "all 0.2s ease-in-out",
                "&:hover": {
                  backgroundColor: "primary.light",
                  transform: "scale(1.1)",
                },
              }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ),
      },
    ],
    [handleViewDetails, isExtraSmall, theme],
  )

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (debouncedSearch.trim()) count++
    if (category.trim()) count++
    if (priceSort) count++
    return count
  }, [debouncedSearch, category, priceSort])

  return (
    <Box
      sx={{
        width: "100%",
        p: { xs: 1, sm: 2, md: 3 },
        minHeight: "100vh",
        backgroundColor: "background.default",
      }}
    >
      <Fade in timeout={800}>
        <Box>
          <Typography
            variant={isExtraSmall ? "h5" : "h4"}
            component="h1"
            gutterBottom
            sx={{
              fontWeight: 700,
              color: "text.primary",
              mb: { xs: 2, md: 3 },
              textAlign: { xs: "center", md: "left" },
            }}
          >
            Product Catalog
          </Typography>

          {error && (
            <Slide direction="down" in={!!error} mountOnEnter unmountOnExit>
              <Alert
                severity="error"
                sx={{
                  mb: 2,
                  borderRadius: 2,
                  boxShadow: theme.shadows[2],
                }}
              >
                {error}
              </Alert>
            </Slide>
          )}

          {/* Filters and Search */}
          <Slide direction="up" in timeout={600}>
            <Paper
              elevation={2}
              sx={{
                p: { xs: 2, md: 3 },
                mb: { xs: 2, md: 3 },
                borderRadius: 3,
                background: "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(248,250,252,0.9) 100%)",
                backdropFilter: "blur(10px)",
                transition: "all 0.3s ease-in-out",
                "&:hover": {
                  boxShadow: theme.shadows[4],
                  transform: "translateY(-2px)",
                },
              }}
            >
              <Grid container spacing={{ xs: 2, md: 3 }} alignItems="flex-end">
                {/* Search */}
                <Grid item xs={12} md={5}>
                  <form onSubmit={handleSearchSubmit}>
                    <TextField
                      fullWidth
                      label="Search Products"
                      variant="outlined"
                      value={search}
                      onChange={handleSearchChange}
                      placeholder="Search by name, brand, or description..."
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                          transition: "all 0.2s ease-in-out",
                          "&:hover": {
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: "primary.main",
                            },
                          },
                          "&.Mui-focused": {
                            boxShadow: `0 0 0 2px ${theme.palette.primary.main}20`,
                          },
                        },
                      }}
                    />
                  </form>
                </Grid>

                {/* Category */}
                <Grid item xs={12} md={3}>
                  <FormControl variant="outlined" fullWidth>
                    <InputLabel>Category</InputLabel>
                    <Select
                      value={category}
                      onChange={handleCategoryChange}
                      label="Category"
                      sx={{
                        borderRadius: 2,
                        transition: "all 0.2s ease-in-out",
                        "&:hover": {
                          "& .MuiOutlinedInput-notchedOutline": {
                            borderColor: "primary.main",
                          },
                        },
                      }}
                    >
                      <MenuItem value="">
                        <em>All Categories</em>
                      </MenuItem>
                      {categories.map((cat) => (
                        <MenuItem key={cat} value={cat}>
                          {cat}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                {/* Price Sort */}
                <Grid item xs={12} md={2}>
                  <Button
                    fullWidth
                    variant={priceSort ? "contained" : "outlined"}
                    onClick={handlePriceSort}
                    startIcon={<SortIcon />}
                    endIcon={
                      priceSort === "asc" ? <ArrowUpwardIcon /> : priceSort === "desc" ? <ArrowDownwardIcon /> : null
                    }
                    sx={{
                      borderRadius: 2,
                      py: 1.5,
                      transition: "all 0.2s ease-in-out",
                      "&:hover": {
                        transform: "translateY(-1px)",
                        boxShadow: theme.shadows[4],
                      },
                    }}
                  >
                    {priceSort === "asc" ? "Low to High" : priceSort === "desc" ? "High to Low" : "Price"}
                  </Button>
                </Grid>

                {/* Clear All */}
                <Grid item xs={12} md={2}>
                  <Fade in={activeFiltersCount > 0}>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={handleClearSearch}
                      startIcon={<ClearIcon />}
                      color="secondary"
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        transition: "all 0.2s ease-in-out",
                        "&:hover": {
                          transform: "translateY(-1px)",
                          boxShadow: theme.shadows[2],
                        },
                      }}
                    >
                      Clear ({activeFiltersCount})
                    </Button>
                  </Fade>
                </Grid>
              </Grid>

              {/* Active Filters Display */}
              {activeFiltersCount > 0 && (
                <Fade in timeout={400}>
                  <Box sx={{ mt: 2 }}>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      {debouncedSearch.trim() && (
                        <Chip
                          label={`Search: "${debouncedSearch}"`}
                          onDelete={() => {
                            setSearch("")
                            setDebouncedSearch("")
                          }}
                          color="primary"
                          variant="outlined"
                          size="small"
                        />
                      )}
                      {category.trim() && (
                        <Chip
                          label={`Category: ${category}`}
                          onDelete={() => setCategory("")}
                          color="secondary"
                          variant="outlined"
                          size="small"
                        />
                      )}
                      {priceSort && (
                        <Chip
                          label={`Price: ${priceSort === "asc" ? "Low to High" : "High to Low"}`}
                          onDelete={() => setPriceSort("")}
                          color="success"
                          variant="outlined"
                          size="small"
                        />
                      )}
                    </Stack>
                  </Box>
                </Fade>
              )}
            </Paper>
          </Slide>

          {/* DataGrid */}
          <Slide direction="up" in timeout={800}>
            <Paper
              elevation={3}
              sx={{
                height: { xs: 500, md: 650 },
                width: "100%",
                borderRadius: 3,
                overflow: "hidden",
                transition: "all 0.3s ease-in-out",
                "&:hover": {
                  boxShadow: theme.shadows[6],
                },
              }}
            >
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
                  pagination: { paginationModel: { pageSize: isExtraSmall ? 10 : 20 } },
                }}
                pageSizeOptions={[5, 10, 20, 50]}
                disableColumnFilter
                sx={{
                  border: "none",
                  "& .MuiDataGrid-cell": {
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    transition: "background-color 0.2s ease-in-out",
                  },
                  "& .MuiDataGrid-row": {
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                      backgroundColor: theme.palette.action.hover,
                      transform: "scale(1.001)",
                    },
                  },
                  "& .MuiDataGrid-columnHeaders": {
                    backgroundColor: theme.palette.grey[50],
                    borderBottom: `2px solid ${theme.palette.primary.main}`,
                    "& .MuiDataGrid-columnHeader": {
                      fontWeight: 600,
                      fontSize: "0.875rem",
                    },
                  },
                  "& .MuiDataGrid-footerContainer": {
                    borderTop: `1px solid ${theme.palette.divider}`,
                    backgroundColor: theme.palette.grey[50],
                  },
                }}
              />
            </Paper>
          </Slide>
        </Box>
      </Fade>
    </Box>
  )
}

export default ProductList
