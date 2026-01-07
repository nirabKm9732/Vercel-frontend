import React, { useState, useEffect } from 'react';
import testService from '../services/testService';
import paymentService from '../services/paymentService';
import useToastStore from '../store/toastStore';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import {
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon,
  HomeIcon,
  BuildingOffice2Icon,
  CalendarIcon,
  ClockIcon,
  DocumentArrowDownIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  XCircleIcon,
  TruckIcon,
  ShieldCheckIcon,
  StarIcon,
  MapPinIcon,
  PhoneIcon
} from '@heroicons/react/24/outline';

interface TestPackage {
  _id: string;
  name: string;
  description: string;
  category: string;
  tests: Array<{
    testName: string;
    testCode?: string;
    normalRange?: string;
    unit?: string;
    description?: string;
  }>;
  price: number;
  discountPrice?: number;
  preparationInstructions: string[];
  fastingRequired: boolean;
  fastingHours: number;
  sampleType: string;
  homeCollectionAvailable: boolean;
  homeCollectionFee: number;
  reportDeliveryTime: string;
  avgRating: number;
  totalBookings: number;
  isActive: boolean;
}

interface TestBooking {
  _id: string;
  testPackage: TestPackage;
  appointmentDate: string;
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  type: 'home_visit' | 'lab_visit';
  status: 'pending' | 'confirmed' | 'sample_collected' | 'processing' | 'completed' | 'cancelled';
  payment: {
    amount: number;
    advanceAmount: number;
    status: 'pending' | 'paid' | 'failed';
    paymentId?: string;
    refund?: {
      status: 'none' | 'pending' | 'processing' | 'completed' | 'failed';
      amount?: number;
      refundId?: string;
      initiatedAt?: string;
      completedAt?: string;
      reason?: string;
      notes?: string;
    };
  };
  homeAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    landmark?: string;
  };
  selectedLab?: {
    labName: string;
    contact: string;
    address: string;
  };
  testReport?: {
    reportUrl: string;
    uploadedAt: string;
  };
}

