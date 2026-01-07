import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  ShoppingCartIcon,
  PlusIcon,
  MinusIcon,
  XMarkIcon,
  TruckIcon,
  CreditCardIcon,
  MapPinIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import Container from '../components/Container';
import medicineService, { Medicine, CartItem } from '../services/medicineService';

interface CartItemWithMedicine extends CartItem {
  medicine: Medicine;
}

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const [cart, setCart] = useState<CartItemWithMedicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadCart();
  }, [isAuthenticated, navigate]);

  const loadCart = () => {
    try {
      const savedCart = localStorage.getItem('medicine-cart');
      if (savedCart) {
        const cartItems: CartItem[] = JSON.parse(savedCart);
        // Fetch medicine details for each cart item
        Promise.all(
          cartItems.map(async (item) => {
            try {
              const response = await medicineService.getById(item.medicineId);
              if (response.success && response.data?.medicine) {
                return {
                  ...item,
                  medicine: response.data.medicine
                };
              }
              return null;
            } catch (error: any) {
              console.error(`Error fetching medicine ${item.medicineId}:`, error);
              // Don't crash the page, just skip this item
              return null;
            }
          })
        ).then((items) => {
          const validItems = items.filter((item): item is CartItemWithMedicine => item !== null);
          setCart(validItems);
          setLoading(false);
          // If all items failed to load, show a message but don't crash
          if (validItems.length === 0 && cartItems.length > 0) {
            console.warn('All cart items failed to load. Cart may be empty or items may be unavailable.');
          }
        }).catch((error) => {
          console.error('Error processing cart items:', error);
          setCart([]);
          setLoading(false);
        });
      } else {
        setCart([]);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error loading cart:', error);
      setCart([]);
      setLoading(false);
    }
  };

  const updateCartQuantity = async (medicineId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(medicineId);
      return;
    }

    setUpdating(medicineId);
    try {
      const savedCart = localStorage.getItem('medicine-cart');
      if (savedCart) {
        const cartItems: CartItem[] = JSON.parse(savedCart);
        const updatedCart = cartItems.map(item =>
          item.medicineId === medicineId
            ? { ...item, quantity: newQuantity }
            : item
        );
        localStorage.setItem('medicine-cart', JSON.stringify(updatedCart));
        setCart(prev =>
          prev.map(item =>
            item.medicineId === medicineId
              ? { ...item, quantity: newQuantity }
              : item
          )
        );
      }
    } catch (error) {
      console.error('Error updating cart:', error);
    } finally {
      setUpdating(null);
    }
  };

  const removeFromCart = (medicineId: string) => {
    try {
      const savedCart = localStorage.getItem('medicine-cart');
      if (savedCart) {
        const cartItems: CartItem[] = JSON.parse(savedCart);
        const updatedCart = cartItems.filter(item => item.medicineId !== medicineId);
        localStorage.setItem('medicine-cart', JSON.stringify(updatedCart));
        setCart(prev => prev.filter(item => item.medicineId !== medicineId));
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => {
      return total + (item.medicine.price.sellingPrice * item.quantity);
    }, 0);
  };

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const getDeliveryFee = () => {
    const total = getTotalAmount();
    return total >= 500 ? 0 : 50;
  };

  const getFinalTotal = () => {
    return getTotalAmount() + getDeliveryFee();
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
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(medicine.name)}&background=2563eb&color=fff&size=100&bold=true`;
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
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Shopping Cart</h1>
          <p className="text-sm sm:text-base text-gray-600">
            {cart.length === 0 
              ? 'Your cart is empty' 
              : `${getTotalItems()} ${getTotalItems() === 1 ? 'item' : 'items'} in your cart`}
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 sm:p-12 text-center">
            <ShoppingCartIcon className="h-16 w-16 sm:h-24 sm:w-24 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2">Your cart is empty</h2>
            <p className="text-sm sm:text-base text-gray-600 mb-6">Add some medicines to get started!</p>
            <Link
              to="/medicine-store"
              className="inline-block bg-primary-600 text-white px-5 sm:px-6 py-2 sm:py-3 rounded-lg hover:bg-primary-700 font-medium text-sm sm:text-base transition-colors"
            >
              Browse Medicines
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3 sm:space-y-4">
              {cart.map((item) => (
                <div
                  key={item.medicineId}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4"
                >
                  <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
                    <img
                      src={getMedicineImage(item.medicine)}
                      alt={item.medicine.name}
                      className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg bg-gray-100 flex-shrink-0"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        // Final fallback: Generate canvas image with medicine name
                        const canvas = document.createElement('canvas');
                        canvas.width = 100;
                        canvas.height = 100;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                          ctx.fillStyle = '#2563eb';
                          ctx.fillRect(0, 0, 100, 100);
                          ctx.fillStyle = '#ffffff';
                          ctx.font = 'bold 12px Arial';
                          ctx.textAlign = 'center';
                          ctx.textBaseline = 'middle';
                          const text = item.medicine.name.substring(0, 8);
                          ctx.fillText(text, 50, 50);
                        }
                        target.src = canvas.toDataURL();
                      }}
                    />
                    <div className="flex-1 w-full min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1 truncate">
                            {item.medicine.name}
                          </h3>
                          {item.medicine.genericName && (
                            <p className="text-xs sm:text-sm text-gray-600 mb-1 truncate">{item.medicine.genericName}</p>
                          )}
                          <p className="text-xs text-gray-500 mb-1 truncate">
                            {item.medicine.manufacturer}
                          </p>
                          {item.medicine.strength && (
                            <p className="text-xs text-gray-500">
                              {item.medicine.strength.value}{item.medicine.strength.unit}
                              {item.medicine.dosageForm && ` • ${item.medicine.dosageForm}`}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => removeFromCart(item.medicineId)}
                          className="text-red-500 hover:text-red-700 p-1 flex-shrink-0"
                          title="Remove from cart"
                          aria-label="Remove from cart"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mt-3 sm:mt-4">
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => updateCartQuantity(item.medicineId, item.quantity - 1)}
                            disabled={updating === item.medicineId || item.quantity <= 1}
                            className="p-1.5 sm:p-2 bg-gray-100 rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <MinusIcon className="h-4 w-4" />
                          </button>
                          <span className="font-medium w-8 text-center text-sm sm:text-base">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateCartQuantity(item.medicineId, item.quantity + 1)}
                            disabled={updating === item.medicineId || item.quantity >= (item.medicine.inventory?.stock || 0)}
                            className="p-1.5 sm:p-2 bg-gray-100 rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            aria-label="Increase quantity"
                          >
                            <PlusIcon className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-base sm:text-lg font-bold text-primary-600">
                            ₹{item.medicine.price.sellingPrice * item.quantity}
                          </p>
                          {item.medicine.price.mrp > item.medicine.price.sellingPrice && (
                            <p className="text-xs sm:text-sm text-gray-500 line-through">
                              ₹{item.medicine.price.mrp * item.quantity}
                            </p>
                          )}
                        </div>
                      </div>

                      {item.medicine.inventory?.stock && item.quantity > item.medicine.inventory.stock && (
                        <p className="text-sm text-red-600 mt-2">
                          Only {item.medicine.inventory.stock} available in stock
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 lg:sticky lg:top-4">
                <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Order Summary</h2>
                
                <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-gray-600">Subtotal ({getTotalItems()} items)</span>
                    <span className="font-medium">₹{getTotalAmount().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-gray-600">Delivery Fee</span>
                    <span className="font-medium">
                      {getDeliveryFee() === 0 ? (
                        <span className="text-green-600">Free</span>
                      ) : (
                        `₹${getDeliveryFee().toFixed(2)}`
                      )}
                    </span>
                  </div>
                  {getTotalAmount() < 500 && (
                    <p className="text-xs text-green-600 flex items-center">
                      <TruckIcon className="h-3 w-3 mr-1 flex-shrink-0" />
                      <span>Add ₹{(500 - getTotalAmount()).toFixed(2)} more for free delivery</span>
                    </p>
                  )}
                </div>

                <div className="border-t pt-3 mb-3 sm:mb-4">
                  <div className="flex justify-between">
                    <span className="text-base sm:text-lg font-semibold text-gray-900">Total</span>
                    <span className="text-base sm:text-lg font-bold text-primary-600">₹{getFinalTotal().toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={() => navigate('/checkout')}
                  className="w-full bg-primary-600 text-white py-2.5 sm:py-3 rounded-lg hover:bg-primary-700 font-medium mb-3 text-sm sm:text-base transition-colors"
                >
                  Proceed to Checkout
                </button>

                <Link
                  to="/medicine-store"
                  className="block text-center text-primary-600 hover:text-primary-700 font-medium text-xs sm:text-sm"
                >
                  Continue Shopping
                </Link>

                <div className="mt-4 sm:mt-6 space-y-2 text-xs text-gray-600">
                  <div className="flex items-start">
                    <TruckIcon className="h-4 w-4 mr-2 text-green-600 flex-shrink-0 mt-0.5" />
                    <span>Free delivery on orders above ₹500</span>
                  </div>
                  <div className="flex items-start">
                    <CreditCardIcon className="h-4 w-4 mr-2 text-blue-600 flex-shrink-0 mt-0.5" />
                    <span>Secure payment options</span>
                  </div>
                  <div className="flex items-start">
                    <MapPinIcon className="h-4 w-4 mr-2 text-red-600 flex-shrink-0 mt-0.5" />
                    <span>Fast and reliable delivery</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
};

export default CartPage;


