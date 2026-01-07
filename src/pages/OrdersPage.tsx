import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  ShoppingBagIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import Container from '../components/Container';
import medicineService, { MedicineOrder } from '../services/medicineService';

const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const [orders, setOrders] = useState<MedicineOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<MedicineOrder | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [isAuthenticated, navigate, selectedStatus]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params: any = { limit: 50 };
      if (selectedStatus !== 'all') {
        params.status = selectedStatus;
      }
      const response = await medicineService.getMyOrders(params);
      if (response.success && response.data?.orders) {
        setOrders(response.data.orders);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }
    try {
      const response = await medicineService.cancelOrder(orderId);
      if (response.success) {
        fetchOrders();
        alert('Order cancelled successfully');
      }
    } catch (error: any) {
      alert(error?.response?.data?.message || 'Failed to cancel order');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-purple-100 text-purple-800';
      case 'shipped':
        return 'bg-indigo-100 text-indigo-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <CheckCircleIcon className="h-5 w-5" />;
      case 'cancelled':
        return <XCircleIcon className="h-5 w-5" />;
      case 'shipped':
        return <TruckIcon className="h-5 w-5" />;
      default:
        return <ClockIcon className="h-5 w-5" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">My Orders</h1>
          <p className="text-sm sm:text-base text-gray-600">View and manage your medicine orders</p>
        </div>

        {/* Status Filter */}
        <div className="mb-4 sm:mb-6 flex flex-wrap gap-2 overflow-x-auto pb-2">
          {['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-medium transition-colors text-xs sm:text-sm whitespace-nowrap flex-shrink-0 ${
                selectedStatus === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 sm:p-12 text-center">
            <ShoppingBagIcon className="h-16 w-16 sm:h-24 sm:w-24 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2">No orders found</h2>
            <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
              {selectedStatus === 'all'
                ? "You haven't placed any orders yet"
                : `No ${selectedStatus} orders found`}
            </p>
            <Link
              to="/medicine-store"
              className="inline-block bg-primary-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg hover:bg-primary-700 font-medium text-sm sm:text-base"
            >
              Browse Medicines
            </Link>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {orders.map((order) => (
              <div
                key={order._id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-0 mb-3 sm:mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                        Order #{order.orderNumber}
                      </h3>
                      <span
                        className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1 w-fit ${getStatusColor(
                          order.status
                        )}`}
                      >
                        {getStatusIcon(order.status)}
                        <span className="ml-1">{order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right flex-shrink-0">
                    <p className="text-base sm:text-lg font-bold text-primary-600">
                      ₹{order.pricing.total.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-3 sm:pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Delivery Address</p>
                      <p className="text-xs sm:text-sm text-gray-900">
                        {order.deliveryAddress.name}
                        <br />
                        {order.deliveryAddress.street}
                        <br />
                        {order.deliveryAddress.city}, {order.deliveryAddress.state} - {order.deliveryAddress.zipCode}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Payment</p>
                      <p className="text-xs sm:text-sm text-gray-900 capitalize">
                        {order.payment.method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        Status: <span className="capitalize">{order.payment.status}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                    <button
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowOrderDetails(true);
                      }}
                      className="flex items-center justify-center sm:justify-start space-x-2 text-primary-600 hover:text-primary-700 font-medium text-sm sm:text-base py-2"
                    >
                      <EyeIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      <span>View Details</span>
                    </button>
                    {['pending', 'confirmed', 'processing'].includes(order.status) && (
                      <button
                        onClick={() => handleCancelOrder(order._id)}
                        className="w-full sm:w-auto px-3 sm:px-4 py-2 text-red-600 hover:text-red-700 border border-red-300 rounded-lg hover:bg-red-50 font-medium text-sm sm:text-base"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Order Details Modal */}
        {showOrderDetails && selectedOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen p-4">
              <div
                className="absolute inset-0 bg-black bg-opacity-50"
                onClick={() => setShowOrderDetails(false)}
              />
              <div className="relative bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
                  <h2 className="text-lg sm:text-xl font-semibold">Order Details</h2>
                  <button
                    onClick={() => setShowOrderDetails(false)}
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <XMarkIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                </div>

                <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                  {/* Order Info */}
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold mb-2">Order Information</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                      <div>
                        <p className="text-gray-600 mb-1">Order Number</p>
                        <p className="font-medium">#{selectedOrder.orderNumber}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 mb-1">Order Date</p>
                        <p className="font-medium">{formatDate(selectedOrder.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 mb-1">Status</p>
                        <span
                          className={`inline-block px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            selectedOrder.status
                          )}`}
                        >
                          {selectedOrder.status.charAt(0).toUpperCase() + selectedOrder.status.slice(1)}
                        </span>
                      </div>
                      <div>
                        <p className="text-gray-600 mb-1">Payment Method</p>
                        <p className="font-medium capitalize">
                          {selectedOrder.payment.method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Items */}
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold mb-2 sm:mb-3">Order Items</h3>
                    <div className="space-y-2 sm:space-y-3">
                      {selectedOrder.items.map((item, index) => (
                        <div
                          key={index}
                          className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 border rounded-lg"
                        >
                          <img
                            src={item.medicine.images?.[0] || 'https://via.placeholder.com/80x80'}
                            alt={item.medicine.name}
                            className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded flex-shrink-0 self-center sm:self-auto"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm sm:text-base font-medium truncate">{item.medicine.name}</h4>
                            {item.medicine.genericName && (
                              <p className="text-xs sm:text-sm text-gray-600 truncate">{item.medicine.genericName}</p>
                            )}
                            <p className="text-xs text-gray-500">
                              Quantity: {item.quantity} × ₹{item.priceAtTime}
                            </p>
                          </div>
                          <p className="text-sm sm:text-base font-semibold flex-shrink-0">₹{item.subtotal.toFixed(2)}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pricing */}
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold mb-2 sm:mb-3">Pricing Breakdown</h3>
                    <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Subtotal</span>
                        <span>₹{selectedOrder.pricing.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Delivery Fee</span>
                        <span>₹{selectedOrder.pricing.deliveryFee.toFixed(2)}</span>
                      </div>
                      {selectedOrder.pricing.discount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Discount</span>
                          <span>-₹{selectedOrder.pricing.discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tax</span>
                        <span>₹{selectedOrder.pricing.tax.toFixed(2)}</span>
                      </div>
                      <div className="border-t pt-2 flex justify-between font-semibold text-sm sm:text-base">
                        <span>Total</span>
                        <span className="text-primary-600">₹{selectedOrder.pricing.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Delivery Address */}
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold mb-2 sm:mb-3">Delivery Address</h3>
                    <div className="p-3 sm:p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm sm:text-base font-medium">{selectedOrder.deliveryAddress.name}</p>
                      <p className="text-xs sm:text-sm text-gray-600">{selectedOrder.deliveryAddress.street}</p>
                      <p className="text-xs sm:text-sm text-gray-600">
                        {selectedOrder.deliveryAddress.city}, {selectedOrder.deliveryAddress.state} -{' '}
                        {selectedOrder.deliveryAddress.zipCode}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">
                        Phone: {selectedOrder.deliveryAddress.phone}
                      </p>
                    </div>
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

export default OrdersPage;


