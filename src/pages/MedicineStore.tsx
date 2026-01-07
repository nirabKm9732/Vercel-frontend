import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  PlusIcon,
  MinusIcon,
  XMarkIcon,
  HeartIcon,
  StarIcon,
  TruckIcon,
  ShieldCheckIcon,
  ClockIcon,
  DocumentTextIcon,
  MapPinIcon,
  CreditCardIcon,
  ShoppingBagIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon, StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import Container from '../components/Container';
import medicineService, { Medicine, CartItem } from '../services/medicineService';

// Using Medicine and CartItem from medicineService

const MedicineStore: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuthStore();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [filteredMedicines, setFilteredMedicines] = useState<Medicine[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  const categories = [
    'all', 'antibiotic', 'painkiller', 'vitamin', 'supplement', 'prescription', 'otc'
  ];

  // Initialize search query from URL params
  useEffect(() => {
    const urlSearch = searchParams.get('search');
    if (urlSearch) {
      setSearchQuery(urlSearch);
    }
    const prescriptionId = searchParams.get('prescriptionId');
    // Can handle prescriptionId here if needed in the future
    if (prescriptionId) {
      console.log('Prescription ID:', prescriptionId);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchMedicines();
    loadCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    filterMedicines();
  }, [searchQuery, selectedCategory, medicines]);

  const loadCart = () => {
    try {
      const savedCart = localStorage.getItem('medicine-cart');
      if (savedCart) {
        setCartItems(JSON.parse(savedCart));
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const saveCart = (items: CartItem[]) => {
    try {
      localStorage.setItem('medicine-cart', JSON.stringify(items));
      setCartItems(items);
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const response = await medicineService.getAll({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
        limit: 100
      });
      if (response.success && response.data?.medicines) {
        // Debug: Log first medicine to check images
        if (response.data.medicines.length > 0) {
          console.log('Sample medicine data:', {
            name: response.data.medicines[0].name,
            images: response.data.medicines[0].images,
            imagesLength: response.data.medicines[0].images?.length
          });
        }
        setMedicines(response.data.medicines);
      } else {
        // If response is not successful, set empty array to prevent crashes
        setMedicines([]);
      }
    } catch (error: any) {
      console.error('Error fetching medicines:', error);
      // Set empty array instead of crashing
      setMedicines([]);
      // Don't show error toast here as it might be annoying on page load
    } finally {
      setLoading(false);
    }
  };

  const filterMedicines = () => {
    let filtered = medicines;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(med => med.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(med =>
        med.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (med.genericName && med.genericName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (med.tags && med.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
      );
    }

    setFilteredMedicines(filtered);
  };

  const addToCart = (medicine: Medicine, quantity: number = 1) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const existingItem = cartItems.find(item => item.medicineId === medicine._id);
    let updatedCart: CartItem[];
    if (existingItem) {
      updatedCart = cartItems.map(item =>
        item.medicineId === medicine._id
          ? { ...item, quantity: item.quantity + quantity }
          : item
      );
    } else {
      updatedCart = [...cartItems, { medicineId: medicine._id, quantity }];
    }
    saveCart(updatedCart);
  };

  const updateCartQuantity = (medicineId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(medicineId);
      return;
    }
    const updatedCart = cartItems.map(item =>
      item.medicineId === medicineId
        ? { ...item, quantity: newQuantity }
        : item
    );
    saveCart(updatedCart);
  };

  const removeFromCart = (medicineId: string) => {
    const updatedCart = cartItems.filter(item => item.medicineId !== medicineId);
    saveCart(updatedCart);
  };

  const getCartQuantity = (medicineId: string) => {
    const item = cartItems.find(item => item.medicineId === medicineId);
    return item?.quantity || 0;
  };

  const getTotalItems = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  const toggleFavorite = (medicineId: string) => {
    setFavorites(prev =>
      prev.includes(medicineId)
        ? prev.filter(id => id !== medicineId)
        : [...prev, medicineId]
    );
  };



  const getMedicineImage = (medicine: Medicine): string => {
    // Check if images array exists and has at least one valid URL
    if (medicine.images && medicine.images.length > 0 && medicine.images[0]) {
      const imageUrl = medicine.images[0];
      // Check if it's a valid URL
      if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
        return imageUrl;
      }
    }
    // Fallback to avatar service with medicine name
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(medicine.name)}&background=2563eb&color=fff&size=300&bold=true`;
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      index < Math.floor(rating) ? (
        <StarSolidIcon key={index} className="h-4 w-4 text-yellow-400" />
      ) : (
        <StarIcon key={index} className="h-4 w-4 text-gray-300" />
      )
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8">
      <Container>
        {/* Header with Search and Cart */}
        <div className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4 sm:mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Medicine Store</h1>
            {isAuthenticated && (
              <div className="flex items-center space-x-2 sm:space-x-4">
                <Link
                  to="/cart"
                  className="relative flex items-center space-x-1 sm:space-x-2 bg-white px-3 sm:px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                >
                  <ShoppingCartIcon className="h-5 w-5 sm:h-6 sm:w-6 text-gray-700" />
                  <span className="font-medium text-sm sm:text-base hidden sm:inline">Cart</span>
                  {getTotalItems() > 0 && (
                    <span className="absolute -top-2 -right-2 bg-primary-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {getTotalItems()}
                    </span>
                  )}
                </Link>
                <Link
                  to="/orders"
                  className="flex items-center space-x-1 sm:space-x-2 bg-white px-3 sm:px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                >
                  <ShoppingBagIcon className="h-5 w-5 sm:h-6 sm:w-6 text-gray-700" />
                  <span className="font-medium text-sm sm:text-base hidden sm:inline">Orders</span>
                </Link>
              </div>
            )}
          </div>
          
          {/* Search Bar */}
          <div className="mb-4 sm:mb-6">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicines..."
                className="w-full pl-10 pr-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="mb-4 sm:mb-6 overflow-x-auto">
            <div className="flex space-x-2 sm:space-x-3 pb-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === category
                      ? 'bg-primary-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Medicine Grid */}
        {filteredMedicines.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 sm:p-12 text-center">
            <p className="text-gray-600 text-base sm:text-lg">No medicines found. Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filteredMedicines.map((medicine) => (
                <motion.div
                  key={medicine._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="relative">
                    <img
                      src={getMedicineImage(medicine)}
                      alt={medicine.name}
                      className="w-full h-40 sm:h-48 object-cover bg-gray-100"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        // Final fallback: Generate canvas image with medicine name
                        const canvas = document.createElement('canvas');
                        canvas.width = 300;
                        canvas.height = 300;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                          ctx.fillStyle = '#2563eb';
                          ctx.fillRect(0, 0, 300, 300);
                          ctx.fillStyle = '#ffffff';
                          ctx.font = 'bold 24px Arial';
                          ctx.textAlign = 'center';
                          ctx.textBaseline = 'middle';
                          const text = medicine.name.substring(0, 15);
                          ctx.fillText(text, 150, 150);
                        }
                        target.src = canvas.toDataURL();
                      }}
                    />
                    <button
                      onClick={() => toggleFavorite(medicine._id)}
                      className="absolute top-3 right-3 p-1.5 bg-white rounded-full shadow-md"
                    >
                      {favorites.includes(medicine._id) ? (
                        <HeartSolidIcon className="h-5 w-5 text-red-500" />
                      ) : (
                        <HeartIcon className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                    {medicine.prescriptionRequired && (
                      <div className="absolute top-3 left-3 bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium">
                        <DocumentTextIcon className="h-3 w-3 inline mr-1" />
                        Rx
                      </div>
                    )}
                    {medicine.price.discount > 0 && (
                      <div className="absolute bottom-3 left-3 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                        {medicine.price.discount}% OFF
                      </div>
                    )}
                  </div>

                  <div className="p-3 sm:p-4">
                    <div className="flex items-start justify-between mb-2 gap-2">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 line-clamp-1 flex-1">
                        {medicine.name}
                      </h3>
                      <div className="flex items-center space-x-1 flex-shrink-0">
                        {renderStars(medicine.avgRating)}
                        <span className="text-xs text-gray-500 hidden sm:inline">({medicine.totalReviews})</span>
                      </div>
                    </div>

                    {medicine.genericName && (
                      <p className="text-sm text-gray-600 mb-1">{medicine.genericName}</p>
                    )}
                    <p className="text-xs text-gray-500 mb-2">{medicine.manufacturer}</p>
                    <p className="text-sm text-gray-700 mb-3 line-clamp-2">{medicine.description}</p>

                    {medicine.strength && (
                      <div className="flex items-center space-x-2 mb-3">
                        <span className="text-sm font-medium text-gray-900">
                          {medicine.strength.value}{medicine.strength.unit}
                        </span>
                        {medicine.dosageForm && (
                          <>
                            <span className="text-sm text-gray-500">•</span>
                            <span className="text-sm text-gray-500 capitalize">
                              {medicine.dosageForm}
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div className="flex items-center space-x-2">
                        <span className="text-base sm:text-lg font-bold text-primary-600">
                          ₹{medicine.price.sellingPrice}
                        </span>
                        {medicine.price.discount > 0 && (
                          <span className="text-xs sm:text-sm text-gray-500 line-through">
                            ₹{medicine.price.mrp}
                          </span>
                        )}
                      </div>
                      {medicine.inventory.stock <= medicine.inventory.lowStockThreshold && (
                        <span className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded-full whitespace-nowrap">
                          Low Stock
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {getCartQuantity(medicine._id) > 0 ? (
                        <div className="flex items-center space-x-2 flex-1 justify-center">
                          <button
                            onClick={() => updateCartQuantity(medicine._id, getCartQuantity(medicine._id) - 1)}
                            className="p-1.5 sm:p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <MinusIcon className="h-4 w-4" />
                          </button>
                          <span className="font-medium text-sm sm:text-base min-w-[2rem] text-center">
                            {getCartQuantity(medicine._id)}
                          </span>
                          <button
                            onClick={() => updateCartQuantity(medicine._id, getCartQuantity(medicine._id) + 1)}
                            disabled={getCartQuantity(medicine._id) >= (medicine.inventory?.stock || 0)}
                            className="p-1.5 sm:p-2 bg-gray-100 rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            aria-label="Increase quantity"
                          >
                            <PlusIcon className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(medicine)}
                          disabled={(medicine.inventory?.stock || 0) === 0}
                          className="flex-1 bg-primary-600 text-white py-2 px-3 sm:px-4 rounded-lg hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-xs sm:text-sm font-medium transition-colors"
                        >
                          {(medicine.inventory?.stock || 0) === 0 ? 'Out of Stock' : 'Add to Cart'}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
        )}
      </Container>
    </div>
  );
};

export default MedicineStore;
