import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { hospitalService } from '../services/hospitalService';
import userService from '../services/userService';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import LogoutButton from '../components/LogoutButton';
import { UserCircleIcon, CameraIcon, PencilIcon } from '@heroicons/react/24/outline';

interface BedData {
  type: string;
  total: number;
  available: number;
}

interface DepartmentData {
  name: string;
  doctors: number;
  patients: number;
}

interface DashboardApiResponse {
  success: boolean;
  data: {
    hospital: {
      name: string;
      totalBeds: number;
      availableBeds: number;
      bedTypes: Array<{
        type: string;
        total: number;
        available: number;
      }>;
    };
    departments: Array<{
      name: string;
      doctors: number;
      patients: number;
    }>;
    admissions: Array<{
      id: string;
      patientName: string;
      date: string;
      department: string;
      status: string;
    }>;
  };
}

const HospitalDashboard: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'account'>('dashboard');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [profileFormData, setProfileFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    hospitalName: user?.hospitalName || '',
    hospitalType: user?.hospitalType || 'general' as 'general' | 'specialty' | 'emergency' | 'multispecialty',
    departments: user?.departments || [],
    totalBeds: user?.totalBeds || 0,
    availableBeds: user?.availableBeds || 0,
    address: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      zipCode: user?.address?.zipCode || '',
      country: user?.address?.country || 'India'
    }
  });
  
  // Initialize with sample data, will be replaced with API data
  const [bedData, setBedData] = useState<BedData[]>([
    { type: 'General', total: 100, available: 45 },
    { type: 'ICU', total: 20, available: 5 },
    { type: 'Emergency', total: 30, available: 12 },
    { type: 'Pediatric', total: 25, available: 10 },
    { type: 'Maternity', total: 15, available: 8 },
  ]);

  const [departmentData, setDepartmentData] = useState<DepartmentData[]>([
    { name: 'Cardiology', doctors: 12, patients: 45 },
    { name: 'Neurology', doctors: 8, patients: 32 },
    { name: 'Orthopedics', doctors: 10, patients: 38 },
    { name: 'Pediatrics', doctors: 15, patients: 50 },
    { name: 'Oncology', doctors: 7, patients: 28 },
  ]);

  const [recentAdmissions, setRecentAdmissions] = useState([
    { id: 'ADM001', patientName: 'John Doe', date: '2023-06-15', department: 'Cardiology', status: 'Active' },
    { id: 'ADM002', patientName: 'Jane Smith', date: '2023-06-14', department: 'Neurology', status: 'Active' },
    { id: 'ADM003', patientName: 'Robert Johnson', date: '2023-06-13', department: 'Orthopedics', status: 'Discharged' },
    { id: 'ADM004', patientName: 'Emily Davis', date: '2023-06-12', department: 'Pediatrics', status: 'Active' },
    { id: 'ADM005', patientName: 'Michael Wilson', date: '2023-06-11', department: 'Oncology', status: 'Critical' },
  ]);
  
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const apiResponse = await hospitalService.getDashboard();
        const response = apiResponse as DashboardApiResponse;
        
        if (response.success && response.data) {
          // Update bed data
          if (response.data.hospital.bedTypes && response.data.hospital.bedTypes.length > 0) {
            setBedData(response.data.hospital.bedTypes);
          }
          
          // Update department data
          if (response.data.departments && response.data.departments.length > 0) {
            setDepartmentData(response.data.departments);
          }
          
          // Update recent admissions
          if (response.data.admissions && response.data.admissions.length > 0) {
            setRecentAdmissions(response.data.admissions);
          }
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        hospitalName: user.hospitalName || '',
        hospitalType: user.hospitalType || 'general',
        departments: user.departments || [],
        totalBeds: user.totalBeds || 0,
        availableBeds: user.availableBeds || 0,
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          zipCode: user.address?.zipCode || '',
          country: user.address?.country || 'India'
        }
      });
    }
  }, [user]);

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size should be less than 10MB');
      return;
    }

    setUploadingImage(true);
    try {
      const res = await userService.uploadProfileImage(file);
      if (res.success && res.data && user) {
        setUser({ ...user, profileImage: res.data.url });
        toast.success('Profile picture updated successfully');
      }
    } catch (error: any) {
      console.error('Error uploading profile image:', error);
      toast.error(error?.response?.data?.message || 'Failed to upload profile picture');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleProfileUpdate = async () => {
    try {
      if (!profileFormData.firstName.trim() || !profileFormData.lastName.trim()) {
        toast.error('First name and last name are required');
        return;
      }

      if (!profileFormData.phone.trim()) {
        toast.error('Phone number is required');
        return;
      }

      if (!profileFormData.hospitalName.trim()) {
        toast.error('Hospital name is required');
        return;
      }

      const updateData: any = {
        firstName: profileFormData.firstName.trim(),
        lastName: profileFormData.lastName.trim(),
        phone: profileFormData.phone.trim(),
        hospitalName: profileFormData.hospitalName.trim(),
        hospitalType: profileFormData.hospitalType,
        departments: profileFormData.departments,
        totalBeds: profileFormData.totalBeds,
        availableBeds: profileFormData.availableBeds,
        address: profileFormData.address
      };

      const res = await userService.updateProfile(updateData);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        setIsEditingProfile(false);
        toast.success('Profile updated successfully');
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error?.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleCancelEdit = () => {
    if (user) {
      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        hospitalName: user.hospitalName || '',
        hospitalType: user.hospitalType || 'general',
        departments: user.departments || [],
        totalBeds: user.totalBeds || 0,
        availableBeds: user.availableBeds || 0,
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

  const handleDepartmentChange = (index: number, value: string) => {
    const newDepartments = [...profileFormData.departments];
    newDepartments[index] = value;
    setProfileFormData({ ...profileFormData, departments: newDepartments });
  };

  const addDepartment = () => {
    setProfileFormData({
      ...profileFormData,
      departments: [...profileFormData.departments, '']
    });
  };

  const removeDepartment = (index: number) => {
    const newDepartments = profileFormData.departments.filter((_, i) => i !== index);
    setProfileFormData({ ...profileFormData, departments: newDepartments });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="py-4 sm:py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Hospital Dashboard
            </h1>
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              <div className="text-right flex-1 sm:flex-initial">
                <p className="text-xs sm:text-sm text-gray-500">Welcome,</p>
                <p className="text-base sm:text-lg font-medium text-gray-900 truncate">{user?.hospitalName || user?.firstName}</p>
              </div>
              <div className="flex-shrink-0">
                <LogoutButton />
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-4 sm:mt-6 border-b border-gray-200">
            <nav className="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`${
                  activeTab === 'dashboard'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-3 sm:py-4 px-1 sm:px-2 border-b-2 font-medium text-xs sm:text-sm flex-shrink-0`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('account')}
                className={`${
                  activeTab === 'account'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-3 sm:py-4 px-1 sm:px-2 border-b-2 font-medium text-xs sm:text-sm flex items-center space-x-1 sm:space-x-2 flex-shrink-0`}
              >
                <UserCircleIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                <span>Account</span>
              </button>
            </nav>
          </div>

          {activeTab === 'account' ? (
            <div className="mt-6 max-w-4xl">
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
                        htmlFor="hospital-profile-image-upload"
                        className="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700 shadow-lg"
                        title="Upload profile picture"
                      >
                        <CameraIcon className="h-5 w-5" />
                        <input
                          id="hospital-profile-image-upload"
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <p className="text-gray-900">{user?.email || 'Not set'}</p>
                      <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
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
                  </div>
                </div>

                {/* Hospital Information */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h4 className="text-md font-medium text-gray-900 mb-4">Hospital Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hospital Name *</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          value={profileFormData.hospitalName}
                          onChange={(e) => setProfileFormData({ ...profileFormData, hospitalName: e.target.value })}
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          placeholder="Hospital Name"
                        />
                      ) : (
                        <p className="text-gray-900">{user?.hospitalName || 'Not set'}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hospital Type *</label>
                      {isEditingProfile ? (
                        <select
                          value={profileFormData.hospitalType}
                          onChange={(e) => setProfileFormData({ ...profileFormData, hospitalType: e.target.value as any })}
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="general">General</option>
                          <option value="specialty">Specialty</option>
                          <option value="emergency">Emergency</option>
                          <option value="multispecialty">Multispecialty</option>
                        </select>
                      ) : (
                        <p className="text-gray-900 capitalize">{user?.hospitalType || 'Not set'}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Total Beds</label>
                      {isEditingProfile ? (
                        <input
                          type="number"
                          min="0"
                          value={profileFormData.totalBeds}
                          onChange={(e) => setProfileFormData({ ...profileFormData, totalBeds: parseInt(e.target.value) || 0 })}
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      ) : (
                        <p className="text-gray-900">{user?.totalBeds || 0}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Available Beds</label>
                      {isEditingProfile ? (
                        <input
                          type="number"
                          min="0"
                          value={profileFormData.availableBeds}
                          onChange={(e) => setProfileFormData({ ...profileFormData, availableBeds: parseInt(e.target.value) || 0 })}
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      ) : (
                        <p className="text-gray-900">{user?.availableBeds || 0}</p>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Departments</label>
                      {isEditingProfile ? (
                        <div className="space-y-2">
                          {profileFormData.departments.map((dept, index) => (
                            <div key={index} className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={dept}
                                onChange={(e) => handleDepartmentChange(index, e.target.value)}
                                className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                                placeholder="Department name"
                              />
                              <button
                                onClick={() => removeDepartment(index)}
                                className="px-3 py-2 text-red-600 hover:text-red-700"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                          <button
                            onClick={addDepartment}
                            className="text-primary-600 hover:text-primary-700 text-sm"
                          >
                            + Add Department
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {user?.departments && user.departments.length > 0 ? (
                            user.departments.map((dept, index) => (
                              <span key={index} className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
                                {dept}
                              </span>
                            ))
                          ) : (
                            <p className="text-gray-500">No departments added</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Address Section */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h4 className="text-md font-medium text-gray-900 mb-4">Address</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          value={profileFormData.address.street}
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          value={profileFormData.address.city}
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          value={profileFormData.address.state}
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          value={profileFormData.address.zipCode}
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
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
          ) : loading ? (
             <div className="flex justify-center items-center h-64">
               <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
               <p className="ml-3 text-gray-600">Loading dashboard data...</p>
             </div>
           ) : (
             <>
               {/* Stats Overview */}
               <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-primary-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 4v12l-4-2-4 2V4M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Beds</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {bedData.reduce((acc, bed) => acc + bed.total, 0)}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Available Beds</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {bedData.reduce((acc, bed) => acc + bed.available, 0)}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Doctors</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {departmentData.reduce((acc, dept) => acc + dept.doctors, 0)}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-yellow-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Current Patients</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {departmentData.reduce((acc, dept) => acc + dept.patients, 0)}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bed Availability */}
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900">Bed Availability</h2>
            <div className="mt-4 flex flex-col">
              <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                  <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Bed Type
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Total
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Available
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Occupancy
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {bedData.map((bed, index) => (
                          <tr key={index}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {bed.type}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {bed.total}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {bed.available}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex items-center">
                                <span className="mr-2">{Math.round(((bed.total - bed.available) / bed.total) * 100)}%</span>
                                <div className="w-full bg-gray-200 rounded-full h-2.5">
                                  <div 
                                    className={`h-2.5 rounded-full ${((bed.total - bed.available) / bed.total) > 0.8 ? 'bg-red-500' : 'bg-green-500'}`} 
                                    style={{ width: `${((bed.total - bed.available) / bed.total) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Admissions */}
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900">Recent Admissions</h2>
            <div className="mt-4 flex flex-col">
              <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                  <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Admission ID
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Patient
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Department
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {recentAdmissions.map((admission, index) => (
                          <tr key={index}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {admission.id}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {admission.patientName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {admission.date}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {admission.department}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                ${admission.status === 'Active' ? 'bg-green-100 text-green-800' : 
                                  admission.status === 'Critical' ? 'bg-red-100 text-red-800' : 
                                  'bg-gray-100 text-gray-800'}`}>
                                {admission.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Department Overview */}
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900">Department Overview</h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {departmentData.map((dept, index) => (
                <div key={index} className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-lg font-medium text-gray-900">{dept.name}</h3>
                    <div className="mt-5 grid grid-cols-2 gap-5">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Doctors</dt>
                        <dd className="mt-1 text-3xl font-semibold text-gray-900">{dept.doctors}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Patients</dt>
                        <dd className="mt-1 text-3xl font-semibold text-gray-900">{dept.patients}</dd>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </>
          )}
        </div>
      </div>
    </div>
  );
};

export default HospitalDashboard;