const LabTests: React.FC = () => {
  const { user } = useAuthStore();
  const [testPackages, setTestPackages] = useState<TestPackage[]>([]);
  const [filteredPackages, setFilteredPackages] = useState<TestPackage[]>([]);
  const [myBookings, setMyBookings] = useState<TestBooking[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeTab, setActiveTab] = useState('browse');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<TestPackage | null>(null);
  const [bookingType, setBookingType] = useState<'home_visit' | 'lab_visit'>('home_visit');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const toast = useToastStore();

  const categories = [
    'all', 'blood_test', 'urine_test', 'imaging', 'pathology', 'cardiology', 'comprehensive_health_checkup'
  ];

  const [bookingForm, setBookingForm] = useState({
    appointmentDate: '',
    timeSlot: '09:00 AM - 10:00 AM',
    homeAddress: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      landmark: ''
    },
    selectedLab: {
      labName: '',
      contact: '',
      address: ''
    },
    notes: ''
  });

  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    fetchTestPackages();
    fetchMyBookings();
  }, []);

  useEffect(() => {
    filterPackages();
  }, [searchQuery, selectedCategory, testPackages]);

  const fetchTestPackages = async () => {
    try {
      // Try backend; fallback to mock
      const apiRes = await testService.listPackages({ limit: 20 });
      const apiPackages: TestPackage[] = apiRes.data?.testPackages || [];
      if (apiPackages.length) {
        setTestPackages(apiPackages);
        setLoading(false);
        return;
      }
      setTimeout(() => {
        const mockPackages: TestPackage[] = [
          {
            _id: '1',
            name: 'Complete Blood Count (CBC)',
            description: 'Comprehensive blood analysis including RBC, WBC, platelets, and hemoglobin levels',
            category: 'blood_test',
            tests: [
              { testName: 'Hemoglobin', normalRange: '12-15 g/dL', unit: 'g/dL' },
              { testName: 'RBC Count', normalRange: '4.5-5.5 million/μL', unit: 'million/μL' },
              { testName: 'WBC Count', normalRange: '4000-11000/μL', unit: '/μL' },
              { testName: 'Platelet Count', normalRange: '150000-450000/μL', unit: '/μL' }
            ],
            price: 300,
            discountPrice: 250,
            preparationInstructions: ['No special preparation required', 'Can be done any time of the day'],
            fastingRequired: false,
            fastingHours: 0,
            sampleType: 'blood',
            homeCollectionAvailable: true,
            homeCollectionFee: 50,
            reportDeliveryTime: '6-8 hours',
            avgRating: 4.5,
            totalBookings: 1250,
            isActive: true
          },
          {
            _id: '2',
            name: 'Lipid Profile',
            description: 'Cholesterol and triglycerides test to assess cardiovascular risk',
            category: 'cardiology',
            tests: [
              { testName: 'Total Cholesterol', normalRange: '<200 mg/dL', unit: 'mg/dL' },
              { testName: 'HDL Cholesterol', normalRange: '>40 mg/dL', unit: 'mg/dL' },
              { testName: 'LDL Cholesterol', normalRange: '<100 mg/dL', unit: 'mg/dL' },
              { testName: 'Triglycerides', normalRange: '<150 mg/dL', unit: 'mg/dL' }
            ],
            price: 800,
            discountPrice: 650,
            preparationInstructions: ['Fast for 12 hours before test', 'Only water allowed during fasting', 'Take medicines as usual'],
            fastingRequired: true,
            fastingHours: 12,
            sampleType: 'blood',
            homeCollectionAvailable: true,
            homeCollectionFee: 50,
            reportDeliveryTime: '24 hours',
            avgRating: 4.7,
            totalBookings: 890,
            isActive: true
          },
          {
            _id: '3',
            name: 'Comprehensive Health Checkup',
            description: 'Complete health screening with 50+ tests including blood, urine, and vital parameters',
            category: 'comprehensive_health_checkup',
            tests: [
              { testName: 'Complete Blood Count', description: 'Full blood analysis' },
              { testName: 'Lipid Profile', description: 'Cholesterol levels' },
              { testName: 'Liver Function Test', description: 'Liver health assessment' },
              { testName: 'Kidney Function Test', description: 'Kidney health check' },
              { testName: 'Thyroid Profile', description: 'T3, T4, TSH levels' },
              { testName: 'Vitamin D3', description: 'Vitamin D levels' },
              { testName: 'HbA1c', description: 'Diabetes screening' }
            ],
            price: 2500,
            discountPrice: 1999,
            preparationInstructions: [
              'Fast for 12 hours before test',
              'First urine sample of the morning preferred',
              'Avoid strenuous exercise 24 hours before test',
              'Take medicines as prescribed'
            ],
            fastingRequired: true,
            fastingHours: 12,
            sampleType: 'blood',
            homeCollectionAvailable: true,
            homeCollectionFee: 100,
            reportDeliveryTime: '24-48 hours',
            avgRating: 4.8,
            totalBookings: 2150,
            isActive: true
          },
          {
            _id: '4',
            name: 'Urine Routine & Microscopy',
            description: 'Complete urine analysis to detect infections, kidney problems, and other conditions',
            category: 'urine_test',
            tests: [
              { testName: 'Urine Color', normalRange: 'Pale yellow' },
              { testName: 'Specific Gravity', normalRange: '1.003-1.030' },
              { testName: 'Protein', normalRange: 'Negative' },
              { testName: 'Glucose', normalRange: 'Negative' },
              { testName: 'WBC Count', normalRange: '0-5/hpf' },
              { testName: 'RBC Count', normalRange: '0-2/hpf' }
            ],
            price: 200,
            discountPrice: 150,
            preparationInstructions: [
              'Collect first morning urine sample',
              'Clean the area before collection',
              'Use sterile container provided'
            ],
            fastingRequired: false,
            fastingHours: 0,
            sampleType: 'urine',
            homeCollectionAvailable: false,
            homeCollectionFee: 0,
            reportDeliveryTime: '4-6 hours',
            avgRating: 4.3,
            totalBookings: 680,
            isActive: true
          }
        ];
        
        setTestPackages(mockPackages);
        setLoading(false);
      }, 800);
    } catch (error) {
      console.error('Error fetching test packages:', error);
      setLoading(false);
    }
  };

  const fetchMyBookings = async () => {
    try {
      const res = await testService.myBookings({ limit: 20 });
      const bookings = res.data?.bookings || [];
      setMyBookings(bookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.show('Failed to load your lab test bookings.', 'error');
    }
  };

  const handleCancelBooking = (bookingId: string) => {
    setBookingToCancel(bookingId);
    setShowCancelModal(true);
  };

  const confirmCancelBooking = async () => {
    if (!bookingToCancel) return;

    setCancelling(true);
    try {
      const res = await testService.cancelBooking(bookingToCancel, 'Cancelled by patient');
      if (res.success) {
        const refundInfo = res.data?.refund;
        if (refundInfo) {
          if (refundInfo.status === 'completed' || refundInfo.status === 'processing' || refundInfo.status === 'pending') {
            toast.show(
              res.message || refundInfo.message || 'Test booking cancelled. Refund will be processed within 5-7 business days.',
              'success'
            );
          } else if (refundInfo.status === 'failed') {
            toast.show(
              res.message || 'Booking cancelled but refund failed. Please contact support.',
              'warning'
            );
          }
        } else {
          toast.show(res.message || 'Test booking cancelled successfully.', 'success');
        }
        setShowCancelModal(false);
        setBookingToCancel(null);
        fetchMyBookings();
      } else {
        toast.show(res.message || 'Failed to cancel booking.', 'error');
      }
    } catch (error: any) {
      toast.show(
        error?.response?.data?.message || error?.message || 'Failed to cancel booking.',
        'error'
      );
    } finally {
      setCancelling(false);
    }
  };

  const filterPackages = () => {
    let filtered = testPackages;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(pkg => pkg.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(pkg =>
        pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.tests.some(test => test.testName.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredPackages(filtered);
  };

  const handleBookTest = (testPackage: TestPackage) => {
    // Check if address is complete
    if (!user?.address || !user.address.street || !user.address.city || !user.address.state || !user.address.zipCode) {
      toast.show('Please complete your profile address before booking a lab test. Go to your dashboard to update your address.', 'error');
      return;
    }
    setSelectedPackage(testPackage);
    setShowBookingModal(true);
  };

  const submitBooking = async () => {
    if (!selectedPackage) return;

    // Check if address is complete
    if (!user?.address || !user.address.street || !user.address.city || !user.address.state || !user.address.zipCode) {
      toast.show('Please complete your profile address before booking a lab test. Go to your dashboard to update your address.', 'error');
      return;
    }

    if (!bookingForm.appointmentDate) {
      toast.show('Please choose an appointment date.', 'warning');
      return;
    }

    if (!bookingForm.timeSlot) {
      toast.show('Please select a time slot.', 'warning');
      return;
    }

    if (bookingType === 'home_visit') {
      const { street, city, state, zipCode } = bookingForm.homeAddress;
      if (!street || !city || !state || !zipCode) {
        toast.show('Please complete the home collection address.', 'warning');
        return;
      }
    } else {
      const { labName, contact, address } = bookingForm.selectedLab;
      if (!labName || !contact || !address) {
        toast.show('Please provide the lab details for your visit.', 'warning');
        return;
      }
    }

    setBookingSubmitting(true);

    try {
      const bookingPayload: any = {
        testPackageId: selectedPackage._id,
        appointmentDate: bookingForm.appointmentDate,
        timeSlot: bookingForm.timeSlot,
        type: bookingType,
        ...(bookingType === 'home_visit'
          ? { homeAddress: bookingForm.homeAddress }
          : { selectedLab: bookingForm.selectedLab }
        ),
        notes: bookingForm.notes
      };

      const res = await testService.book(bookingPayload);
      const booking = res.data?.booking;

      if (!booking?._id) {
        toast.show('Booking could not be created. Please try again.', 'error');
        return;
      }

      const ok = await loadRazorpay();
      if (!ok) {
        toast.show('Failed to load Razorpay checkout. Please try again.', 'error');
        return;
      }

      const orderRes = await paymentService.createTestOrder(booking._id);

      if (!orderRes.success || !orderRes.data) {
        toast.show(orderRes.message || 'Unable to create payment order.', 'error');
        return;
      }

      const { orderId, amount, currency, key, bookingDetails } = orderRes.data;

      const rzp = new (window as any).Razorpay({
        key,
        amount,
        currency,
        name: 'AROGYAM',
        description: bookingDetails?.testName ? `Lab Test: ${bookingDetails.testName}` : 'Lab Test Booking',
        order_id: orderId,
        handler: async (response: any) => {
          try {
            await paymentService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              type: 'test'
            });
            toast.show('Payment successful! Booking confirmed.', 'success');
            setShowBookingModal(false);
            setSelectedPackage(null);
            setActiveTab('bookings');
            setBookingForm({
              appointmentDate: '',
              timeSlot: '09:00 AM - 10:00 AM',
              homeAddress: { street: '', city: '', state: '', zipCode: '', landmark: '' },
              selectedLab: { labName: '', contact: '', address: '' },
              notes: ''
            });
            fetchMyBookings();
          } catch (e: any) {
            console.error('Payment verification failed:', e);
            toast.show(e?.response?.data?.message || 'Payment verification failed', 'error');
          }
        },
        prefill: {
          name: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        theme: { color: '#2563eb' }
      });

      rzp.on('payment.failed', (resp: any) => {
        console.error('Lab test payment failed:', resp);
        toast.show(resp?.error?.description || 'Payment failed. Please try again.', 'error');
      });

      rzp.open();
    } catch (error: any) {
      console.error('Booking error:', error);
      toast.show(error?.response?.data?.message || error?.message || 'Failed to process booking', 'error');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'text-green-600 bg-green-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'sample_collected': return 'text-blue-600 bg-blue-100';
      case 'processing': return 'text-purple-600 bg-purple-100';
      case 'completed': return 'text-green-700 bg-green-200';
      case 'cancelled': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <StarIcon
        key={index}
        className={`h-4 w-4 ${index < Math.floor(rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
      />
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 py-4 sm:py-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Lab Tests</h1>
              <div className="relative w-full sm:w-auto">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full sm:w-64 md:w-80 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>
            <div className="text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <ShieldCheckIcon className="h-4 w-4" />
                <span className="whitespace-nowrap">NABL Accredited Labs</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Tabs */}
        <div className="flex space-x-4 sm:space-x-6 mb-6 sm:mb-8 overflow-x-auto">
          <button
            onClick={() => setActiveTab('browse')}
            className={`pb-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'browse'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Browse Tests
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`pb-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'bookings'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Bookings
          </button>
        </div>

        {activeTab === 'browse' && (
          <>
            {/* Categories */}
            <div className="mb-6 sm:mb-8">
              <div className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-2 -mx-4 sm:mx-0 px-4 sm:px-0">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 sm:px-4 py-2 rounded-full whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
                      selectedCategory === category
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {category.charAt(0).toUpperCase() + category.slice(1).replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Test Packages */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {filteredPackages.map((pkg) => (
                <motion.div
                  key={pkg._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4 mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg sm:text-xl font-semibold text-gray-900 break-words">{pkg.name}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <div className="flex items-center space-x-1">
                          {renderStars(pkg.avgRating)}
                        </div>
                        <span className="text-xs sm:text-sm text-gray-500">
                          {pkg.avgRating} ({pkg.totalBookings} bookings)
                        </span>
                      </div>
                    </div>
                    <div className="text-left sm:text-right flex-shrink-0">
                      {pkg.discountPrice && pkg.discountPrice < pkg.price ? (
                        <div>
                          <span className="text-xl sm:text-2xl font-bold text-primary-600">₹{pkg.discountPrice}</span>
                          <span className="text-xs sm:text-sm text-gray-500 line-through ml-2">₹{pkg.price}</span>
                          <div className="text-xs text-green-600 font-medium">
                            {Math.round(((pkg.price - pkg.discountPrice) / pkg.price) * 100)}% OFF
                          </div>
                        </div>
                      ) : (
                        <span className="text-xl sm:text-2xl font-bold text-primary-600">₹{pkg.price}</span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-gray-700 mb-4">{pkg.description}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
                    <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-600">
                      <ClipboardDocumentListIcon className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{pkg.tests.length} Tests Included</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-600">
                      <ClockIcon className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">Report in {pkg.reportDeliveryTime}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-600">
                      <span className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0"></span>
                      <span className="break-words">{pkg.sampleType.charAt(0).toUpperCase() + pkg.sampleType.slice(1)} Sample</span>
                    </div>
                    {pkg.fastingRequired && (
                      <div className="flex items-center space-x-2 text-xs sm:text-sm text-orange-600">
                        <ClockIcon className="h-4 w-4 flex-shrink-0" />
                        <span className="break-words">{pkg.fastingHours}h Fasting Required</span>
                      </div>
                    )}
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs sm:text-sm font-medium text-gray-700">Collection Options:</span>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2 min-w-0">
                          <HomeIcon className="h-4 w-4 text-green-600 flex-shrink-0" />
                          <span className="text-xs sm:text-sm truncate">Home Collection</span>
                        </div>
                        <span className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                          {pkg.homeCollectionAvailable ? `+₹${pkg.homeCollectionFee}` : 'Not Available'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2 min-w-0">
                          <BuildingOffice2Icon className="h-4 w-4 text-blue-600 flex-shrink-0" />
                          <span className="text-xs sm:text-sm truncate">Lab Visit</span>
                        </div>
                        <span className="text-xs sm:text-sm text-green-600 whitespace-nowrap">Free</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleBookTest(pkg)}
                      className="w-full bg-primary-600 text-white py-2.5 sm:py-3 rounded-lg hover:bg-primary-700 font-medium text-sm sm:text-base"
                    >
                      Book Test
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-4 sm:space-y-6">
            {myBookings.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <ClipboardDocumentListIcon className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No bookings yet</h3>
                <p className="text-sm sm:text-base text-gray-600 mb-4 px-4">Once you complete a lab test payment, it will appear here.</p>
                <button
                  onClick={() => setActiveTab('browse')}
                  className="bg-primary-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg hover:bg-primary-700 text-sm sm:text-base"
                >
                  Browse Tests
                </button>
              </div>
            ) : (
              myBookings.map((booking) => (
                <motion.div
                  key={booking._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 break-words">
                        {booking.testPackage.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">
                        Booking ID: #{booking._id?.slice?.(-6)?.toUpperCase?.() || 'N/A'}
                      </p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${getStatusColor(booking.status)}`}>
                      {booking.status.replace('_', ' ').charAt(0).toUpperCase() + booking.status.slice(1)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Date & Time</p>
                      <p className="text-sm font-medium">
                        {booking.appointmentDate ? new Date(booking.appointmentDate).toLocaleDateString() : 'TBD'}
                      </p>
                      <p className="text-xs text-gray-600">
                        {booking.timeSlot?.startTime && booking.timeSlot?.endTime
                          ? `${booking.timeSlot.startTime} - ${booking.timeSlot.endTime}`
                          : 'Slot not assigned'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Collection Type</p>
                      <div className="flex items-center space-x-1">
                        {booking.type === 'home_visit' ? (
                          <HomeIcon className="h-4 w-4 text-green-600 flex-shrink-0" />
                        ) : (
                          <BuildingOffice2Icon className="h-4 w-4 text-blue-600 flex-shrink-0" />
                        )}
                        <span className="text-sm font-medium capitalize">
                          {booking.type ? booking.type.replace('_', ' ') : 'unknown'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Amount</p>
                      <p className="text-sm font-medium">₹{booking.payment?.amount || 0}</p>
                      <p className="text-xs text-green-600">
                        Advance: ₹{booking.payment?.advanceAmount || 0}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 sm:flex-col sm:items-start sm:space-x-0 sm:space-y-1">
                      {booking.status === 'completed' && booking.testReport && (
                        <button className="flex items-center space-x-1 px-3 py-1.5 rounded-md bg-primary-50 text-primary-600 hover:bg-primary-100 hover:text-primary-700 text-xs sm:text-sm font-medium transition-colors">
                          <DocumentArrowDownIcon className="h-4 w-4" />
                          <span>Download Report</span>
                        </button>
                      )}
                      {(booking.status === 'pending' || booking.status === 'confirmed') && (
                        <button
                          onClick={() => handleCancelBooking(booking._id)}
                          className="px-3 py-1.5 rounded-md bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer active:bg-red-200"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {booking.homeAddress && (
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <MapPinIcon className="h-4 w-4 text-gray-500 flex-shrink-0" />
                        <span className="text-xs font-medium text-gray-500">Collection Address</span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-700 break-words">
                        {booking.homeAddress.street}, {booking.homeAddress.city}, 
                        {booking.homeAddress.state} - {booking.homeAddress.zipCode}
                      </p>
                    </div>
                  )}

                  {/* Refund Information */}
                  {booking.status === 'cancelled' && booking.payment?.refund && booking.payment.refund.status !== 'none' && (
                    <div className={`rounded-lg p-3 mt-3 ${
                      booking.payment.refund.status === 'completed' 
                        ? 'bg-green-50 border border-green-200' 
                        : booking.payment.refund.status === 'processing' || booking.payment.refund.status === 'pending'
                        ? 'bg-blue-50 border border-blue-200'
                        : 'bg-yellow-50 border border-yellow-200'
                    }`}>
                      <div className="flex items-start space-x-2">
                        <div className="flex-shrink-0 mt-0.5">
                          {booking.payment.refund.status === 'completed' ? (
                            <CheckCircleIcon className="h-5 w-5 text-green-600" />
                          ) : booking.payment.refund.status === 'processing' || booking.payment.refund.status === 'pending' ? (
                            <ClockIcon className="h-5 w-5 text-blue-600" />
                          ) : (
                            <XCircleIcon className="h-5 w-5 text-yellow-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-gray-900 mb-1">
                            {booking.payment.refund.status === 'completed' 
                              ? 'Refund Completed' 
                              : booking.payment.refund.status === 'processing' || booking.payment.refund.status === 'pending'
                              ? 'Refund Processing'
                              : 'Refund Issue'}
                          </p>
                          <p className="text-xs text-gray-700 mb-1">
                            Refund Amount: <span className="font-semibold">₹{booking.payment.refund.amount || booking.payment.advanceAmount}</span>
                          </p>
                          {booking.payment.refund.status === 'completed' && booking.payment.refund.completedAt && (
                            <p className="text-xs text-gray-600">
                              Completed on: {new Date(booking.payment.refund.completedAt).toLocaleDateString()}
                            </p>
                          )}
                          {(booking.payment.refund.status === 'processing' || booking.payment.refund.status === 'pending') && (
                            <p className="text-xs text-gray-600">
                              Your refund will be processed within 5-7 business days to your original payment method.
                            </p>
                          )}
                          {booking.payment.refund.status === 'failed' && (
                            <p className="text-xs text-red-600">
                              Refund processing failed. Please contact customer support with your booking ID for assistance.
                            </p>
                          )}
                          {booking.payment.refund.refundId && (
                            <p className="text-xs text-gray-500 mt-1">
                              Refund ID: {booking.payment.refund.refundId}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {showBookingModal && selectedPackage && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen p-2 sm:p-4">
            <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setShowBookingModal(false)} />
            <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto">
              <div className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <h3 className="text-lg sm:text-xl font-semibold pr-2 break-words">Book {selectedPackage.name}</h3>
                  <button onClick={() => setShowBookingModal(false)} className="flex-shrink-0">
                    <XCircleIcon className="h-5 w-5 sm:h-6 sm:w-6 text-gray-400 hover:text-gray-600" />
                  </button>
                </div>

                <div className="space-y-4 sm:space-y-6">
                  {/* Collection Type */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">Collection Type</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <button
                        onClick={() => setBookingType('home_visit')}
                        disabled={!selectedPackage.homeCollectionAvailable}
                        className={`p-3 sm:p-4 border-2 rounded-lg ${
                          bookingType === 'home_visit'
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        } ${!selectedPackage.homeCollectionAvailable ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <HomeIcon className="h-5 w-5 sm:h-6 sm:w-6 text-green-600 mx-auto mb-2" />
                        <p className="text-sm font-medium">Home Collection</p>
                        <p className="text-xs text-gray-500">
                          {selectedPackage.homeCollectionAvailable 
                            ? `+₹${selectedPackage.homeCollectionFee}` 
                            : 'Not Available'
                          }
                        </p>
                      </button>
                      <button
                        onClick={() => setBookingType('lab_visit')}
                        className={`p-3 sm:p-4 border-2 rounded-lg ${
                          bookingType === 'lab_visit'
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <BuildingOffice2Icon className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 mx-auto mb-2" />
                        <p className="text-sm font-medium">Lab Visit</p>
                        <p className="text-xs text-gray-500">Free</p>
                      </button>
                    </div>
                  </div>

                  {/* Date and Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Appointment Date</label>
                      <input
                        type="date"
                        value={bookingForm.appointmentDate}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, appointmentDate: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Time Slot</label>
                      <select
                        value={bookingForm.timeSlot}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, timeSlot: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                      >
                        <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM</option>
                        <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                        <option value="11:00 AM - 12:00 PM">11:00 AM - 12:00 PM</option>
                        <option value="02:00 PM - 03:00 PM">02:00 PM - 03:00 PM</option>
                        <option value="03:00 PM - 04:00 PM">03:00 PM - 04:00 PM</option>
                        <option value="04:00 PM - 05:00 PM">04:00 PM - 05:00 PM</option>
                      </select>
                    </div>
                  </div>

                  {/* Address (for home visit) */}
                  {bookingType === 'home_visit' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">Home Address</label>
                      <div className="space-y-3">
                        <input
                          type="text"
                          placeholder="Street Address"
                          value={bookingForm.homeAddress.street}
                          onChange={(e) => setBookingForm(prev => ({
                            ...prev,
                            homeAddress: { ...prev.homeAddress, street: e.target.value }
                          }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="City"
                            value={bookingForm.homeAddress.city}
                            onChange={(e) => setBookingForm(prev => ({
                              ...prev,
                              homeAddress: { ...prev.homeAddress, city: e.target.value }
                            }))}
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                          />
                          <input
                            type="text"
                            placeholder="State"
                            value={bookingForm.homeAddress.state}
                            onChange={(e) => setBookingForm(prev => ({
                              ...prev,
                              homeAddress: { ...prev.homeAddress, state: e.target.value }
                            }))}
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Zip Code"
                            value={bookingForm.homeAddress.zipCode}
                            onChange={(e) => setBookingForm(prev => ({
                              ...prev,
                              homeAddress: { ...prev.homeAddress, zipCode: e.target.value }
                            }))}
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                          />
                          <div></div>
                        </div>
                        <input
                          type="text"
                          placeholder="Landmark (Optional)"
                          value={bookingForm.homeAddress.landmark}
                          onChange={(e) => setBookingForm(prev => ({
                            ...prev,
                            homeAddress: { ...prev.homeAddress, landmark: e.target.value }
                          }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                        />
                      </div>
                    </div>
                  )}

                  {/* Lab details (for lab visit) */}
                  {bookingType === 'lab_visit' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">Lab Details</label>
                      <div className="space-y-3">
                        <input
                          type="text"
                          placeholder="Lab Name"
                          value={bookingForm.selectedLab.labName}
                          onChange={(e) => setBookingForm(prev => ({
                            ...prev,
                            selectedLab: { ...prev.selectedLab, labName: e.target.value }
                          }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                        />
                        <input
                          type="text"
                          placeholder="Lab Contact"
                          value={bookingForm.selectedLab.contact}
                          onChange={(e) => setBookingForm(prev => ({
                            ...prev,
                            selectedLab: { ...prev.selectedLab, contact: e.target.value }
                          }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                        />
                        <textarea
                          placeholder="Lab Address"
                          value={bookingForm.selectedLab.address}
                          onChange={(e) => setBookingForm(prev => ({
                            ...prev,
                            selectedLab: { ...prev.selectedLab, address: e.target.value }
                          }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base"
                          rows={3}
                        />
                      </div>
                    </div>
                  )}

                  {/* Preparation Instructions */}
                  {selectedPackage.preparationInstructions.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4">
                      <h4 className="text-xs sm:text-sm font-medium text-yellow-800 mb-2">Preparation Instructions</h4>
                      <ul className="text-xs sm:text-sm text-yellow-700 space-y-1">
                        {selectedPackage.preparationInstructions.map((instruction, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="block w-1.5 h-1.5 bg-yellow-600 rounded-full mt-2 flex-shrink-0"></span>
                            <span className="break-words">{instruction}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Pricing */}
                  <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                    <h4 className="text-xs sm:text-sm font-medium text-gray-900 mb-3">Pricing Details</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs sm:text-sm">
                        <span>Test Package</span>
                        <span>₹{selectedPackage.discountPrice || selectedPackage.price}</span>
                      </div>
                      {bookingType === 'home_visit' && selectedPackage.homeCollectionFee > 0 && (
                        <div className="flex justify-between text-xs sm:text-sm">
                          <span>Home Collection Fee</span>
                          <span>₹{selectedPackage.homeCollectionFee}</span>
                        </div>
                      )}
                      <div className="border-t pt-2 flex justify-between font-medium text-sm sm:text-base">
                        <span>Total Amount</span>
                        <span>₹{(selectedPackage.discountPrice || selectedPackage.price) + 
                          (bookingType === 'home_visit' ? selectedPackage.homeCollectionFee : 0)}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        Advance Payment: ₹{Math.round(((selectedPackage.discountPrice || selectedPackage.price) + 
                          (bookingType === 'home_visit' ? selectedPackage.homeCollectionFee : 0)) * 0.3)}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={submitBooking}
                    disabled={bookingSubmitting}
                    className={`w-full bg-primary-600 text-white py-2.5 sm:py-3 rounded-lg font-medium text-sm sm:text-base ${bookingSubmitting ? 'opacity-60 cursor-not-allowed' : 'hover:bg-primary-700'}`}
                  >
                    {bookingSubmitting ? 'Processing...' : 'Proceed to Payment'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen p-2 sm:p-4">
            <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => {
              if (!cancelling) {
                setShowCancelModal(false);
                setBookingToCancel(null);
              }
            }} />
            <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
                  <XCircleIcon className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">
                  Cancel Test Booking
                </h3>
                <p className="text-sm text-gray-600 text-center mb-2">
                  Are you sure you want to cancel this test booking? This action cannot be undone.
                </p>
                <p className="text-xs text-blue-600 text-center mb-6 font-medium">
                  Your advance payment will be automatically refunded to your original payment method within 5-7 business days.
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      if (!cancelling) {
                        setShowCancelModal(false);
                        setBookingToCancel(null);
                      }
                    }}
                    disabled={cancelling}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    No, Keep It
                  </button>
                  <button
                    onClick={confirmCancelBooking}
                    disabled={cancelling}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabTests;
