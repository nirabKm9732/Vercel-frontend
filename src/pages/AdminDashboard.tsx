import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import LogoutButton from '../components/LogoutButton';

interface UserStats {
  role: string;
  count: number;
  growth: number;
}

interface RevenueData {
  month: string;
  consultations: number;
  medicines: number;
  labTests: number;
}

interface ActivityLog {
  id: string;
  user: string;
  action: string;
  timestamp: string;
  details: string;
}

const AdminDashboard: React.FC = () => {
  const { user } = useAuthStore();
  
  // Sample data - in a real app, this would come from an API
  const [userStats] = useState<UserStats[]>([
    { role: 'Patients', count: 1250, growth: 15 },
    { role: 'Doctors', count: 85, growth: 8 },
    { role: 'Hospitals', count: 12, growth: 5 },
    { role: 'Lab Assistants', count: 30, growth: 10 },
  ]);

  const [revenueData] = useState<RevenueData[]>([
    { month: 'Jan', consultations: 12000, medicines: 8000, labTests: 5000 },
    { month: 'Feb', consultations: 15000, medicines: 10000, labTests: 6000 },
    { month: 'Mar', consultations: 18000, medicines: 12000, labTests: 7500 },
    { month: 'Apr', consultations: 22000, medicines: 15000, labTests: 9000 },
    { month: 'May', consultations: 25000, medicines: 18000, labTests: 11000 },
    { month: 'Jun', consultations: 30000, medicines: 22000, labTests: 13000 },
  ]);

  const [activityLogs] = useState<ActivityLog[]>([
    { id: 'AL001', user: 'Dr. John Smith', action: 'Completed Consultation', timestamp: '2023-06-15 14:30', details: 'Consultation with Patient ID: P12345' },
    { id: 'AL002', user: 'Jane Doe', action: 'Registered', timestamp: '2023-06-15 13:45', details: 'New patient registration' },
    { id: 'AL003', user: 'Lab Assistant Mike', action: 'Uploaded Report', timestamp: '2023-06-15 12:20', details: 'Test Report for Patient ID: P54321' },
    { id: 'AL004', user: 'City Hospital', action: 'Updated Bed Availability', timestamp: '2023-06-15 11:10', details: 'Updated ICU bed count' },
    { id: 'AL005', user: 'Dr. Sarah Johnson', action: 'Rescheduled Appointment', timestamp: '2023-06-15 10:05', details: 'Appointment ID: A98765 rescheduled' },
  ]);

  const [systemStats] = useState({
    totalAppointments: 1850,
    totalPrescriptions: 1250,
    totalOrders: 950,
    totalPayments: 2150
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">Welcome,</p>
                <p className="text-lg font-medium text-gray-900">{user?.firstName} {user?.lastName}</p>
              </div>
              <LogoutButton />
            </div>
          </div>

          {/* Stats Overview */}
          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-primary-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Total Appointments</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {systemStats.totalAppointments}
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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Total Prescriptions</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {systemStats.totalPrescriptions}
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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Total Orders</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {systemStats.totalOrders}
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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Total Payments</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {systemStats.totalPayments}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* User Statistics */}
          <div className="mt-6 sm:mt-8">
            <h2 className="text-base sm:text-lg font-medium text-gray-900">User Statistics</h2>
            <div className="mt-3 sm:mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {userStats.map((stat, index) => (
                <div key={index} className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="px-4 py-4 sm:py-5 sm:p-6">
                    <h3 className="text-base sm:text-lg font-medium text-gray-900">{stat.role}</h3>
                    <div className="mt-2 flex items-baseline">
                      <span className="text-xl sm:text-2xl font-semibold text-gray-900">{stat.count}</span>
                      <span className={`ml-2 text-xs sm:text-sm ${stat.growth > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {stat.growth > 0 ? '+' : ''}{stat.growth}%
                      </span>
                    </div>
                    <div className="mt-4">
                      <div className="relative pt-1">
                        <div className="overflow-hidden h-2 text-xs flex rounded bg-gray-200">
                          <div 
                            style={{ width: `${(stat.count / (stat.role === 'Patients' ? 2000 : 100)) * 100}%` }} 
                            className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-primary-600"
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue Chart */}
          <div className="mt-6 sm:mt-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-0">
              <h2 className="text-base sm:text-lg font-medium text-gray-900">Revenue Overview</h2>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                <div className="flex items-center">
                  <span className="h-3 w-3 bg-primary-600 rounded-full mr-1"></span>
                  <span className="text-xs sm:text-sm text-gray-500">Consultations</span>
                </div>
                <div className="flex items-center">
                  <span className="h-3 w-3 bg-blue-500 rounded-full mr-1"></span>
                  <span className="text-xs sm:text-sm text-gray-500">Medicines</span>
                </div>
                <div className="flex items-center">
                  <span className="h-3 w-3 bg-green-500 rounded-full mr-1"></span>
                  <span className="text-xs sm:text-sm text-gray-500">Lab Tests</span>
                </div>
              </div>
            </div>
            <div className="mt-3 sm:mt-4 bg-white p-4 sm:p-6 rounded-lg shadow overflow-x-auto">
              <div className="h-48 sm:h-64 flex items-end space-x-1 sm:space-x-2 min-w-[500px] sm:min-w-0">
                {revenueData.map((data, index) => (
                  <div key={index} className="flex-1 flex flex-col items-center">
                    <div className="w-full flex flex-col space-y-1 items-center">
                      <div 
                        className="w-full bg-primary-600 rounded-t" 
                        style={{ height: `${(data.consultations / 30000) * 200}px` }}
                      ></div>
                      <div 
                        className="w-full bg-blue-500 rounded-t" 
                        style={{ height: `${(data.medicines / 30000) * 200}px` }}
                      ></div>
                      <div 
                        className="w-full bg-green-500 rounded-t" 
                        style={{ height: `${(data.labTests / 30000) * 200}px` }}
                      ></div>
                    </div>
                    <div className="mt-2 text-xs text-gray-500">{data.month}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Activity Log */}
          <div className="mt-6 sm:mt-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-0">
              <h2 className="text-base sm:text-lg font-medium text-gray-900">Recent Activity</h2>
              <button
                type="button"
                className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-gray-300 text-xs sm:text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                View All
              </button>
            </div>
            <div className="mt-3 sm:mt-4 bg-white shadow overflow-hidden sm:rounded-md">
              <ul className="divide-y divide-gray-200">
                {activityLogs.map((log) => (
                  <li key={log.id}>
                    <div className="px-3 sm:px-4 py-3 sm:py-4 sm:px-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                        <p className="text-xs sm:text-sm font-medium text-primary-600 truncate">
                          {log.user}
                        </p>
                        <div className="ml-0 sm:ml-2 flex-shrink-0 flex">
                          <p className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                            {log.action}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2 sm:flex sm:justify-between">
                        <div className="sm:flex">
                          <p className="flex items-center text-xs sm:text-sm text-gray-500">
                            {log.details}
                          </p>
                        </div>
                        <div className="mt-2 flex items-center text-xs sm:text-sm text-gray-500 sm:mt-0">
                          <svg className="flex-shrink-0 mr-1.5 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <p>
                            {log.timestamp}
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-6 sm:mt-8">
            <h2 className="text-base sm:text-lg font-medium text-gray-900">Quick Actions</h2>
            <div className="mt-3 sm:mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-primary-100 rounded-md p-3">
                      <svg className="h-6 w-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <h3 className="text-lg font-medium text-gray-900">Manage Users</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Add, edit, or remove users from the platform
                      </p>
                    </div>
                  </div>
                  <div className="mt-5">
                    <button
                      type="button"
                      className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Manage Users
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                      <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <h3 className="text-lg font-medium text-gray-900">Generate Reports</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Create and download system reports
                      </p>
                    </div>
                  </div>
                  <div className="mt-5">
                    <button
                      type="button"
                      className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Generate Reports
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                      <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <h3 className="text-lg font-medium text-gray-900">System Settings</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Configure platform settings and preferences
                      </p>
                    </div>
                  </div>
                  <div className="mt-5">
                    <button
                      type="button"
                      className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                    >
                      System Settings
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;