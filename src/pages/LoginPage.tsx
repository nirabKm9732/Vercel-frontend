import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useAuthStore } from '../store/authStore';
import { LoginCredentials } from '../types';

const schema = yup.object({
  email: yup.string().email('Invalid email format').required('Email is required'),
  password: yup.string().required('Password is required')
});

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, isLoading, isAuthenticated, user } = useAuthStore();
  const [error, setError] = useState<string>('');
  const [emailError, setEmailError] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset
  } = useForm<LoginCredentials>({
    resolver: yupResolver(schema)
  });

  const emailValue = watch('email');
  const passwordValue = watch('password');

  // Clear all errors when page loads/refreshes
  useEffect(() => {
    setError('');
    setEmailError(false);
    setPasswordError(false);
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clear visual field errors when user types
  useEffect(() => {
    if (emailValue) {
      setEmailError(false);
    }
  }, [emailValue]);

  useEffect(() => {
    if (passwordValue) {
      setPasswordError(false);
    }
  }, [passwordValue]);

  // Navigate if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // Handle form submission
  const onSubmit = async (data: LoginCredentials) => {
    console.log('Form submitted with:', { email: data.email, password: '***' });
    
    try {
      // Clear previous errors
      setError('');
      setEmailError(false);
      setPasswordError(false);
      
      console.log('Attempting login...');
      // Attempt login
      await login(data);
      console.log('Login successful');
    } catch (err: any) {
      console.error('=== LOGIN ERROR CAUGHT ===');
      console.error('Full error object:', err);
      console.error('Error response:', err?.response);
      console.error('Error message:', err?.message);
      console.error('Error response data:', err?.response?.data);
      
      // Extract error message - try all possible sources
      let errorMessage = 'Invalid credentials. Please check your email and password.';
      
      if (err?.response?.data?.message) {
        errorMessage = err.response.data.message;
        console.log('Using err.response.data.message:', errorMessage);
      } else if (err?.message) {
        errorMessage = err.message;
        console.log('Using err.message:', errorMessage);
      } else if (err?.response?.data?.error) {
        errorMessage = err.response.data.error;
        console.log('Using err.response.data.error:', errorMessage);
      }
      
      console.log('Final error message to display:', errorMessage);
      
      // FORCE set error - use multiple methods to ensure it's set
      setError(errorMessage);
      setEmailError(true);
      setPasswordError(true);
      
      // Double-check error was set
      setTimeout(() => {
        console.log('Checking if error was set...');
        setError(currentError => {
          console.log('Current error state:', currentError);
          if (!currentError || currentError.trim() === '') {
            console.log('Error was empty, setting again');
            return errorMessage;
          }
          return currentError;
        });
      }, 100);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Or{' '}
            <Link
              to="/register"
              className="font-medium text-primary-600 hover:text-primary-500"
            >
              create a new account
            </Link>
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {/* Error message - ALWAYS show if error exists */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md shadow-sm" role="alert">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-semibold text-red-800 mb-1">
                    Invalid Credentials
                  </h3>
                  <p className="text-sm text-red-700 font-medium">
                    {error}
                  </p>
                  <p className="mt-2 text-sm text-red-600">
                    Please check your email address and password and try again.
                  </p>
                </div>
              </div>
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-gray-700">
                Email address
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                id="login-email"
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  emailError || errors.email
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-primary-500 focus:border-primary-500'
                } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-2 sm:text-sm`}
                placeholder="Email address"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.email.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                {...register('password')}
                type="password"
                autoComplete="current-password"
                id="login-password"
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  passwordError || errors.password
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-primary-500 focus:border-primary-500'
                } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-2 sm:text-sm`}
                placeholder="Password"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.password.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm">
              <a href="#" className="font-medium text-primary-600 hover:text-primary-500">
                Forgot your password?
              </a>
            </div>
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
                  Signing in...
                </div>
              ) : (
                'Sign in'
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

export default LoginPage;
