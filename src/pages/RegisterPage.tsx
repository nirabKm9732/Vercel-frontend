import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../store/authStore';
import { RegisterData } from '../types';

// Form interface that includes confirmPassword
interface RegisterFormData extends RegisterData {
  confirmPassword: string;
}

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register: registerUser, isLoading, isAuthenticated, user } = useAuthStore();
  const [error, setError] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('patient');

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm<RegisterFormData>({
    mode: 'onChange',
    defaultValues: {
      role: 'patient'
    }
  });

  const watchedRole = watch('role');
  
  React.useEffect(() => {
    if (watchedRole && watchedRole !== selectedRole) {
      setSelectedRole(watchedRole);
    }
  }, [watchedRole, selectedRole]);

  // Navigate to dashboard once authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setError('');
      
      // Basic validation
      if (!data.firstName || !data.lastName || !data.email || !data.password || !data.phone) {
        setError('Please fill in all required fields');
        return;
      }
      
      if (data.password !== data.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      
      if (data.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
      
      // Role-specific validation
      if (data.role === 'patient' && (!data.dateOfBirth || !data.gender)) {
        setError('Date of birth and gender are required for patients');
        return;
      }
      
      if (data.role === 'doctor') {
        if (!data.specialization || !data.qualification || !data.experience || !data.consultationFee) {
          setError('All doctor fields are required');
          return;
        }
        // Address is optional during registration, will be required for profile completion
      }
      
      if (data.role === 'hospital' && (!data.hospitalName || !data.hospitalType || !data.totalBeds)) {
        setError('All hospital fields are required');
        return;
      }
      
      if (data.role === 'lab_assistant' && !data.labName) {
        setError('Lab name is required for lab assistants');
        return;
      }
      
      const { confirmPassword, ...registrationData } = data;
      await registerUser(registrationData);
      // Navigation will happen automatically via useEffect when isAuthenticated becomes true
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Or{' '}
            <Link
              to="/login"
              className="font-medium text-primary-600 hover:text-primary-500"
            >
              sign in to your existing account
            </Link>
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Role Selection */}
            <div>
              <label htmlFor="register-role" className="block text-sm font-medium text-gray-700 mb-2">
                I am registering as:
              </label>
              <select
                {...register('role', { 
                  required: true,
                  onChange: (e) => {
                    const newRole = e.target.value;
                    setSelectedRole(newRole);
                  }
                })}
                id="register-role"
                defaultValue="patient"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="hospital">Hospital</option>
                <option value="lab_assistant">Lab Assistant</option>
              </select>
            </div>

            {/* Basic Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="register-first-name" className="block text-sm font-medium text-gray-700">
                  First Name
                </label>
                <input
                  {...register('firstName', { required: true })}
                  type="text"
                  id="register-first-name"
                  autoComplete="given-name"
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                />
              </div>
              <div>
                <label htmlFor="register-last-name" className="block text-sm font-medium text-gray-700">
                  Last Name
                </label>
                <input
                  {...register('lastName', { required: true })}
                  type="text"
                  id="register-last-name"
                  autoComplete="family-name"
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                />
              </div>
            </div>

            <div>
              <label htmlFor="register-email" className="block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                {...register('email', { required: true, pattern: /^\S+@\S+$/i })}
                type="email"
                id="register-email"
                autoComplete="email"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
              />
            </div>

            <div>
              <label htmlFor="register-phone" className="block text-sm font-medium text-gray-700">
                Phone Number
              </label>
              <input
                {...register('phone', { required: true })}
                type="tel"
                id="register-phone"
                autoComplete="tel"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="register-password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <input
                  {...register('password', { required: true, minLength: 6 })}
                  type="password"
                  id="register-password"
                  autoComplete="new-password"
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                />
              </div>
              <div>
                <label htmlFor="register-confirm-password" className="block text-sm font-medium text-gray-700">
                  Confirm Password
                </label>
                <input
                  {...register('confirmPassword', { required: true })}
                  type="password"
                  id="register-confirm-password"
                  autoComplete="new-password"
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                />
              </div>
            </div>

            {/* Role-specific fields */}
            {selectedRole === 'patient' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="register-dob" className="block text-sm font-medium text-gray-700">
                      Date of Birth
                    </label>
                    <input
                      {...register('dateOfBirth')}
                      type="date"
                      id="register-dob"
                      autoComplete="bday"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                    />
                  </div>
                  <div>
                    <label htmlFor="register-gender" className="block text-sm font-medium text-gray-700">
                      Gender
                    </label>
                    <select
                      {...register('gender')}
                      id="register-gender"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {selectedRole === 'doctor' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Specialization
                  </label>
                  <input
                    {...register('specialization', { required: true })}
                    type="text"
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    placeholder="e.g., Cardiology, Dermatology"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Qualification
                  </label>
                  <input
                    {...register('qualification', { required: true })}
                    type="text"
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    placeholder="e.g., MBBS, MD"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Experience (years)
                    </label>
                    <input
                      {...register('experience', { required: true, valueAsNumber: true })}
                      type="number"
                      min="0"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Consultation Fee (₹)
                    </label>
                    <input
                      {...register('consultationFee', { required: true, valueAsNumber: true })}
                      type="number"
                      min="0"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                    />
                  </div>
                </div>
              </>
            )}

            {selectedRole === 'hospital' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Hospital Name
                  </label>
                  <input
                    {...register('hospitalName')}
                    type="text"
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Hospital Type
                    </label>
                    <select
                      {...register('hospitalType')}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                    >
                      <option value="">Select Type</option>
                      <option value="general">General Hospital</option>
                      <option value="specialty">Specialty Hospital</option>
                      <option value="emergency">Emergency Hospital</option>
                      <option value="multispecialty">Multi-specialty Hospital</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Total Beds
                    </label>
                    <input
                      {...register('totalBeds', { valueAsNumber: true })}
                      type="number"
                      min="1"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base"
                    />
                  </div>
                </div>
              </>
            )}

            {selectedRole === 'lab_assistant' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Lab Name
                </label>
                <input
                  {...register('labName')}
                  type="text"
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center">
                  <div className="animate-spin -ml-1 mr-3 h-5 w-5 text-white">
                    <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                  Creating account...
                </div>
              ) : (
                'Create Account'
              )}
            </button>
          </div>

          <div className="text-center">
            <Link
              to="/"
              className="font-medium text-primary-600 hover:text-primary-500"
            >
              ← Back to home
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
