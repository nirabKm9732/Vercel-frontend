import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion } from 'framer-motion';
import appointmentService from '../services/appointmentService';
import prescriptionService from '../services/prescriptionService';
import userService from '../services/userService';
import healthRecordService, { HealthRecord } from '../services/healthRecordService';
import familyMemberService, { FamilyMember } from '../services/familyMemberService';
import useToastStore from '../store/toastStore';
import LogoutButton from '../components/LogoutButton';
import { 
  CalendarDaysIcon, 
  DocumentTextIcon, 
  HeartIcon,
  ClipboardDocumentListIcon,
  ShoppingBagIcon,
  UserGroupIcon,
  BellIcon,
  PlusIcon,
  ArrowDownTrayIcon as DownloadIcon,
  EyeIcon,
  PhoneIcon,
  VideoCameraIcon,
  ShieldCheckIcon,
  ScissorsIcon,
  UserCircleIcon,
  CameraIcon,
  PencilIcon,
  XMarkIcon,
  XCircleIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';

interface Appointment {
  _id: string;
  doctor: {
    firstName: string;
    lastName: string;
    specialization: string;
    profileImage?: string;
  };
  appointmentDate: string;
  timeSlot: string;
  consultationType: 'video' | 'in_person';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  symptoms: string;
  payment: {
    advanceAmount: number;
    totalAmount: number;
    remainingAmount: number;
    advancePaymentStatus: 'pending' | 'paid' | 'failed';
    finalPaymentStatus: 'pending' | 'paid' | 'failed';
  };
  feedback?: {
    rating: number;
    comment?: string;
    submittedAt?: string;
  };
}

interface Prescription {
  _id: string;
  doctor: {
    firstName: string;
    lastName: string;
    specialization: string;
  };
  date: string;
  diagnosis: string;
  medications: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
  }>;
  advice: string;
}


interface VitalStats {
  bloodPressure: string;
  heartRate: number;
  weight: number;
  height: number;
  bmi: number;
  lastUpdated: string;
}

const PatientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [vitals, setVitals] = useState<VitalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [familyLoading, setFamilyLoading] = useState(false);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isFamilyModalOpen, setIsFamilyModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);
  const [editingFamilyMember, setEditingFamilyMember] = useState<FamilyMember | null>(null);
  const [selectedRecordType, setSelectedRecordType] = useState<string>('all');
  const toast = useToastStore();
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileFormData, setProfileFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
    gender: user?.gender || 'male',
    address: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      zipCode: user?.address?.zipCode || '',
      country: user?.address?.country || 'India'
    }
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const { setUser } = useAuthStore();
  const [ratingAppointment, setRatingAppointment] = useState<Appointment | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [showProfileCompletionModal, setShowProfileCompletionModal] = useState(false);

  useEffect(() => {
    fetchDashboardData();
    // Initialize form data when user data is available
    if (user) {
      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        gender: user.gender || 'male',
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          zipCode: user.address?.zipCode || '',
          country: user.address?.country || 'India'
        }
      });
      
      // Check if profile is incomplete (missing address)
      const isProfileIncomplete = !user.address || 
        !user.address.street || 
        !user.address.city || 
        !user.address.state || 
        !user.address.zipCode;
      
      if (isProfileIncomplete) {
        setShowProfileCompletionModal(true);
      }
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'records') {
      fetchHealthRecords();
    }
  }, [activeTab, selectedRecordType]);

  useEffect(() => {
    if (activeTab === 'family') {
      fetchFamilyMembers();
    }
  }, [activeTab]);

  const fetchDashboardData = async () => {
    try {
      const [aptRes, rxRes] = await Promise.all([
        appointmentService.getMine({ limit: 5 }),
        prescriptionService.listMine({ limit: 5 })
      ]);

      const aptList = (aptRes.data?.appointments || []).map((a: any) => ({
        _id: a._id,
        doctor: {
          firstName: a.doctor?.firstName || 'Doctor',
          lastName: a.doctor?.lastName || '',
          specialization: a.doctor?.specialization || 'General',
          profileImage: a.doctor?.profileImage
        },
        appointmentDate: a.appointmentDate,
        timeSlot: `${a.timeSlot?.startTime} - ${a.timeSlot?.endTime}`,
        consultationType: a.consultationType,
        status: a.status,
        symptoms: a.symptoms,
        payment: {
          advanceAmount: a.payment?.advanceAmount ?? 0,
          totalAmount: a.payment?.totalAmount ?? 0,
          remainingAmount: a.payment?.remainingAmount ?? 0,
          advancePaymentStatus: a.payment?.advancePaymentStatus || 'pending',
          finalPaymentStatus: a.payment?.finalPaymentStatus || 'pending'
        },
        feedback: a.feedback
      }));
      setAppointments(aptList);

      const rxList = (rxRes.data?.prescriptions || []).map((p: any) => ({
        _id: p._id,
        doctor: {
          firstName: p.doctor?.firstName || 'Doctor',
          lastName: p.doctor?.lastName || '',
          specialization: p.doctor?.specialization || 'General'
        },
        date: p.createdAt,
        diagnosis: p.diagnosis,
        medications: (p.medications || []).map((m: any) => ({
          name: m.medicine?.name || 'Medicine',
          dosage: m.dosage,
          frequency: m.frequency,
          duration: m.duration
        })),
        advice: p.advice
      }));
      setPrescriptions(rxList);

      setLoading(false);
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      toast.show(error?.message || 'Failed to load dashboard', 'error');
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'text-green-600 bg-green-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'completed': return 'text-blue-600 bg-blue-100';
      case 'cancelled': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getRecordTypeIcon = (type: string) => {
    switch (type) {
      case 'checkup': return <HeartIcon className="h-5 w-5 text-blue-500" />;
      case 'test_result': return <ClipboardDocumentListIcon className="h-5 w-5 text-green-500" />;
      case 'vaccination': return <ShieldCheckIcon className="h-5 w-5 text-purple-500" />;
      case 'surgery': return <ScissorsIcon className="h-5 w-5 text-red-500" />;
      case 'medication': return <DocumentTextIcon className="h-5 w-5 text-orange-500" />;
      case 'allergy': return <ShieldCheckIcon className="h-5 w-5 text-yellow-500" />;
      default: return <DocumentTextIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const fetchHealthRecords = async () => {
    try {
      setRecordsLoading(true);
      const response = await healthRecordService.getAll({
        type: selectedRecordType !== 'all' ? selectedRecordType : undefined
      });
      if (response.success && response.data?.records) {
        setHealthRecords(response.data.records);
      }
    } catch (error: any) {
      console.error('Error fetching health records:', error);
      toast.show(error?.response?.data?.message || 'Failed to load health records', 'error');
    } finally {
      setRecordsLoading(false);
    }
  };

  const fetchFamilyMembers = async () => {
    try {
      setFamilyLoading(true);
      const response = await familyMemberService.getAll();
      if (response.success && response.data?.familyMembers) {
        setFamilyMembers(response.data.familyMembers);
      }
    } catch (error: any) {
      console.error('Error fetching family members:', error);
      toast.show(error?.response?.data?.message || 'Failed to load family members', 'error');
    } finally {
      setFamilyLoading(false);
    }
  };

  const renderStars = (value: number, interactive = false, onSelect?: (val: number) => void) => (
    <div className="flex space-x-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const starIcon = (
          <StarIcon
            className={`h-5 w-5 ${filled ? 'text-yellow-400' : 'text-gray-300'}`}
          />
        );
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onSelect?.(star)}
              className="focus:outline-none"
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            >
              {starIcon}
            </button>
          );
        }
        return (
          <span key={star}>
            {starIcon}
          </span>
        );
      })}
    </div>
  );

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.show('Please select an image file', 'error');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.show('Image size should be less than 10MB', 'error');
      return;
    }

    setUploadingImage(true);
    try {
      const res = await userService.uploadProfileImage(file);
      if (res.success && res.data) {
        // Update user in auth store
        if (user) {
          setUser({ ...user, profileImage: res.data.url });
        }
        toast.show('Profile picture updated successfully', 'success');
      }
    } catch (error: any) {
      console.error('Error uploading profile image:', error);
      toast.show(error?.response?.data?.message || 'Failed to upload profile picture', 'error');
    } finally {
      setUploadingImage(false);
      // Reset file input
      e.target.value = '';
    }
  };

  const handleProfileUpdate = async () => {
    try {
      // Validate required fields
      if (!profileFormData.firstName.trim() || !profileFormData.lastName.trim()) {
        toast.show('First name and last name are required', 'error');
        return;
      }

      if (!profileFormData.phone.trim()) {
        toast.show('Phone number is required', 'error');
        return;
      }

      // Validate address fields
      if (!profileFormData.address?.street?.trim() || 
          !profileFormData.address?.city?.trim() || 
          !profileFormData.address?.state?.trim() || 
          !profileFormData.address?.zipCode?.trim()) {
        toast.show('Address (street, city, state, and zip code) is required', 'error');
        return;
      }

      const updateData: any = {
        firstName: profileFormData.firstName.trim(),
        lastName: profileFormData.lastName.trim(),
        phone: profileFormData.phone.trim(),
        gender: profileFormData.gender,
        address: profileFormData.address
      };

      if (profileFormData.dateOfBirth) {
        updateData.dateOfBirth = profileFormData.dateOfBirth;
      }

      const res = await userService.updateProfile(updateData);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        setIsEditingProfile(false);
        setShowProfileCompletionModal(false);
        toast.show('Profile updated successfully', 'success');
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.show(error?.response?.data?.message || 'Failed to update profile', 'error');
    }
  };

  const handleCancelEdit = () => {
    // Reset form data to original user data
    if (user) {
      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        gender: user.gender || 'male',
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          zipCode: user.address?.zipCode || '',
          country: user.address?.country || 'India'
        }
      });
    }
    setIsEditingProfile(false);
  };

  const openRatingModal = (appointment: Appointment) => {
    setRatingAppointment(appointment);
    setRatingValue(5);
    setRatingComment('');
  };

  const closeRatingModal = () => {
    setRatingAppointment(null);
    setRatingComment('');
    setRatingValue(5);
    setSubmittingRating(false);
  };

  const handleSubmitRating = async () => {
    if (!ratingAppointment) return;
    try {
      setSubmittingRating(true);
      await appointmentService.addFeedback(ratingAppointment._id, {
        rating: ratingValue,
        comment: ratingComment.trim() || undefined
      });
      const feedback = {
        rating: ratingValue,
        comment: ratingComment.trim() || undefined,
        submittedAt: new Date().toISOString()
      };
      setAppointments(prev => prev.map(apt => apt._id === ratingAppointment._id ? { ...apt, feedback } : apt));
      if (selectedAppointment?._id === ratingAppointment._id) {
        setSelectedAppointment({ ...selectedAppointment, feedback });
      }
      toast.show('Thank you for rating your consultation!', 'success');
      closeRatingModal();
    } catch (error: any) {
      console.error('Error submitting rating:', error);
      toast.show(error?.response?.data?.message || 'Failed to submit rating', 'error');
      setSubmittingRating(false);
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 sm:py-6 gap-4">
            <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
              <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                {user?.profileImage ? (
                  <img
                    className="h-12 w-12 sm:h-16 sm:w-16 rounded-full"
                    src={user.profileImage}
                    alt=""
                  />
                ) : (
                  <UserGroupIcon className="h-6 w-6 sm:h-8 sm:w-8 text-primary-600" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 truncate">
                  Welcome, {user?.firstName} {user?.lastName}
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 truncate">
                  Patient ID: #{user?._id?.slice(-6).toUpperCase()} • Member since {user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear()}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4 w-full sm:w-auto">
              <button onClick={() => navigate('/doctors')} className="bg-primary-600 text-white px-3 sm:px-4 py-2 rounded-md hover:bg-primary-700 flex items-center space-x-1 sm:space-x-2 text-sm sm:text-base flex-1 sm:flex-initial justify-center">
                <PlusIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Book Appointment</span>
                <span className="sm:hidden">Book</span>
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 flex-shrink-0">
                <BellIcon className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
              <div className="flex-shrink-0">
                <LogoutButton />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        {vitals && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow-sm p-3 sm:p-4 border-l-4 border-red-500"
            >
              <div className="text-xs sm:text-sm text-gray-500">Blood Pressure</div>
              <div className="text-xl sm:text-2xl font-bold text-red-600 mt-1">{vitals.bloodPressure}</div>
              <div className="text-xs text-gray-400">mmHg</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg shadow-sm p-3 sm:p-4 border-l-4 border-blue-500"
            >
              <div className="text-xs sm:text-sm text-gray-500">Heart Rate</div>
              <div className="text-xl sm:text-2xl font-bold text-blue-600 mt-1">{vitals.heartRate}</div>
              <div className="text-xs text-gray-400">BPM</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-lg shadow-sm p-3 sm:p-4 border-l-4 border-green-500"
            >
              <div className="text-xs sm:text-sm text-gray-500">Weight</div>
              <div className="text-xl sm:text-2xl font-bold text-green-600 mt-1">{vitals.weight}</div>
              <div className="text-xs text-gray-400">kg</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-lg shadow-sm p-3 sm:p-4 border-l-4 border-purple-500"
            >
              <div className="text-xs sm:text-sm text-gray-500">Height</div>
              <div className="text-xl sm:text-2xl font-bold text-purple-600 mt-1">{vitals.height}</div>
              <div className="text-xs text-gray-400">cm</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-lg shadow-sm p-3 sm:p-4 border-l-4 border-yellow-500"
            >
              <div className="text-xs sm:text-sm text-gray-500">BMI</div>
              <div className="text-xl sm:text-2xl font-bold text-yellow-600 mt-1">{vitals.bmi}</div>
              <div className="text-xs text-gray-400">Normal</div>
            </motion.div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-4 sm:mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-2 sm:space-x-4 lg:space-x-8 px-3 sm:px-6 overflow-x-auto">
              {[
                { id: 'overview', name: 'Overview', icon: HeartIcon },
                { id: 'appointments', name: 'Appointments', icon: CalendarDaysIcon },
                { id: 'prescriptions', name: 'Prescriptions', icon: DocumentTextIcon },
                { id: 'records', name: 'Health Records', icon: ClipboardDocumentListIcon },
                { id: 'family', name: 'Family', icon: UserGroupIcon },
                { id: 'account', name: 'Account', icon: UserCircleIcon }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-3 sm:py-4 px-1 sm:px-2 border-b-2 font-medium text-xs sm:text-sm flex items-center space-x-1 sm:space-x-2 flex-shrink-0`}
                >
                  <tab.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="hidden sm:inline">{tab.name}</span>
                  <span className="sm:hidden">{tab.name.split(' ')[0]}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-4 sm:p-6">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Upcoming Appointments</h3>
                  <div className="space-y-3">
                    {appointments.filter(apt => apt.status !== 'completed').map((appointment) => (
                      <div key={appointment._id} className="border border-gray-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 sm:gap-0">
                          <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                            <div className="flex-shrink-0">
                              {appointment.doctor.profileImage ? (
                                <img
                                  className="h-10 w-10 rounded-full"
                                  src={appointment.doctor.profileImage}
                                  alt=""
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                                  <UserGroupIcon className="h-5 w-5 text-gray-600" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm sm:text-base text-gray-900 truncate">
                                {appointment.doctor.firstName} {appointment.doctor.lastName}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500 truncate">{appointment.doctor.specialization}</p>
                            </div>
                          </div>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status)} self-start sm:self-auto`}>
                            {appointment.status}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                          <span className="text-xs sm:text-sm text-gray-600">
                            {new Date(appointment.appointmentDate).toLocaleDateString()} • {appointment.timeSlot}
                          </span>
                          <div className="flex items-center flex-wrap gap-2">
                            {appointment.consultationType === 'video' ? (
                              <VideoCameraIcon className="h-4 w-4 text-blue-500" />
                            ) : (
                              <PhoneIcon className="h-4 w-4 text-green-500" />
                            )}
                            {appointment.status === 'confirmed' && appointment.payment.finalPaymentStatus === 'paid' && (
                              <button onClick={() => navigate(`/video/${appointment._id}`)} className="text-primary-600 hover:text-primary-700 font-medium text-xs sm:text-sm">
                                Join
                              </button>
                            )}
                            {['pending', 'confirmed'].includes(appointment.status) &&
                              appointment.payment.advancePaymentStatus !== 'paid' && (
                                <button
                                  onClick={() => navigate(`/appointments/${appointment._id}/advance-payment`, { state: { fromDashboard: true } })}
                                  className="text-green-600 hover:text-green-700 font-medium text-xs sm:text-sm"
                                >
                                  Pay Advance
                                </button>
                              )}
                            {appointment.status === 'confirmed' &&
                              appointment.payment.advancePaymentStatus === 'paid' &&
                              appointment.payment.finalPaymentStatus !== 'paid' && (
                                <button
                                  onClick={() => navigate(`/appointments/${appointment._id}/pay-remaining`, { state: { fromDashboard: true } })}
                                  className="text-green-600 hover:text-green-700 font-medium text-xs sm:text-sm"
                                >
                                  Pay Remaining
                                </button>
                              )}
                            <button onClick={() => setSelectedAppointment(appointment)} className="text-primary-600 hover:text-primary-700 font-medium text-xs sm:text-sm">
                              Details
                            </button>
                          </div>
                        </div>
                    {appointment.status === 'completed' && (
                      <div className="mt-3">
                        {appointment.feedback ? (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            {renderStars(appointment.feedback.rating)}
                            <span>{appointment.feedback.rating}/5</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => openRatingModal(appointment)}
                            className="text-sm text-yellow-600 hover:text-yellow-700 font-medium"
                          >
                            Rate Doctor
                          </button>
                        )}
                      </div>
                    )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Recent Prescriptions</h3>
                  <div className="space-y-3">
                    {prescriptions.slice(0, 3).map((prescription) => (
                      <div key={prescription._id} className="border border-gray-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm sm:text-base text-gray-900 truncate">
                              {prescription.doctor.firstName} {prescription.doctor.lastName}
                            </p>
                            <p className="text-sm text-gray-500">{prescription.diagnosis}</p>
                            <p className="text-xs text-gray-400">
                              {new Date(prescription.date).toLocaleDateString()}
                            </p>
                          </div>
                          <button 
                            onClick={async () => {
                              try {
                                const res = await prescriptionService.download(prescription._id);
                                const url = res.data?.url || res.data?.downloadUrl;
                                if (url) {
                                  const link = document.createElement('a');
                                  link.href = url;
                                  link.download = `prescription-${prescription._id}.pdf`;
                                  link.target = '_blank';
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                  toast.show('Download started', 'success');
                                } else {
                                  toast.show('Download URL not available', 'error');
                                }
                              } catch (e: any) {
                                console.error(e);
                                toast.show(e?.response?.data?.message || 'Failed to download prescription', 'error');
                              }
                            }}
                            className="text-primary-600 hover:text-primary-700"
                          >
                            <DownloadIcon className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appointments' && (
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">All Appointments</h3>
                  <button onClick={() => navigate('/doctors')} className="bg-primary-600 text-white px-3 sm:px-4 py-2 rounded-md hover:bg-primary-700 flex items-center justify-center space-x-2 text-sm sm:text-base w-full sm:w-auto">
                    <PlusIcon className="h-4 w-4" />
                    <span>Book New</span>
                  </button>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  {appointments.map((appointment) => (
                    <motion.div
                      key={appointment._id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="border border-gray-200 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                        <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                          <div className="flex-shrink-0">
                            {appointment.doctor.profileImage ? (
                              <img
                                className="h-10 w-10 sm:h-12 sm:w-12 rounded-full"
                                src={appointment.doctor.profileImage}
                                alt=""
                              />
                            ) : (
                              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-300 flex items-center justify-center">
                                <UserGroupIcon className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-base sm:text-lg font-medium text-gray-900 truncate">
                              {appointment.doctor.firstName} {appointment.doctor.lastName}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">{appointment.doctor.specialization}</p>
                            <p className="text-xs sm:text-sm text-gray-400">
                              {new Date(appointment.appointmentDate).toLocaleDateString()} • {appointment.timeSlot}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                          <div className="text-left sm:text-right">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                              {appointment.status}
                            </span>
                            <div className="flex items-center space-x-1 mt-1">
                              {appointment.consultationType === 'video' ? (
                                <VideoCameraIcon className="h-4 w-4 text-blue-500" />
                              ) : (
                                <PhoneIcon className="h-4 w-4 text-green-500" />
                              )}
                              <span className="text-xs text-gray-500 capitalize">
                                {appointment.consultationType.replace('_', ' ')}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center flex-wrap gap-2">
                            {appointment.status === 'confirmed' && appointment.payment.finalPaymentStatus === 'paid' && (
                              <button
                                onClick={() => navigate(`/video/${appointment._id}`)}
                                className="bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 text-xs sm:text-sm"
                              >
                                Join Call
                              </button>
                            )}
                            {appointment.status === 'confirmed' &&
                              appointment.payment.advancePaymentStatus === 'paid' &&
                              appointment.payment.finalPaymentStatus !== 'paid' && (
                                <button
                                  onClick={() => navigate(`/appointments/${appointment._id}/pay-remaining`, { state: { fromDashboard: true } })}
                                  className="bg-green-600 text-white px-3 py-1.5 rounded-md hover:bg-green-700 text-xs sm:text-sm"
                                >
                                  <span className="hidden sm:inline">Pay Remaining </span>₹{appointment.payment.remainingAmount}
                                </button>
                              )}
                            <button onClick={() => setSelectedAppointment(appointment)} className="text-gray-400 hover:text-gray-600 p-1" title="View Details">
                              <EyeIcon className="h-5 w-5" />
                            </button>
                          </div>
                        </div>
                      </div>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-600">
                          <span className="px-2 py-1 bg-gray-100 rounded-full">Advance: {appointment.payment.advancePaymentStatus}</span>
                          <span className="px-2 py-1 bg-gray-100 rounded-full">Remaining: {appointment.payment.finalPaymentStatus}</span>
                          <span className="px-2 py-1 bg-gray-100 rounded-full">Total: ₹{appointment.payment.totalAmount}</span>
                          {appointment.payment.finalPaymentStatus !== 'paid' && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full">
                              Due: ₹{appointment.payment.remainingAmount}
                            </span>
                          )}
                        </div>

                        {appointment.symptoms && (
                          <div className="mt-4 px-4 py-2 bg-gray-50 rounded-md">
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Symptoms:</span> {appointment.symptoms}
                            </p>
                          </div>
                        )}
                        {appointment.status === 'completed' && (
                          <div className="mt-4 flex items-center justify-between">
                            {appointment.feedback ? (
                              <div className="flex items-center space-x-2 text-sm text-gray-600">
                                {renderStars(appointment.feedback.rating)}
                                <span>{appointment.feedback.rating}/5</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => openRatingModal(appointment)}
                                className="text-sm text-yellow-600 hover:text-yellow-700 font-medium"
                              >
                                Rate Doctor
                              </button>
                            )}
                          </div>
                        )}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {selectedAppointment && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
                <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Appointment Details</h3>
                  <p className="text-sm text-gray-700"><span className="font-medium">Doctor:</span> {selectedAppointment.doctor.firstName} {selectedAppointment.doctor.lastName} ({selectedAppointment.doctor.specialization})</p>
                  <p className="text-sm text-gray-700 mt-1"><span className="font-medium">Date/Time:</span> {new Date(selectedAppointment.appointmentDate).toLocaleDateString()} • {selectedAppointment.timeSlot}</p>
                  <p className="text-sm text-gray-700 mt-1"><span className="font-medium">Type:</span> {selectedAppointment.consultationType.replace('_', ' ')}</p>
                  {selectedAppointment.symptoms && (
                    <p className="text-sm text-gray-700 mt-1"><span className="font-medium">Symptoms:</span> {selectedAppointment.symptoms}</p>
                  )}
                  <div className="mt-3 space-y-1 text-sm text-gray-700">
                    <p><span className="font-medium">Advance Payment:</span> {selectedAppointment.payment.advancePaymentStatus}</p>
                    <p><span className="font-medium">Remaining Payment:</span> {selectedAppointment.payment.finalPaymentStatus}</p>
                    <p><span className="font-medium">Remaining Amount:</span> ₹{selectedAppointment.payment.remainingAmount}</p>
                  </div>
                  {selectedAppointment.status === 'completed' && (
                    <div className="mt-4">
                      {selectedAppointment.feedback ? (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          {renderStars(selectedAppointment.feedback.rating)}
                          <span>{selectedAppointment.feedback.rating}/5</span>
                          {selectedAppointment.feedback.comment && (
                            <span className="text-gray-500">• "{selectedAppointment.feedback.comment}"</span>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => openRatingModal(selectedAppointment)}
                          className="text-sm text-yellow-600 hover:text-yellow-700 font-medium"
                        >
                          Rate this consultation
                        </button>
                      )}
                    </div>
                  )}
                  <div className="flex justify-end space-x-3 mt-5">
                    <button onClick={() => setSelectedAppointment(null)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">Close</button>
                    {selectedAppointment.status === 'confirmed' && selectedAppointment.payment.finalPaymentStatus === 'paid' && (
                      <button onClick={() => navigate(`/video/${selectedAppointment._id}`)} className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">Join Call</button>
                    )}
                    {selectedAppointment.status === 'confirmed' &&
                      selectedAppointment.payment.advancePaymentStatus === 'paid' &&
                      selectedAppointment.payment.finalPaymentStatus !== 'paid' && (
                        <button
                          onClick={() => navigate(`/appointments/${selectedAppointment._id}/pay-remaining`, { state: { fromDashboard: true } })}
                          className="px-4 py-2 rounded-md bg-green-600 text-white hover:bg-green-700"
                        >
                          Pay Remaining ₹{selectedAppointment.payment.remainingAmount}
                        </button>
                      )}
                  </div>
                </div>
              </div>
            )}

            {ratingAppointment && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
                <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Rate Dr. {ratingAppointment.doctor.firstName} {ratingAppointment.doctor.lastName}
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Share your experience to help other patients make informed decisions.
                  </p>
                  <div className="flex items-center space-x-2 mb-4">
                    {renderStars(ratingValue, true, setRatingValue)}
                    <span className="text-sm text-gray-600">{ratingValue}/5</span>
                  </div>
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Comments (optional)
                    </label>
                    <textarea
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      rows={3}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="Share any additional feedback"
                    />
                  </div>
                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={closeRatingModal}
                      className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                      disabled={submittingRating}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSubmitRating}
                      className="px-4 py-2 rounded-md bg-yellow-500 text-white hover:bg-yellow-600 disabled:opacity-70 disabled:cursor-not-allowed"
                      disabled={submittingRating}
                    >
                      {submittingRating ? 'Submitting...' : 'Submit Rating'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'prescriptions' && (
              <div>
                <div className="flex justify-between items-center mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">Prescriptions</h3>
                </div>

                <div className="space-y-4 sm:space-y-6">
                  {prescriptions.map((prescription) => (
                    <motion.div
                      key={prescription._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6"
                    >
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-0 mb-3 sm:mb-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="text-base sm:text-lg font-medium text-gray-900 truncate">
                            {prescription.doctor.firstName} {prescription.doctor.lastName}
                          </h4>
                          <p className="text-xs sm:text-sm text-gray-500 truncate">{prescription.doctor.specialization}</p>
                          <p className="text-xs sm:text-sm text-gray-400">
                            Date: {new Date(prescription.date).toLocaleDateString()}
                          </p>
                        </div>
                        <button 
                          onClick={() => {
                            const downloadPrescription = async () => {
                              try {
                                const res = await prescriptionService.download(prescription._id);
                                const url = res.data?.url || res.data?.downloadUrl;
                                if (url) {
                                  const link = document.createElement('a');
                                  link.href = url;
                                  link.download = `prescription-${prescription._id}.pdf`;
                                  link.target = '_blank';
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                  toast.show('Download started', 'success');
                                } else {
                                  toast.show('Download URL not available', 'error');
                                }
                              } catch (e: any) {
                                console.error(e);
                                toast.show(e?.response?.data?.message || 'Failed to download prescription', 'error');
                              }
                            };
                            downloadPrescription();
                          }}
                          className="flex items-center justify-center sm:justify-start space-x-2 text-primary-600 hover:text-primary-700 text-sm sm:text-base flex-shrink-0"
                        >
                          <DownloadIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                          <span>Download</span>
                        </button>
                      </div>

                      <div className="bg-gray-50 rounded-lg p-4 mb-4">
                        <h5 className="font-medium text-gray-900 mb-2">Diagnosis</h5>
                        <p className="text-gray-700">{prescription.diagnosis}</p>
                      </div>

                      <div className="mb-4">
                        <h5 className="font-medium text-gray-900 mb-3">Medications</h5>
                        <div className="space-y-2">
                          {prescription.medications.map((med, index) => (
                            <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                              <div>
                                <p className="font-medium text-gray-900">{med.name}</p>
                                <p className="text-sm text-gray-500">
                                  {med.dosage} • {med.frequency} • {med.duration}
                                </p>
                              </div>
                              <button 
                                onClick={() => {
                                  // Medicine name is already extracted and stored in med.name
                                  const medicineName = med.name || '';
                                  if (medicineName) {
                                    const searchQuery = encodeURIComponent(medicineName);
                                    navigate(`/medicine-store?search=${searchQuery}`);
                                  } else {
                                    toast.show('Medicine name not available', 'warning');
                                  }
                                }}
                                className="text-primary-600 hover:text-primary-700 text-sm"
                              >
                                Order Now
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {prescription.advice && (
                        <div className="bg-blue-50 rounded-lg p-4">
                          <h5 className="font-medium text-gray-900 mb-2">Doctor's Advice</h5>
                          <p className="text-gray-700">{prescription.advice}</p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'records' && (
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">Health Records</h3>
                  <button 
                    onClick={() => {
                      setEditingRecord(null);
                      setIsRecordModalOpen(true);
                    }}
                    className="bg-primary-600 text-white px-3 sm:px-4 py-2 rounded-md hover:bg-primary-700 flex items-center justify-center space-x-2 text-sm sm:text-base w-full sm:w-auto"
                  >
                    <PlusIcon className="h-4 w-4" />
                    <span>Add Record</span>
                  </button>
                </div>

                {/* Filter */}
                <div className="mb-4">
                  <select
                    value={selectedRecordType}
                    onChange={(e) => setSelectedRecordType(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="all">All Types</option>
                    <option value="checkup">Checkup</option>
                    <option value="test_result">Test Result</option>
                    <option value="vaccination">Vaccination</option>
                    <option value="surgery">Surgery</option>
                    <option value="medication">Medication</option>
                    <option value="allergy">Allergy</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {recordsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                  </div>
                ) : healthRecords.length === 0 ? (
                  <div className="text-center py-12">
                    <ClipboardDocumentListIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No health records found</p>
                    <button
                      onClick={() => {
                        setEditingRecord(null);
                        setIsRecordModalOpen(true);
                      }}
                      className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
                    >
                      Add your first health record
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {healthRecords.map((record) => (
                      <motion.div
                        key={record._id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div className="flex items-start space-x-2 sm:space-x-3 flex-1 min-w-0">
                            <div className="flex-shrink-0 mt-1">
                              {getRecordTypeIcon(record.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-base sm:text-lg font-medium text-gray-900 truncate">{record.title}</h4>
                              <p className="text-xs sm:text-sm text-gray-500 truncate">
                                {record.doctorId 
                                  ? `Dr. ${record.doctorId.firstName} ${record.doctorId.lastName}`
                                  : record.doctor || 'Unknown Doctor'}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-400">
                                {new Date(record.date).toLocaleDateString()}
                              </p>
                              <p className="text-sm sm:text-base text-gray-700 mt-2">{record.description}</p>
                              {record.notes && (
                                <p className="text-xs sm:text-sm text-gray-600 mt-2 italic">{record.notes}</p>
                              )}
                              {record.attachments && record.attachments.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-xs text-gray-500 mb-1">Attachments:</p>
                                  <div className="flex flex-wrap gap-2">
                                    {record.attachments.map((att, idx) => (
                                      <a
                                        key={idx}
                                        href={att.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs text-primary-600 hover:text-primary-700"
                                      >
                                        {att.fileName || `Attachment ${idx + 1}`}
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 flex-shrink-0 self-start sm:self-auto">
                            <button
                              onClick={() => {
                                setEditingRecord(record);
                                setIsRecordModalOpen(true);
                              }}
                              className="text-primary-600 hover:text-primary-700"
                              title="Edit"
                            >
                              <PencilIcon className="h-5 w-5" />
                            </button>
                            <button
                              onClick={async () => {
                                if (window.confirm('Are you sure you want to delete this record?')) {
                                  try {
                                    await healthRecordService.delete(record._id);
                                    toast.show('Health record deleted successfully', 'success');
                                    fetchHealthRecords();
                                  } catch (error: any) {
                                    toast.show(error?.response?.data?.message || 'Failed to delete record', 'error');
                                  }
                                }
                              }}
                              className="text-red-600 hover:text-red-700"
                              title="Delete"
                            >
                              <TrashIcon className="h-5 w-5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'family' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-medium text-gray-900">Family Members</h3>
                  <button
                    onClick={() => {
                      setEditingFamilyMember(null);
                      setIsFamilyModalOpen(true);
                    }}
                    className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center space-x-2"
                  >
                    <PlusIcon className="h-4 w-4" />
                    <span>Add Family Member</span>
                  </button>
                </div>

                {familyLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                  </div>
                ) : familyMembers.length === 0 ? (
                  <div className="text-center py-12">
                    <UserGroupIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No family members added yet</p>
                    <button
                      onClick={() => {
                        setEditingFamilyMember(null);
                        setIsFamilyModalOpen(true);
                      }}
                      className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
                    >
                      Add your first family member
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {familyMembers.map((member) => (
                      <motion.div
                        key={member._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            {member.profileImage ? (
                              <img
                                className="h-12 w-12 rounded-full object-cover"
                                src={member.profileImage}
                                alt={`${member.firstName} ${member.lastName}`}
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-full bg-gray-300 flex items-center justify-center">
                                <UserGroupIcon className="h-6 w-6 text-gray-600" />
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-gray-900">
                                {member.firstName} {member.lastName}
                              </p>
                              <p className="text-sm text-gray-500 capitalize">{member.relationship}</p>
                            </div>
                          </div>
                          {member.emergencyContact && (
                            <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
                              Emergency
                            </span>
                          )}
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center text-gray-600">
                            <span className="font-medium mr-2">Age:</span>
                            <span>{new Date().getFullYear() - new Date(member.dateOfBirth).getFullYear()} years</span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <span className="font-medium mr-2">Gender:</span>
                            <span className="capitalize">{member.gender}</span>
                          </div>
                          {member.bloodGroup && member.bloodGroup !== 'Unknown' && (
                            <div className="flex items-center text-gray-600">
                              <span className="font-medium mr-2">Blood Group:</span>
                              <span>{member.bloodGroup}</span>
                            </div>
                          )}
                          {member.phone && (
                            <div className="flex items-center text-gray-600">
                              <span className="font-medium mr-2">Phone:</span>
                              <span>{member.phone}</span>
                            </div>
                          )}
                          {member.allergies && member.allergies.length > 0 && (
                            <div className="text-gray-600">
                              <span className="font-medium mr-2">Allergies:</span>
                              <span>{member.allergies.join(', ')}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 mt-4 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => {
                              setEditingFamilyMember(member);
                              setIsFamilyModalOpen(true);
                            }}
                            className="flex-1 text-sm text-primary-600 hover:text-primary-700 font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              if (window.confirm(`Are you sure you want to remove ${member.firstName} ${member.lastName}?`)) {
                                try {
                                  await familyMemberService.delete(member._id);
                                  toast.show('Family member removed successfully', 'success');
                                  fetchFamilyMembers();
                                } catch (error: any) {
                                  toast.show(error?.response?.data?.message || 'Failed to remove family member', 'error');
                                }
                              }
                            }}
                            className="flex-1 text-sm text-red-600 hover:text-red-700 font-medium"
                          >
                            Remove
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'account' && (
              <div className="max-w-4xl">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-medium text-gray-900">Account Settings</h3>
                  {!isEditingProfile && (
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
                    >
                      <PencilIcon className="h-5 w-5" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </div>

                <div className="space-y-6">
                  {/* Profile Picture Section */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="text-md font-medium text-gray-900 mb-4">Profile Picture</h4>
                    <div className="flex items-center space-x-6">
                      <div className="relative">
                        {user?.profileImage ? (
                          <img
                            src={user.profileImage}
                            alt="Profile"
                            className="h-32 w-32 rounded-full object-cover border-4 border-white shadow-md"
                          />
                        ) : (
                          <div className="h-32 w-32 rounded-full bg-primary-100 flex items-center justify-center border-4 border-white shadow-md">
                            <UserCircleIcon className="h-16 w-16 text-primary-600" />
                          </div>
                        )}
                        <label
                          htmlFor="profile-image-upload"
                          className="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700 shadow-lg"
                          title="Upload profile picture"
                        >
                          <CameraIcon className="h-5 w-5" />
                          <input
                            id="profile-image-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleProfileImageUpload}
                            disabled={uploadingImage}
                          />
                        </label>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-2">
                          Upload a profile picture to personalize your account
                        </p>
                        <p className="text-xs text-gray-500">
                          JPG, PNG or WEBP. Max size 10MB
                        </p>
                        {uploadingImage && (
                          <p className="text-sm text-primary-600 mt-2">Uploading...</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Personal Information */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h4 className="text-md font-medium text-gray-900 mb-4">Personal Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          First Name
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.firstName}
                            onChange={(e) => setProfileFormData({ ...profileFormData, firstName: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.firstName || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Last Name
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.lastName}
                            onChange={(e) => setProfileFormData({ ...profileFormData, lastName: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.lastName || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email
                        </label>
                        <p className="text-gray-900">{user?.email || 'Not set'}</p>
                        <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Phone Number
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="tel"
                            value={profileFormData.phone}
                            onChange={(e) => setProfileFormData({ ...profileFormData, phone: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.phone || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Date of Birth
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="date"
                            value={profileFormData.dateOfBirth}
                            onChange={(e) => setProfileFormData({ ...profileFormData, dateOfBirth: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-gray-900">
                            {user?.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString() : 'Not set'}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Gender
                        </label>
                        {isEditingProfile ? (
                          <select
                            value={profileFormData.gender}
                            onChange={(e) => setProfileFormData({ ...profileFormData, gender: e.target.value as 'male' | 'female' | 'other' })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        ) : (
                          <p className="text-gray-900 capitalize">{user?.gender || 'Not set'}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Address Section */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h4 className="text-md font-medium text-gray-900 mb-4">Address <span className="text-red-500">*</span></h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Street Address <span className="text-red-500">*</span>
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.street || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, street: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="Street address"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.address?.street || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          City <span className="text-red-500">*</span>
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.city || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, city: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="City"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.address?.city || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          State <span className="text-red-500">*</span>
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.state || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, state: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="State"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.address?.state || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          ZIP Code <span className="text-red-500">*</span>
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.zipCode || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, zipCode: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="ZIP Code"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.address?.zipCode || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Country
                        </label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.address.country}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, country: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="Country"
                          />
                        ) : (
                          <p className="text-gray-900">{user?.address?.country || 'Not set'}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {isEditingProfile && (
                    <div className="flex justify-end space-x-3">
                      <button
                        onClick={handleCancelEdit}
                        className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleProfileUpdate}
                        className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                      >
                        Save Changes
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Health Record Modal */}
      {isRecordModalOpen && (
        <HealthRecordModal
          record={editingRecord}
          onClose={() => {
            setIsRecordModalOpen(false);
            setEditingRecord(null);
          }}
          onSave={() => {
            setIsRecordModalOpen(false);
            setEditingRecord(null);
            fetchHealthRecords();
          }}
        />
      )}

      {/* Family Member Modal */}
      {isFamilyModalOpen && (
        <FamilyMemberModal
          member={editingFamilyMember}
          onClose={() => {
            setIsFamilyModalOpen(false);
            setEditingFamilyMember(null);
          }}
          onSave={() => {
            setIsFamilyModalOpen(false);
            setEditingFamilyMember(null);
            fetchFamilyMembers();
          }}
        />
      )}

      {/* Profile Completion Modal - Non-dismissible */}
      {showProfileCompletionModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div 
            className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-gray-900">Complete Your Profile</h2>
                <p className="text-sm text-gray-600 mt-1">Address is required to continue using the platform</p>
              </div>
              <div className="mb-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
                  <p className="text-sm text-yellow-800">
                    <strong>Profile Incomplete:</strong> Please complete your address information to continue using all features of the platform.
                  </p>
                </div>
              </div>

              {/* Address Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Street Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={profileFormData.address.street || ''}
                    onChange={(e) => setProfileFormData({
                      ...profileFormData,
                      address: { ...profileFormData.address, street: e.target.value }
                    })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Street address"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={profileFormData.address.city || ''}
                      onChange={(e) => setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, city: e.target.value }
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      State <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={profileFormData.address.state || ''}
                      onChange={(e) => setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, state: e.target.value }
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="State"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Zip Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={profileFormData.address.zipCode || ''}
                      onChange={(e) => setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, zipCode: e.target.value }
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="Zip Code"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={profileFormData.address.country || 'India'}
                      onChange={(e) => setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, country: e.target.value }
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="Country"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={async () => {
                    // Validate address
                    if (!profileFormData.address?.street?.trim() || 
                        !profileFormData.address?.city?.trim() || 
                        !profileFormData.address?.state?.trim() || 
                        !profileFormData.address?.zipCode?.trim()) {
                      toast.show('Please fill in all required address fields', 'error');
                      return;
                    }
                    // Update profile
                    await handleProfileUpdate();
                  }}
                  className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-medium"
                >
                  Complete Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Health Record Modal Component
const HealthRecordModal: React.FC<{
  record: HealthRecord | null;
  onClose: () => void;
  onSave: () => void;
}> = ({ record, onClose, onSave }) => {
  const toast = useToastStore();
  const [formData, setFormData] = useState({
    type: record?.type || 'checkup',
    title: record?.title || '',
    date: record?.date ? new Date(record.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    doctor: record?.doctor || '',
    description: record?.description || '',
    notes: record?.notes || ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (record) {
        await healthRecordService.update(record._id, formData);
        toast.show('Health record updated successfully', 'success');
      } else {
        await healthRecordService.create(formData);
        toast.show('Health record added successfully', 'success');
      }
      onSave();
    } catch (error: any) {
      toast.show(error?.response?.data?.message || 'Failed to save health record', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            {record ? 'Edit Health Record' : 'Add Health Record'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as 'checkup' | 'test_result' | 'vaccination' | 'surgery' | 'medication' | 'allergy' | 'other' })}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="checkup">Checkup</option>
                <option value="test_result">Test Result</option>
                <option value="vaccination">Vaccination</option>
                <option value="surgery">Surgery</option>
                <option value="medication">Medication</option>
                <option value="allergy">Allergy</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Annual Health Checkup"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Doctor Name
            </label>
            <input
              type="text"
              value={formData.doctor}
              onChange={(e) => setFormData({ ...formData, doctor: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Dr. Name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={4}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Enter description..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Additional notes..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : record ? 'Update' : 'Add'} Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Family Member Modal Component
const FamilyMemberModal: React.FC<{
  member: FamilyMember | null;
  onClose: () => void;
  onSave: () => void;
}> = ({ member, onClose, onSave }) => {
  const toast = useToastStore();
  const [formData, setFormData] = useState({
    firstName: member?.firstName || '',
    lastName: member?.lastName || '',
    relationship: member?.relationship || 'spouse',
    dateOfBirth: member?.dateOfBirth ? new Date(member.dateOfBirth).toISOString().split('T')[0] : '',
    gender: member?.gender || 'male',
    phone: member?.phone || '',
    email: member?.email || '',
    bloodGroup: member?.bloodGroup || 'Unknown',
    allergies: member?.allergies?.join(', ') || '',
    medicalHistory: member?.medicalHistory?.join(', ') || '',
    emergencyContact: member?.emergencyContact || false
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...formData,
        allergies: formData.allergies ? formData.allergies.split(',').map(a => a.trim()).filter(a => a) : [],
        medicalHistory: formData.medicalHistory ? formData.medicalHistory.split(',').map(m => m.trim()).filter(m => m) : []
      };
      if (member) {
        await familyMemberService.update(member._id, payload);
        toast.show('Family member updated successfully', 'success');
      } else {
        await familyMemberService.create(payload);
        toast.show('Family member added successfully', 'success');
      }
      onSave();
    } catch (error: any) {
      toast.show(error?.response?.data?.message || 'Failed to save family member', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            {member ? 'Edit Family Member' : 'Add Family Member'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Relationship <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.relationship}
                onChange={(e) => setFormData({ ...formData, relationship: e.target.value as any })}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="spouse">Spouse</option>
                <option value="child">Child</option>
                <option value="parent">Parent</option>
                <option value="sibling">Sibling</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                required
                max={new Date().toISOString().split('T')[0]}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Blood Group
              </label>
              <select
                value={formData.bloodGroup}
                onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value as 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown' })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="Unknown">Unknown</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Allergies (comma-separated)
            </label>
            <input
              type="text"
              value={formData.allergies}
              onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Peanuts, Shellfish"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Medical History (comma-separated)
            </label>
            <input
              type="text"
              value={formData.medicalHistory}
              onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Diabetes, Hypertension"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="emergencyContact"
              checked={formData.emergencyContact}
              onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.checked })}
              className="mr-2"
            />
            <label htmlFor="emergencyContact" className="text-sm text-gray-700">
              Set as Emergency Contact
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : member ? 'Update' : 'Add'} Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PatientDashboard;
