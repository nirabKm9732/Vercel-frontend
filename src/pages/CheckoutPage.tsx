import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  MapPinIcon,
  CreditCardIcon,
  TruckIcon,
  ArrowLeftIcon,
  DocumentArrowUpIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import Container from '../components/Container';
import medicineService, { Medicine, CartItem, DeliveryAddress } from '../services/medicineService';
import paymentService from '../services/paymentService';
import useToastStore from '../store/toastStore';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

const loadRazorpay = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

interface CartItemWithMedicine extends CartItem {
  medicine: Medicine;
}

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const toast = useToastStore();
  const [cart, setCart] = useState<CartItemWithMedicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('cod');
  const [uploadingPrescription, setUploadingPrescription] = useState<string | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress>({
    name: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    zipCode: ''
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadCart();
  }, [isAuthenticated, navigate]);

  const loadCart = async () => {
    try {
      setLoading(true);
      const savedCart = localStorage.getItem('medicine-cart');
      if (!savedCart) {
        navigate('/cart');
        return;
      }
      const cartItems: CartItem[] = JSON.parse(savedCart);
      
      // Fetch medicine details
      const itemsWithMedicines = await Promise.all(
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
          } catch (error) {
            console.error(`Error fetching medicine ${item.medicineId}:`, error);
            return null;
          }
        })
      );
      
      const validItems = itemsWithMedicines.filter((item): item is CartItemWithMedicine => item !== null);
      if (validItems.length === 0) {
        toast.show('No valid items found in cart. Please add items to cart first.', 'error');
        navigate('/cart');
        return;
      }
      setCart(validItems);
    } catch (error: any) {
      console.error('Error loading cart:', error);
      toast.show('Error loading cart. Please try refreshing the page.', 'error');
      // Don't navigate away immediately, let user see the error
    } finally {
      setLoading(false);
    }
  };

  const getSubtotal = () => {
    return cart.reduce((total, item) => {
      return total + (item.medicine.price.sellingPrice * item.quantity);
    }, 0);
  };

  const getDeliveryFee = () => {
    return getSubtotal() >= 500 ? 0 : 50;
  };

  const getTax = () => {
    return (getSubtotal() + getDeliveryFee()) * 0.05; // 5% tax
  };

  const getTotal = () => {
    return getSubtotal() + getDeliveryFee() + getTax();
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
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(medicine.name)}&background=2563eb&color=fff&size=60&bold=true`;
  };

  const handlePrescriptionUpload = async (medicineId: string, file: File) => {
    setUploadingPrescription(medicineId);
    try {
      const response = await medicineService.uploadPrescription(file);
      if (response.success && response.data?.prescriptionUrl) {
        const { prescriptionUrl, publicId } = response.data;
        // Update cart with prescription URL and publicId
        const savedCart = localStorage.getItem('medicine-cart');
        if (savedCart) {
          const cartItems: CartItem[] = JSON.parse(savedCart);
          const updatedCart = cartItems.map(item =>
            item.medicineId === medicineId
              ? {
                  ...item,
                  prescriptionImageUrl: prescriptionUrl,
                  prescriptionImagePublicId: publicId
                }
              : item
          );
          localStorage.setItem('medicine-cart', JSON.stringify(updatedCart));
          setCart(prev =>
            prev.map(item =>
              item.medicineId === medicineId
                ? {
                    ...item,
                    prescriptionImageUrl: prescriptionUrl,
                    prescriptionImagePublicId: publicId
                  }
                : item
            )
          );
        }
        toast.show('Prescription uploaded successfully', 'success');
      } else {
        toast.show('Failed to upload prescription', 'error');
      }
    } catch (error: any) {
      console.error('Error uploading prescription:', error);
      toast.show(
        error?.response?.data?.message || 'Failed to upload prescription',
        'error'
      );
    } finally {
      setUploadingPrescription(null);
    }
  };

  const handleFileChange = (medicineId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        toast.show('Invalid file type. Please upload an image (JPG, PNG) or PDF.', 'error');
        return;
      }
      // Validate file size (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.show('File size too large. Maximum size is 10MB.', 'error');
        return;
      }
      handlePrescriptionUpload(medicineId, file);
    }
  };

  const handleOnlinePayment = async (orderId: string) => {
    try {
      // Load Razorpay script
      const razorpayLoaded = await loadRazorpay();
      if (!razorpayLoaded) {
        toast.show('Unable to load payment gateway. Please try again.', 'error');
        setSubmitting(false);
        return;
      }

      // Create Razorpay payment order
      const paymentOrderRes = await paymentService.createMedicineOrder(orderId);
      if (!paymentOrderRes.success || !paymentOrderRes.data) {
        toast.show(paymentOrderRes.message || 'Failed to create payment order.', 'error');
        setSubmitting(false);
        return;
      }

      const { orderId: razorpayOrderId, amount, currency, key, orderDetails } = paymentOrderRes.data;

      // Configure Razorpay options
      const options = {
        key,
        amount,
        currency,
        name: 'AROGYAM',
        description: `Payment for Medicine Order #${orderDetails.id || orderId}`,
        order_id: razorpayOrderId,
        handler: async (response: any) => {
          try {
            // Verify payment
            const verifyRes = await paymentService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              type: 'medicine'
            });

            if (verifyRes.success) {
              toast.show('Payment successful! Your order has been confirmed.', 'success');
              // Clear cart
              localStorage.removeItem('medicine-cart');
              // Navigate to orders page
              setTimeout(() => {
                navigate('/orders', { state: { orderCreated: true } });
              }, 1000);
            } else {
              toast.show('Payment verification failed. Please contact support.', 'error');
              setSubmitting(false);
            }
          } catch (err: any) {
            console.error('Payment verification failed:', err);
            toast.show(
              err?.response?.data?.message || 'Payment verification failed. Please contact support.',
              'error'
            );
            setSubmitting(false);
          }
        },
        prefill: {
          name: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : '',
          contact: user?.phone || '',
          email: user?.email || ''
        },
        theme: { color: '#2563eb' },
        modal: {
          ondismiss: () => {
            toast.show('Payment cancelled. You can complete the payment later from your orders.', 'info');
            setSubmitting(false);
          }
        }
      };

      // Open Razorpay payment modal
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response: any) => {
        toast.show(
          response?.error?.description || 'Payment failed. Please try again.',
          'error'
        );
        setSubmitting(false);
      });
      rzp.open();
    } catch (error: any) {
      console.error('Online payment error:', error);
      toast.show(
        error?.response?.data?.message || error?.message || 'Failed to process payment.',
        'error'
      );
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if user profile address is complete
    if (!user?.address || !user.address.street || !user.address.city || !user.address.state || !user.address.zipCode) {
      toast.show('Please complete your profile address before placing an order. Go to your dashboard to update your address.', 'error');
      navigate('/dashboard');
      return;
    }
    
    // Validate address
    if (!deliveryAddress.name || !deliveryAddress.phone || !deliveryAddress.street || 
        !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.zipCode) {
      toast.show('Please fill in all delivery address fields', 'error');
      return;
    }

    // Check for prescription requirements
    const prescriptionRequired = cart.some(item => item.medicine.prescriptionRequired);
    if (prescriptionRequired) {
      const missingPrescription = cart.find(
        item => item.medicine.prescriptionRequired && !item.prescriptionImageUrl
      );
      if (missingPrescription) {
        toast.show(
          `Prescription required for ${missingPrescription.medicine.name}. Please upload a prescription.`,
          'error'
        );
      return;
      }
    }

    try {
      setSubmitting(true);
      
      // Validate cart is not empty
      if (cart.length === 0) {
        toast.show('Your cart is empty. Please add items to cart first.', 'error');
        navigate('/cart');
        return;
      }
      
      // Validate medicine IDs are valid MongoDB ObjectIds
      const invalidItems = cart.filter(item => !item.medicineId || item.medicineId.length !== 24);
      if (invalidItems.length > 0) {
        toast.show('Some items in your cart have invalid medicine IDs. Please refresh and try again.', 'error');
        console.error('Invalid medicine IDs:', invalidItems);
        return;
      }

      // Get prescription image URL and publicId from any prescription-required item
      const prescriptionItem = cart.find(
        item => item.medicine.prescriptionRequired && item.prescriptionImageUrl
      );

      const orderPayload = {
        items: cart.map(item => ({
          medicineId: item.medicineId,
          quantity: Number(item.quantity) // Ensure it's a number
        })),
        deliveryAddress: {
          name: deliveryAddress.name.trim(),
          phone: deliveryAddress.phone.trim(),
          street: deliveryAddress.street.trim(),
          city: deliveryAddress.city.trim(),
          state: deliveryAddress.state.trim(),
          zipCode: deliveryAddress.zipCode.trim(),
          ...(deliveryAddress.landmark && { landmark: deliveryAddress.landmark.trim() })
        },
        paymentMethod: paymentMethod || 'cod',
        ...(prescriptionItem?.prescriptionImageUrl && {
          prescriptionImageUrl: prescriptionItem.prescriptionImageUrl,
          prescriptionImagePublicId: prescriptionItem.prescriptionImagePublicId
        })
      };

      console.log('Creating order with payload:', JSON.stringify(orderPayload, null, 2));
      console.log('Cart items:', cart);
      console.log('API base URL:', process.env.REACT_APP_API_URL);

      let response;
      try {
        response = await medicineService.createOrder(orderPayload);
        console.log('Order creation response:', response);
      } catch (apiError: any) {
        console.error('API call failed:', apiError);
        // Re-throw to be caught by outer catch
        throw apiError;
      }
      
      if (response && response.success && response.data?.order) {
        const createdOrder = response.data.order;
        
        // If payment method is COD, complete the order
        if (paymentMethod === 'cod') {
        // Clear cart
        localStorage.removeItem('medicine-cart');
        // Navigate to orders page
        navigate('/orders', { state: { orderCreated: true } });
          return;
        }
        
        // If payment method is online, proceed with Razorpay payment
        if (paymentMethod === 'online') {
          await handleOnlinePayment(createdOrder._id);
        }
      } else {
        const errorMsg = response?.message || 'Order creation failed. Please try again.';
        console.error('Order creation failed:', response);
        toast.show(errorMsg, 'error');
      }
    } catch (error: any) {
      console.error('=== ORDER CREATION ERROR ===');
      console.error('Full error object:', error);
      console.error('Error response:', error?.response);
      console.error('Error response data:', error?.response?.data);
      console.error('Error response status:', error?.response?.status);
      console.error('Error message:', error?.message);
      console.error('Error stack:', error?.stack);
      
      let errorMessage = 'Failed to create order. Please try again.';
      
      // Try to get the most specific error message
      if (error?.response?.data) {
        const errorData = error.response.data;
        console.error('Error data structure:', JSON.stringify(errorData, null, 2));
        
        // Check for validation errors array
        if (errorData.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
          const validationErrors = errorData.errors.map((err: any) => {
            const field = err.param || err.field || '';
            const msg = err.msg || err.message || 'Invalid value';
            return field ? `${field}: ${msg}` : msg;
          }).join('\n');
          errorMessage = `Validation errors:\n${validationErrors}`;
        }
        // Check for error message
        else if (errorData.message) {
          errorMessage = errorData.message;
        }
        // Check for error field (Mongoose validation errors)
        else if (errorData.error) {
          errorMessage = typeof errorData.error === 'string' 
            ? errorData.error 
            : JSON.stringify(errorData.error);
        }
      }
      // Check for 403 Forbidden (authorization errors)
      else if (error?.response?.status === 403) {
        errorMessage = 'You do not have permission to perform this action. Please contact support if you believe this is an error.';
      }
      // Check for network errors
      else if (!error?.response) {
        if (error?.code === 'ERR_NETWORK' || error?.message?.includes('Network Error')) {
          errorMessage = 'Network error. Please check your internet connection and backend server.';
        } else if (error?.message) {
          errorMessage = error.message;
        } else {
          errorMessage = 'Network error. Please check your connection and try again.';
        }
      }
      // Check for error message
      else if (error?.message) {
        errorMessage = error.message;
      }
      
      // Show detailed error using toast
      console.error('Final error message to show:', errorMessage);
      toast.show(errorMessage, 'error');
      
      // Also log to console for debugging
      console.error('Final error message shown to user:', errorMessage);
    } finally {
      setSubmitting(false);
    }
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
        <button
          onClick={() => navigate('/cart')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-4 sm:mb-6 text-sm sm:text-base"
        >
          <ArrowLeftIcon className="h-4 w-4 sm:h-5 sm:w-5" />
          <span>Back to Cart</span>
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column - Forms */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Delivery Address */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
                <MapPinIcon className="h-5 w-5 sm:h-6 sm:w-6 mr-2 text-primary-600" />
                Delivery Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress.name}
                    onChange={(e) => setDeliveryAddress(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={deliveryAddress.phone}
                    onChange={(e) => setDeliveryAddress(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress.street}
                    onChange={(e) => setDeliveryAddress(prev => ({ ...prev, street: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress.city}
                    onChange={(e) => setDeliveryAddress(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress.state}
                    onChange={(e) => setDeliveryAddress(prev => ({ ...prev, state: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ZIP Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress.zipCode}
                    onChange={(e) => setDeliveryAddress(prev => ({ ...prev, zipCode: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                {deliveryAddress.landmark !== undefined && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      value={deliveryAddress.landmark || ''}
                      onChange={(e) => setDeliveryAddress(prev => ({ ...prev, landmark: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
                <CreditCardIcon className="h-5 w-5 sm:h-6 sm:w-6 mr-2 text-primary-600" />
                Payment Method
              </h2>
              <div className="space-y-3">
                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50"
                  style={{ borderColor: paymentMethod === 'cod' ? '#2563eb' : '#e5e7eb' }}>
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cod')}
                    className="mr-3"
                  />
                  <div>
                    <p className="font-medium">Cash on Delivery</p>
                    <p className="text-sm text-gray-600">Pay when you receive your order</p>
                  </div>
                </label>
                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50"
                  style={{ borderColor: paymentMethod === 'online' ? '#2563eb' : '#e5e7eb' }}>
                  <input
                    type="radio"
                    name="payment"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'online')}
                    className="mr-3"
                  />
                  <div>
                    <p className="font-medium">Online Payment</p>
                    <p className="text-sm text-gray-600">Pay securely with card or UPI</p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 lg:sticky lg:top-4">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-4">
                {cart.map((item) => (
                  <div key={item.medicineId} className="pb-3 border-b">
                    <div className="flex items-start space-x-3">
                    <img
                        src={getMedicineImage(item.medicine)}
                      alt={item.medicine.name}
                        className="w-16 h-16 object-cover rounded bg-gray-100"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          // Final fallback: Generate canvas image with medicine name
                          const canvas = document.createElement('canvas');
                          canvas.width = 60;
                          canvas.height = 60;
                          const ctx = canvas.getContext('2d');
                          if (ctx) {
                            ctx.fillStyle = '#2563eb';
                            ctx.fillRect(0, 0, 60, 60);
                            ctx.fillStyle = '#ffffff';
                            ctx.font = 'bold 10px Arial';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            const text = item.medicine.name.substring(0, 5);
                            ctx.fillText(text, 30, 30);
                          }
                          target.src = canvas.toDataURL();
                        }}
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.medicine.name}</p>
                      <p className="text-xs text-gray-600">Qty: {item.quantity}</p>
                      <p className="text-sm font-semibold text-primary-600 mt-1">
                        ₹{item.medicine.price.sellingPrice * item.quantity}
                      </p>
                    </div>
                    </div>
                    {item.medicine.prescriptionRequired && (
                      <div className="mt-2 ml-20">
                        {item.prescriptionImageUrl ? (
                          <div className="flex items-center space-x-2 text-green-600">
                            <CheckCircleIcon className="h-4 w-4" />
                            <span className="text-xs font-medium">Prescription uploaded</span>
                          </div>
                        ) : (
                          <div>
                            <label className="flex items-center space-x-2 text-primary-600 hover:text-primary-700 cursor-pointer">
                              <input
                                type="file"
                                accept="image/jpeg,image/jpg,image/png,application/pdf"
                                onChange={(e) => handleFileChange(item.medicineId, e)}
                                disabled={uploadingPrescription === item.medicineId}
                                className="hidden"
                                id={`prescription-checkout-${item.medicineId}`}
                              />
                              <DocumentArrowUpIcon className="h-4 w-4" />
                              <span className="text-xs font-medium">
                                {uploadingPrescription === item.medicineId
                                  ? 'Uploading...'
                                  : 'Upload Prescription'}
                              </span>
                            </label>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span>₹{getSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Delivery Fee</span>
                  <span>
                    {getDeliveryFee() === 0 ? (
                      <span className="text-green-600">Free</span>
                    ) : (
                      `₹${getDeliveryFee().toFixed(2)}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax (5%)</span>
                  <span>₹{getTax().toFixed(2)}</span>
                </div>
                {getSubtotal() < 500 && (
                  <p className="text-xs text-green-600 flex items-center">
                    <TruckIcon className="h-3 w-3 mr-1" />
                    Add ₹{(500 - getSubtotal()).toFixed(2)} more for free delivery
                  </p>
                )}
              </div>

              <div className="border-t pt-3 mb-3 sm:mb-4">
                <div className="flex justify-between">
                  <span className="text-base sm:text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-base sm:text-lg font-bold text-primary-600">₹{getTotal().toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary-600 text-white py-2.5 sm:py-3 rounded-lg hover:bg-primary-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base transition-colors"
              >
                {submitting ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </div>
        </form>
      </Container>
    </div>
  );
};

export default CheckoutPage;

