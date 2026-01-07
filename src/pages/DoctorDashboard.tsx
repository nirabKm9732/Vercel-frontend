import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion } from 'framer-motion';
import { 
  CalendarDaysIcon, 
  UsersIcon, 
  ClockIcon,
  CurrencyRupeeIcon,
  ChartBarIcon,
  DocumentTextIcon,
  VideoCameraIcon,
  PlusIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  UserCircleIcon,
  CameraIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import appointmentService from '../services/appointmentService';
import prescriptionService from '../services/prescriptionService';
import userService from '../services/userService';
import doctorEarningsService from '../services/doctorEarningsService';
import useToastStore from '../store/toastStore';
import LogoutButton from '../components/LogoutButton';

interface Appointment {
  _id: string;
  patient: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    profileImage?: string;
  };
  appointmentDate: string;
  timeSlot: string;
  consultationType: 'video' | 'in_person';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  symptoms: string;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  payment: {
    totalAmount: number;
    advancePaymentStatus: string;
    finalPaymentStatus: string;
  };
  prescription?: string;
}

interface DashboardStats {
  todayAppointments: number;
  totalPatients: number;
  completedAppointments: number;
  monthlyEarnings: number;
  pendingAppointments: number;
  avgRating: number;
}

interface RecentActivity {
  id: string;
  type: 'completed_consultation' | 'prescription' | 'new_patient';
  message: string;
  timestamp: Date;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

const DoctorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isAddSlotOpen, setIsAddSlotOpen] = useState(false);
  const [newSlotStart, setNewSlotStart] = useState('09:00');
  const [newSlotEnd, setNewSlotEnd] = useState('09:30');
  const [stats, setStats] = useState<DashboardStats>({
    todayAppointments: 0,
    totalPatients: 0,
    completedAppointments: 0,
    monthlyEarnings: 0,
    pendingAppointments: 0,
    avgRating: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [earningsSummary, setEarningsSummary] = useState<any>(null);
  const [earningsLoading, setEarningsLoading] = useState(false);
  const [showProfileCompletionModal, setShowProfileCompletionModal] = useState(false);
  const [profileFormData, setProfileFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    specialization: user?.specialization || '',
    qualification: user?.qualification || '',
    experience: user?.experience || 0,
    consultationFee: user?.consultationFee || 0,
    address: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      zipCode: user?.address?.zipCode || '',
      country: user?.address?.country || 'India'
    }
  });
  const toast = useToastStore();
  const { setUser } = useAuthStore();
  const doctorRating = stats.avgRating ?? user?.ratingAverage ?? 0;
  const doctorRatingCount = user?.ratingCount ?? 0;

  useEffect(() => {
    fetchDashboardData();
    fetchAppointments();
  }, [selectedDate]);

  useEffect(() => {
    fetchRecentActivities();
  }, []);

  useEffect(() => {
    if (activeTab === 'patients') {
      fetchPatients();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'earnings') {
      fetchEarnings();
    }
  }, [activeTab]);

  useEffect(() => {
    if (user) {
      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        specialization: user.specialization || '',
        qualification: user.qualification || '',
        experience: user.experience || 0,
        consultationFee: user.consultationFee || 0,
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

  const isSameMonth = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  };

  const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return 'just now';
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
      return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
    }
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) {
      return `${diffInWeeks} ${diffInWeeks === 1 ? 'week' : 'weeks'} ago`;
    }
    
    const diffInMonths = Math.floor(diffInDays / 30);
    return `${diffInMonths} ${diffInMonths === 1 ? 'month' : 'months'} ago`;
  };

  const fetchRecentActivities = async () => {
    try {
      // Fetch recent completed appointments and prescriptions
      const [appointmentsRes, prescriptionsRes] = await Promise.all([
        appointmentService.getMine({ limit: 20 }),
        prescriptionService.listMine({ limit: 20 })
      ]);

      const allAppointments = appointmentsRes.data?.appointments || [];
      const allPrescriptions = prescriptionsRes.data?.prescriptions || [];

      const activities: RecentActivity[] = [];

      // Get completed appointments from the last 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const completedAppointments = allAppointments
        .filter((apt: any) => {
          if (apt.status !== 'completed') return false;
          const aptDate = new Date(apt.updatedAt || apt.appointmentDate);
          return aptDate >= sevenDaysAgo;
        })
        .map((apt: any) => ({
          id: `apt_${apt._id}`,
          type: 'completed_consultation' as const,
          message: `Completed consultation with ${apt.patient?.firstName || 'Patient'} ${apt.patient?.lastName || ''}`.trim(),
          timestamp: new Date(apt.updatedAt || apt.appointmentDate),
          icon: CheckCircleIcon,
          iconColor: 'text-green-500'
        }));

      // Get recent prescriptions from the last 7 days
      const recentPrescriptions = allPrescriptions
        .filter((pres: any) => {
          const presDate = new Date(pres.createdAt || pres.updatedAt);
          return presDate >= sevenDaysAgo;
        })
        .map((pres: any) => ({
          id: `pres_${pres._id}`,
          type: 'prescription' as const,
          message: `Generated prescription for ${pres.patient?.firstName || 'Patient'} ${pres.patient?.lastName || ''}`.trim(),
          timestamp: new Date(pres.createdAt || pres.updatedAt),
          icon: DocumentTextIcon,
          iconColor: 'text-blue-500'
        }));

      // Identify new patients (patients whose first appointment with this doctor was in the last 7 days)
      const patientFirstAppointment = new Map<string, Date>();
      allAppointments.forEach((apt: any) => {
        const patientId = typeof apt.patient === 'string' ? apt.patient : (apt.patient?._id || apt.patient?.id);
        if (!patientId) return;
        
        const aptDate = new Date(apt.createdAt || apt.appointmentDate);
        const existing = patientFirstAppointment.get(patientId);
        
        if (!existing || aptDate < existing) {
          patientFirstAppointment.set(patientId, aptDate);
        }
      });

      const newPatients = Array.from(patientFirstAppointment.entries())
        .filter(([_, firstDate]) => firstDate >= sevenDaysAgo)
        .map(([patientId, firstDate]) => {
          // Find the appointment to get patient name
          const apt = allAppointments.find((a: any) => {
            const pid = typeof a.patient === 'string' ? a.patient : (a.patient?._id || a.patient?.id);
            return pid === patientId;
          });
          
          return {
            id: `patient_${patientId}`,
            type: 'new_patient' as const,
            message: `New patient registration: ${apt?.patient?.firstName || 'Patient'} ${apt?.patient?.lastName || ''}`.trim(),
            timestamp: firstDate,
            icon: UsersIcon,
            iconColor: 'text-purple-500'
          };
        });

      // Combine all activities and sort by timestamp (most recent first)
      const allActivities = [...completedAppointments, ...recentPrescriptions, ...newPatients]
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 5); // Show top 5 most recent

      setRecentActivities(allActivities);
    } catch (error) {
      console.error('Error fetching recent activities:', error);
      // Set empty array on error to avoid showing demo data
      setRecentActivities([]);
    }
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Pull a larger window of appointments and compute stats locally
      const res = await appointmentService.getMine({ limit: 1000 });
      const appts = res.data?.appointments || [];

      const todayISO = new Date().toISOString().slice(0, 10);
      const todayAppointments = appts.filter((a: any) => new Date(a.appointmentDate).toISOString().slice(0, 10) === todayISO).length;
      const completedAppointments = appts.filter((a: any) => a.status === 'completed').length;
      const pendingAppointments = appts.filter((a: any) => a.status === 'pending').length;

      const uniquePatients = new Set<string>();
      appts.forEach((a: any) => {
        const pid = typeof a.patient === 'string' ? a.patient : (a.patient?._id || a.patient?.id);
        if (pid) uniquePatients.add(pid);
      });

      const monthlyEarnings = appts
        .filter((a: any) => a.status === 'completed' && isSameMonth(a.appointmentDate))
        .reduce((sum: number, a: any) => sum + (a.payment?.totalAmount || 0), 0);

      const ratings = appts
        .filter((a: any) => a.feedback?.rating)
        .map((a: any) => a.feedback.rating);
      const avgRating = ratings.length > 0
        ? ratings.reduce((sum: number, r: number) => sum + r, 0) / ratings.length
        : (user?.ratingAverage ?? 0);

      setStats({
        todayAppointments,
        totalPatients: uniquePatients.size,
        completedAppointments,
        monthlyEarnings,
        pendingAppointments,
        avgRating,
      });
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      setPatientsLoading(true);
      const res = await appointmentService.getMine({ limit: 1000 });
      const appts = res.data?.appointments || [];

      // Group appointments by patient
      const patientMap = new Map<string, any>();
      appts.forEach((apt: any) => {
        const patientId = typeof apt.patient === 'string' ? apt.patient : (apt.patient?._id || apt.patient?.id);
        if (!patientId) return;

        if (!patientMap.has(patientId)) {
          const patient = typeof apt.patient === 'object' ? apt.patient : {};
          patientMap.set(patientId, {
            _id: patientId,
            firstName: patient.firstName || 'Unknown',
            lastName: patient.lastName || '',
            email: patient.email || '',
            phone: patient.phone || '',
            profileImage: patient.profileImage,
            totalAppointments: 0,
            completedAppointments: 0,
            lastAppointment: null,
            firstAppointment: null
          });
        }

        const patientData = patientMap.get(patientId)!;
        patientData.totalAppointments++;
        if (apt.status === 'completed') {
          patientData.completedAppointments++;
        }

        const aptDate = new Date(apt.appointmentDate);
        if (!patientData.lastAppointment || aptDate > new Date(patientData.lastAppointment)) {
          patientData.lastAppointment = apt.appointmentDate;
        }
        if (!patientData.firstAppointment || aptDate < new Date(patientData.firstAppointment)) {
          patientData.firstAppointment = apt.appointmentDate;
        }
      });

      const patientsList = Array.from(patientMap.values()).sort((a, b) => {
        const dateA = new Date(b.lastAppointment || 0).getTime();
        const dateB = new Date(a.lastAppointment || 0).getTime();
        return dateA - dateB;
      });

      setPatients(patientsList);
    } catch (error) {
      console.error('Error fetching patients:', error);
      toast.show('Failed to load patients', 'error');
    } finally {
      setPatientsLoading(false);
    }
  };

  const fetchEarnings = async () => {
    try {
      setEarningsLoading(true);
      const response = await doctorEarningsService.getSummary('month');
      if (response.success && response.data) {
        setEarningsSummary(response.data);
      }
    } catch (error: any) {
      console.error('Error fetching earnings:', error);
      toast.show(error?.response?.data?.message || 'Failed to load earnings', 'error');
    } finally {
      setEarningsLoading(false);
    }
  };

  const handleQuickAction = (action: 'availability' | 'templates' | 'analytics' | 'payments') => {
    switch (action) {
      case 'availability':
        navigate('/doctor/availability');
        break;
      case 'templates':
        navigate('/doctor/templates');
        break;
      case 'analytics':
        navigate('/doctor/analytics');
        break;
      case 'payments':
        navigate('/doctor/payments');
        break;
      default:
        break;
    }
  };

  const openAddSlotModal = () => {
    setNewSlotStart('09:00');
    setNewSlotEnd('09:30');
    setIsAddSlotOpen(true);
  };

  const handleAddSlot = () => {
    // Basic validation for time order
    if (!newSlotStart || !newSlotEnd || newSlotStart >= newSlotEnd) {
      toast.show('Please select a valid start and end time', 'error');
      return;
    }

    const newSlot: Appointment = {
      _id: `slot_${Date.now()}`,
      patient: {
        firstName: 'Open',
        lastName: 'Slot',
        email: '',
        phone: ''
      },
      appointmentDate: selectedDate,
      timeSlot: `${newSlotStart} - ${newSlotEnd}`,
      consultationType: 'in_person',
      status: 'pending',
      symptoms: '—',
      urgency: 'low',
      payment: {
        totalAmount: 0,
        advancePaymentStatus: 'pending',
        finalPaymentStatus: 'pending'
      }
    };

    setAppointments(prev => [newSlot, ...prev]);
    setIsAddSlotOpen(false);
    toast.show('New availability slot added for today', 'success');
  };

  const fetchAppointments = async () => {
    try {
      const res = await appointmentService.getMine({ limit: 50 });
      const list = (res.data?.appointments || [])
        .filter((a: any) => new Date(a.appointmentDate).toISOString().slice(0,10) === selectedDate)
        .map((a: any) => ({
          _id: a._id,
          patient: {
            firstName: a.patient?.firstName || 'Patient',
            lastName: a.patient?.lastName || '',
            email: a.patient?.email || '',
            phone: a.patient?.phone || '',
            profileImage: a.patient?.profileImage
          },
          appointmentDate: a.appointmentDate,
          timeSlot: `${a.timeSlot?.startTime} - ${a.timeSlot?.endTime}`,
          consultationType: a.consultationType,
          status: a.status,
          symptoms: a.symptoms,
          urgency: a.urgency,
          prescription: a.prescription?._id || a.prescription,
          payment: {
            totalAmount: a.payment?.totalAmount || 0,
            advancePaymentStatus: a.payment?.advancePaymentStatus || 'pending',
            finalPaymentStatus: a.payment?.finalPaymentStatus || 'pending'
          }
        }));
      setAppointments(list);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const handleAppointmentAction = async (appointmentId: string, action: 'confirm' | 'cancel' | 'complete') => {
    try {
      // Handle locally created placeholder slots (not persisted)
      if (appointmentId.startsWith('slot_')) {
        if (action === 'cancel') {
          setAppointments(prev => prev.filter(apt => !apt._id.startsWith('slot_') || apt._id !== appointmentId));
          toast.show('Open slot removed', 'success');
          return;
        }
        toast.show('This is a placeholder slot. Only "Cancel" (remove) is allowed.', 'info');
        return;
      }

      const status = action === 'confirm' ? 'confirmed' : action === 'complete' ? 'completed' : 'cancelled';
      await appointmentService.updateStatus(appointmentId, status);
      setAppointments(prev => prev.map(apt => apt._id === appointmentId ? { ...apt, status } : apt));
      toast.show(`Appointment ${status}`, 'success');
      
      // Refresh recent activities if appointment was completed
      if (action === 'complete') {
        fetchRecentActivities();
      }
    } catch (error) {
      console.error(`Error ${action} appointment:`, error);
      toast.show('Failed to update appointment', 'error');
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'emergency': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-green-600 bg-green-100';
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

  const filteredAppointments = appointments.filter((apt) => statusFilter === 'all' ? true : apt.status === statusFilter);

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.show('Please select an image file', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.show('Image size should be less than 10MB', 'error');
      return;
    }

    setUploadingImage(true);
    try {
      const res = await userService.uploadProfileImage(file);
      if (res.success && res.data) {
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
      e.target.value = '';
    }
  };

  const handleProfileUpdate = async () => {
    try {
      if (!profileFormData.firstName.trim() || !profileFormData.lastName.trim()) {
        toast.show('First name and last name are required', 'error');
        return;
      }

      if (!profileFormData.phone.trim()) {
        toast.show('Phone number is required', 'error');
        return;
      }

      if (!profileFormData.specialization.trim()) {
        toast.show('Specialization is required', 'error');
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
        specialization: profileFormData.specialization.trim(),
        qualification: profileFormData.qualification.trim(),
        experience: profileFormData.experience,
        consultationFee: profileFormData.consultationFee,
        address: profileFormData.address
      };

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
    if (user) {
      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        specialization: user.specialization || '',
        qualification: user.qualification || '',
        experience: user.experience || 0,
        consultationFee: user.consultationFee || 0,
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
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 sm:gap-0 py-4 sm:py-6">
            <div className="flex items-center space-x-3 sm:space-x-4">
              <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                {user?.profileImage ? (
                  <img
                    className="h-12 w-12 sm:h-16 sm:w-16 rounded-full"
                    src={user.profileImage}
                    alt=""
                  />
                ) : (
                  <UserCircleIcon className="h-6 w-6 sm:h-8 sm:w-8 text-primary-600" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 truncate">
                  Welcome, Dr. {user?.firstName} {user?.lastName}
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 truncate">
                  {user?.specialization} • {stats.totalPatients} Total Patients
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
              <div className="text-left sm:text-right">
                <p className="text-xs sm:text-sm text-gray-500">Monthly Earnings</p>
                <p className="text-lg sm:text-xl lg:text-2xl font-bold text-green-600">₹{stats.monthlyEarnings.toLocaleString()}</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs sm:text-sm text-gray-500">Rating</p>
                <p className="text-lg sm:text-xl lg:text-2xl font-bold text-yellow-600">★ {doctorRating.toFixed(1)}</p>
                <p className="text-xs text-gray-500">{doctorRatingCount} review{doctorRatingCount === 1 ? '' : 's'}</p>
              </div>
              <div className="flex-shrink-0">
                <LogoutButton />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border-l-4 border-blue-500 cursor-pointer hover:shadow-md"
            onClick={() => { setSelectedDate(new Date().toISOString().split('T')[0]); setStatusFilter('all'); setActiveTab('appointments'); }}
            title="View today's appointments"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CalendarDaysIcon className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
              </div>
              <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                <dl>
                  <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Today's Appointments</dt>
                  <dd className="text-2xl sm:text-3xl font-bold text-blue-600">{stats.todayAppointments}</dd>
                </dl>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border-l-4 border-green-500 cursor-pointer hover:shadow-md"
            onClick={() => setActiveTab('patients')}
            title="Go to patients"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <UsersIcon className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
              </div>
              <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                <dl>
                  <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Total Patients</dt>
                  <dd className="text-2xl sm:text-3xl font-bold text-green-600">{stats.totalPatients}</dd>
                </dl>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border-l-4 border-purple-500 cursor-pointer hover:shadow-md"
            onClick={() => { setStatusFilter('completed'); setActiveTab('appointments'); }}
            title="View completed appointments"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircleIcon className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
              </div>
              <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                <dl>
                  <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Completed</dt>
                  <dd className="text-2xl sm:text-3xl font-bold text-purple-600">{stats.completedAppointments}</dd>
                </dl>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border-l-4 border-yellow-500 cursor-pointer hover:shadow-md"
            onClick={() => { setStatusFilter('pending'); setActiveTab('appointments'); }}
            title="View pending appointments"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ClockIcon className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-600" />
              </div>
              <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                <dl>
                  <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Pending</dt>
                  <dd className="text-2xl sm:text-3xl font-bold text-yellow-600">{stats.pendingAppointments}</dd>
                </dl>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-4 sm:mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-2 sm:space-x-4 lg:space-x-6 px-3 sm:px-6 overflow-x-auto">
              {[
                { id: 'overview', name: 'Overview', icon: ChartBarIcon },
                { id: 'appointments', name: 'Appointments', icon: CalendarDaysIcon },
                { id: 'patients', name: 'Patients', icon: UsersIcon },
                { id: 'earnings', name: 'Earnings', icon: CurrencyRupeeIcon },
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
                  <span className="sm:hidden">{tab.name.substring(0, 4)}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-4 sm:p-6">
            {activeTab === 'appointments' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">Appointments</h3>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as any)}
                      className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      aria-label="Filter by status"
                    >
                      <option value="all">All</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <button onClick={openAddSlotModal} className="bg-primary-600 text-white px-3 sm:px-4 py-2 rounded-md hover:bg-primary-700 flex items-center justify-center space-x-2 text-sm sm:text-base">
                      <PlusIcon className="h-4 w-4" />
                      <span>Add Slot</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  {filteredAppointments.map((appointment) => (
                    <motion.div
                      key={appointment._id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                        <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                          <div className="flex-shrink-0">
                            {appointment.patient.profileImage ? (
                              <img
                                className="h-10 w-10 sm:h-12 sm:w-12 rounded-full"
                                src={appointment.patient.profileImage}
                                alt=""
                              />
                            ) : (
                              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-300 flex items-center justify-center">
                                <UsersIcon className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-base sm:text-lg font-medium text-gray-900 truncate">
                              {appointment.patient.firstName} {appointment.patient.lastName}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">{appointment.patient.email}</p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">{appointment.patient.phone}</p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-4">
                          <div className="text-left sm:text-right">
                            <p className="text-xs sm:text-sm font-medium text-gray-900">{appointment.timeSlot}</p>
                            <div className="flex items-center flex-wrap gap-1 sm:gap-2 mt-1">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getUrgencyColor(appointment.urgency)}`}>
                                {appointment.urgency.charAt(0).toUpperCase() + appointment.urgency.slice(1)}
                              </span>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                                {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center flex-wrap gap-2">
                            {appointment.consultationType === 'video' && (
                              <VideoCameraIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 flex-shrink-0" />
                            )}
                            {appointment.status === 'pending' && !appointment._id.startsWith('slot_') && (
                              <>
                                <button
                                  onClick={() => handleAppointmentAction(appointment._id, 'confirm')}
                                  className="text-green-600 hover:text-green-700 p-1"
                                  title="Confirm"
                                >
                                  <CheckCircleIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                                </button>
                                <button
                                  onClick={() => handleAppointmentAction(appointment._id, 'cancel')}
                                  className="text-red-600 hover:text-red-700 p-1"
                                  title="Cancel"
                                >
                                  <XCircleIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                                </button>
                              </>
                            )}
                            {appointment.status === 'confirmed' && !appointment._id.startsWith('slot_') && (
                              <button
                                onClick={() => {
                                  if (appointment.consultationType === 'video') {
                                    if (appointment.payment?.finalPaymentStatus !== 'paid') {
                                      toast.show('Remaining payment is pending. Ask the patient to complete payment before starting the call.', 'warning');
                                      return;
                                    }
                                    navigate(`/video/${appointment._id}`);
                                  } else {
                                    handleAppointmentAction(appointment._id, 'complete');
                                  }
                                }}
                                className="bg-blue-600 text-white px-2 sm:px-3 py-1 rounded-md hover:bg-blue-700 text-xs sm:text-sm whitespace-nowrap"
                              >
                                <span className="hidden sm:inline">{appointment.consultationType === 'video' ? 'Start Video Call' : 'Start Consultation'}</span>
                                <span className="sm:hidden">{appointment.consultationType === 'video' ? 'Start Call' : 'Start'}</span>
                              </button>
                            )}
                            {appointment.status === 'completed' && appointment.prescription && !appointment._id.startsWith('slot_') && (
                              <button
                                onClick={() => navigate(`/prescriptions/edit/${appointment.prescription}`)}
                                className="bg-green-600 text-white px-2 sm:px-3 py-1 rounded-md hover:bg-green-700 text-xs sm:text-sm whitespace-nowrap"
                                title="Edit Prescription"
                              >
                                <span className="hidden sm:inline">Edit Prescription</span>
                                <span className="sm:hidden">Edit</span>
                              </button>
                            )}
                            {appointment._id.startsWith('slot_') && (
                              <button
                                onClick={() => handleAppointmentAction(appointment._id, 'cancel')}
                                className="text-red-600 hover:text-red-700 p-1"
                                title="Remove Slot"
                              >
                                <XCircleIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                              </button>
                            )}
                            <button onClick={() => toast.show(`Viewing details for ${appointment.patient.firstName} ${appointment.patient.lastName}`, 'info')} className="text-gray-400 hover:text-gray-600 p-1" title="View Details">
                              <EyeIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                            </button>
                          </div>
                        </div>
                      </div>
                      {appointment.symptoms && (
                        <div className="mt-3 px-4 py-2 bg-gray-50 rounded-md">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Symptoms:</span> {appointment.symptoms}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {isAddSlotOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4">
                <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-4 sm:p-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Add Availability Slot (Today)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
                    <div>
                      <label className="block text-xs sm:text-sm text-gray-600 mb-1">Start</label>
                      <input
                        type="time"
                        value={newSlotStart}
                        onChange={(e) => setNewSlotStart(e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm text-gray-600 mb-1">End</label>
                      <input
                        type="time"
                        value={newSlotEnd}
                        onChange={(e) => setNewSlotEnd(e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 sm:space-x-3">
                    <button onClick={() => setIsAddSlotOpen(false)} className="w-full sm:w-auto px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm sm:text-base">Cancel</button>
                    <button onClick={handleAddSlot} className="w-full sm:w-auto px-4 py-2 rounded-md bg-primary-600 text-white hover:bg-primary-700 text-sm sm:text-base">Add Slot</button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Recent Activity</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {recentActivities.length > 0 ? (
                      recentActivities.map((activity) => {
                        const IconComponent = activity.icon;
                        return (
                          <div key={activity.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-0 text-xs sm:text-sm">
                            <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                              <IconComponent className={`h-4 w-4 sm:h-5 sm:w-5 ${activity.iconColor} flex-shrink-0`} />
                              <span className="truncate">{activity.message}</span>
                            </div>
                            <span className="text-gray-500 ml-0 sm:ml-3 flex-shrink-0 text-xs">{formatTimeAgo(activity.timestamp)}</span>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-xs sm:text-sm text-gray-500 py-4">
                        No recent activity to display
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Quick Actions</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                    <button onClick={() => handleQuickAction('availability')} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left">
                      <CalendarDaysIcon className="h-5 w-5 sm:h-6 sm:w-6 text-blue-500 mb-2" />
                      <p className="font-medium text-sm sm:text-base">Set Availability</p>
                      <p className="text-xs sm:text-sm text-gray-500">Manage your schedule</p>
                    </button>
                    <button onClick={() => handleQuickAction('templates')} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left">
                      <DocumentTextIcon className="h-5 w-5 sm:h-6 sm:w-6 text-green-500 mb-2" />
                      <p className="font-medium text-sm sm:text-base">Templates</p>
                      <p className="text-xs sm:text-sm text-gray-500">Prescription templates</p>
                    </button>
                    <button onClick={() => handleQuickAction('analytics')} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left">
                      <ChartBarIcon className="h-5 w-5 sm:h-6 sm:w-6 text-purple-500 mb-2" />
                      <p className="font-medium text-sm sm:text-base">Analytics</p>
                      <p className="text-xs sm:text-sm text-gray-500">View detailed reports</p>
                    </button>
                    <button onClick={() => handleQuickAction('payments')} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left">
                      <CurrencyRupeeIcon className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-500 mb-2" />
                      <p className="font-medium text-sm sm:text-base">Payments</p>
                      <p className="text-xs sm:text-sm text-gray-500">View earnings</p>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'patients' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">My Patients</h3>
                  <div className="text-xs sm:text-sm text-gray-600">
                    Total: {patients.length} patients
                  </div>
                </div>

                {patientsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                  </div>
                ) : patients.length === 0 ? (
                  <div className="text-center py-12">
                    <UsersIcon className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-sm sm:text-base text-gray-600">No patients found</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {patients.map((patient) => (
                      <motion.div
                        key={patient._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center space-x-3 sm:space-x-4 mb-3 sm:mb-4">
                          {patient.profileImage ? (
                            <img
                              className="h-10 w-10 sm:h-12 sm:w-12 rounded-full object-cover flex-shrink-0"
                              src={patient.profileImage}
                              alt={`${patient.firstName} ${patient.lastName}`}
                            />
                          ) : (
                            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                              <UsersIcon className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-base sm:text-lg font-medium text-gray-900 truncate">
                              {patient.firstName} {patient.lastName}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">{patient.email}</p>
                          </div>
                        </div>
                        <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                          {patient.phone && (
                            <div className="flex items-center text-gray-600">
                              <span className="font-medium mr-2">Phone:</span>
                              <span className="truncate">{patient.phone}</span>
                            </div>
                          )}
                          <div className="flex items-center text-gray-600">
                            <span className="font-medium mr-2">Total Visits:</span>
                            <span>{patient.totalAppointments}</span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <span className="font-medium mr-2">Completed:</span>
                            <span>{patient.completedAppointments}</span>
                          </div>
                          {patient.lastAppointment && (
                            <div className="flex items-center text-gray-600">
                              <span className="font-medium mr-2">Last Visit:</span>
                              <span>{new Date(patient.lastAppointment).toLocaleDateString()}</span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setStatusFilter('all');
                            setActiveTab('appointments');
                            // Could filter appointments by patient here
                          }}
                          className="mt-3 sm:mt-4 w-full text-xs sm:text-sm text-primary-600 hover:text-primary-700 font-medium py-2"
                        >
                          View Appointments →
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'earnings' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">Earnings Overview</h3>
                  <button
                    onClick={() => navigate('/doctor/payments')}
                    className="text-xs sm:text-sm text-primary-600 hover:text-primary-700 font-medium"
                  >
                    View Full Details →
                  </button>
                </div>

                {earningsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                  </div>
                ) : earningsSummary ? (
                  <div className="space-y-4 sm:space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Total Earnings</p>
                            <p className="text-xl sm:text-2xl font-semibold text-gray-900 mt-1 sm:mt-2 truncate">
                              ₹{earningsSummary.summary.totalEarnings.toLocaleString()}
                            </p>
                          </div>
                          <div className="p-2 sm:p-3 bg-green-100 rounded-full flex-shrink-0 ml-2">
                            <CurrencyRupeeIcon className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Pending Earnings</p>
                            <p className="text-xl sm:text-2xl font-semibold text-gray-900 mt-1 sm:mt-2 truncate">
                              ₹{earningsSummary.summary.pendingEarnings.toLocaleString()}
                            </p>
                          </div>
                          <div className="p-2 sm:p-3 bg-yellow-100 rounded-full flex-shrink-0 ml-2">
                            <ClockIcon className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600" />
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Completed</p>
                            <p className="text-xl sm:text-2xl font-semibold text-gray-900 mt-1 sm:mt-2">
                              {earningsSummary.summary.totalAppointments}
                            </p>
                          </div>
                          <div className="p-2 sm:p-3 bg-blue-100 rounded-full flex-shrink-0 ml-2">
                            <CheckCircleIcon className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Pending Payments</p>
                            <p className="text-xl sm:text-2xl font-semibold text-gray-900 mt-1 sm:mt-2">
                              {earningsSummary.summary.totalPending}
                            </p>
                          </div>
                          <div className="p-2 sm:p-3 bg-orange-100 rounded-full flex-shrink-0 ml-2">
                            <CalendarDaysIcon className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Recent Payments */}
                    {earningsSummary.recentPayments && earningsSummary.recentPayments.length > 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                          <h4 className="text-sm sm:text-md font-medium text-gray-900">Recent Payments</h4>
                        </div>
                        <div className="divide-y divide-gray-200">
                          {earningsSummary.recentPayments.slice(0, 5).map((payment: any) => (
                            <div key={payment.id} className="px-4 sm:px-6 py-3 sm:py-4 hover:bg-gray-50">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                                    {payment.patientName}
                                  </p>
                                  <p className="text-xs sm:text-sm text-gray-500">
                                    {new Date(payment.appointmentDate).toLocaleDateString()}
                                  </p>
                                </div>
                                <div className="text-left sm:text-right flex-shrink-0">
                                  <p className="text-xs sm:text-sm font-semibold text-gray-900">
                                    ₹{payment.amount.toLocaleString()}
                                  </p>
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-1 ${
                                    payment.paymentStatus === 'paid'
                                      ? 'bg-green-100 text-green-800'
                                      : 'bg-yellow-100 text-yellow-800'
                                  }`}>
                                    {payment.paymentStatus}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <CurrencyRupeeIcon className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-sm sm:text-base text-gray-600">No earnings data available</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'account' && (
              <div className="max-w-4xl">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">Account Settings</h3>
                  {!isEditingProfile && (
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="flex items-center justify-center sm:justify-start space-x-2 text-primary-600 hover:text-primary-700 text-sm sm:text-base"
                    >
                      <PencilIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </div>

                <div className="space-y-4 sm:space-y-6">
                  {/* Profile Picture Section */}
                  <div className="bg-gray-50 rounded-lg p-4 sm:p-6">
                    <h4 className="text-sm sm:text-md font-medium text-gray-900 mb-3 sm:mb-4">Profile Picture</h4>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                      <div className="relative flex-shrink-0 self-center sm:self-auto">
                        {user?.profileImage ? (
                          <img
                            src={user.profileImage}
                            alt="Profile"
                            className="h-24 w-24 sm:h-32 sm:w-32 rounded-full object-cover border-4 border-white shadow-md"
                          />
                        ) : (
                          <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-full bg-primary-100 flex items-center justify-center border-4 border-white shadow-md">
                            <UserCircleIcon className="h-12 w-12 sm:h-16 sm:w-16 text-primary-600" />
                          </div>
                        )}
                        <label
                          htmlFor="doctor-profile-image-upload"
                          className="absolute bottom-0 right-0 bg-primary-600 text-white p-1.5 sm:p-2 rounded-full cursor-pointer hover:bg-primary-700 shadow-lg"
                          title="Upload profile picture"
                        >
                          <CameraIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                          <input
                            id="doctor-profile-image-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleProfileImageUpload}
                            disabled={uploadingImage}
                          />
                        </label>
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <p className="text-xs sm:text-sm text-gray-600 mb-2">
                          Upload a profile picture to personalize your account
                        </p>
                        <p className="text-xs text-gray-500">
                          JPG, PNG or WEBP. Max size 10MB
                        </p>
                        {uploadingImage && (
                          <p className="text-xs sm:text-sm text-primary-600 mt-2">Uploading...</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Personal Information */}
                  <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                    <h4 className="text-sm sm:text-md font-medium text-gray-900 mb-3 sm:mb-4">Personal Information</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">First Name</label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.firstName}
                            onChange={(e) => setProfileFormData({ ...profileFormData, firstName: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.firstName || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Last Name</label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.lastName}
                            onChange={(e) => setProfileFormData({ ...profileFormData, lastName: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.lastName || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Email</label>
                        <p className="text-sm sm:text-base text-gray-900">{user?.email || 'Not set'}</p>
                        <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                        {isEditingProfile ? (
                          <input
                            type="tel"
                            value={profileFormData.phone}
                            onChange={(e) => setProfileFormData({ ...profileFormData, phone: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.phone || 'Not set'}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Professional Information */}
                  <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                    <h4 className="text-sm sm:text-md font-medium text-gray-900 mb-3 sm:mb-4">Professional Information</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Specialization *</label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.specialization}
                            onChange={(e) => setProfileFormData({ ...profileFormData, specialization: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="e.g., Cardiology, Neurology"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.specialization || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Qualification</label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.qualification}
                            onChange={(e) => setProfileFormData({ ...profileFormData, qualification: e.target.value })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="e.g., MBBS, MD"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.qualification || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Experience (Years)</label>
                        {isEditingProfile ? (
                          <input
                            type="number"
                            min="0"
                            value={profileFormData.experience}
                            onChange={(e) => setProfileFormData({ ...profileFormData, experience: parseInt(e.target.value) || 0 })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.experience || 0} years</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Consultation Fee (₹)</label>
                        {isEditingProfile ? (
                          <input
                            type="number"
                            min="0"
                            value={profileFormData.consultationFee}
                            onChange={(e) => setProfileFormData({ ...profileFormData, consultationFee: parseInt(e.target.value) || 0 })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">₹{user?.consultationFee || 0}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Address Section */}
                  <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                    <h4 className="text-sm sm:text-md font-medium text-gray-900 mb-3 sm:mb-4">Address <span className="text-red-500">*</span></h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Street Address <span className="text-red-500">*</span></label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.street || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, street: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="Street address"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.address?.street || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">City <span className="text-red-500">*</span></label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.city || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, city: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="City"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.address?.city || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">State <span className="text-red-500">*</span></label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.state || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, state: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="State"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.address?.state || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">ZIP Code <span className="text-red-500">*</span></label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            required
                            value={profileFormData.address.zipCode || ''}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, zipCode: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="ZIP Code"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.address?.zipCode || 'Not set'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Country</label>
                        {isEditingProfile ? (
                          <input
                            type="text"
                            value={profileFormData.address.country}
                            onChange={(e) => setProfileFormData({
                              ...profileFormData,
                              address: { ...profileFormData.address, country: e.target.value }
                            })}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="Country"
                          />
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900">{user?.address?.country || 'Not set'}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {isEditingProfile && (
                    <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 sm:space-x-3">
                      <button
                        onClick={handleCancelEdit}
                        className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 text-sm sm:text-base"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleProfileUpdate}
                        className="w-full sm:w-auto px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-sm sm:text-base"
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
            <div className="p-4 sm:p-6">
              <div className="mb-3 sm:mb-4">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Complete Your Profile</h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">Address is required to continue using the platform</p>
              </div>
              <div className="mb-3 sm:mb-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 sm:p-4 mb-3 sm:mb-4">
                  <p className="text-xs sm:text-sm text-yellow-800">
                    <strong>Profile Incomplete:</strong> Please complete your address information to continue using all features of the platform.
                  </p>
                </div>
              </div>

              {/* Address Form */}
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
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
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Street address"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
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
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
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
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="State"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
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
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="Zip Code"
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={profileFormData.address.country || 'India'}
                      onChange={(e) => setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, country: e.target.value }
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="Country"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 sm:mt-6 flex justify-end">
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
                  className="w-full sm:w-auto px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-medium text-sm sm:text-base"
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

export default DoctorDashboard;
