import React from 'react';
import { useAuthStore } from '../store/authStore';
import DoctorDashboard from './DoctorDashboard';
import PatientDashboard from './PatientDashboard';
import HospitalDashboard from './HospitalDashboard';
import LabAssistantDashboard from './LabAssistantDashboard';
import AdminDashboard from './AdminDashboard';

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();

  if (!user) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
        </div>
      </>
    );
  }

  // Route to appropriate dashboard based on user role
  switch (user.role) {
    case 'doctor':
      return <DoctorDashboard />;
    case 'patient':
      return <PatientDashboard />;
    case 'hospital':
      return <HospitalDashboard />;
    case 'lab_assistant':
      return <LabAssistantDashboard />;
    case 'admin':
      return <AdminDashboard />;
    default:
      return (
        <div className="min-h-screen bg-gray-50">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <h1 className="text-2xl font-semibold text-gray-900">
                Welcome to your dashboard, {user.firstName}!
              </h1>
              <p className="mt-4 text-gray-600">
                Your role: {user.role}
              </p>
            </div>
          </div>
        </div>
      );
  }
};

export default DashboardPage;
