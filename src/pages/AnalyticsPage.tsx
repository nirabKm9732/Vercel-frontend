import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import appointmentService from '../services/appointmentService';
import useToastStore from '../store/toastStore';
import LogoutButton from '../components/LogoutButton';
import {
  ChartBarIcon,
  CurrencyRupeeIcon,
  UsersIcon,
  CalendarDaysIcon,
  ArrowLeftIcon,
  ArrowDownTrayIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  VideoCameraIcon,
  PhoneIcon
} from '@heroicons/react/24/outline';

interface Appointment {
  _id: string;
  patient: {
    firstName: string;
    lastName: string;
    email: string;
    _id: string;
  };
  appointmentDate: string;
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  consultationType: 'video' | 'in_person';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  payment: {
    totalAmount: number;
    advanceAmount: number;
    remainingAmount: number;
    advancePaymentStatus: string;
    finalPaymentStatus: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface AnalyticsData {
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  cancelledAppointments: number;
  totalEarnings: number;
  monthlyEarnings: number;
  weeklyEarnings: number;
  averageConsultationFee: number;
  totalPatients: number;
  newPatients: number;
  returningPatients: number;
  videoConsultations: number;
  inPersonConsultations: number;
  appointmentsByStatus: { [key: string]: number };
  appointmentsByType: { [key: string]: number };
  monthlyTrend: { month: string; count: number; earnings: number }[];
  topPatients: { patientId: string; name: string; appointments: number; totalSpent: number }[];
  dailyStats: { date: string; appointments: number; earnings: number }[];
}

const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const toast = useToastStore();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setMonth(new Date().getMonth() - 6)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchAppointments();
  }, [dateRange]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const res = await appointmentService.getMine({ limit: 10000 });
      const allAppointments = res.data?.appointments || [];
      
      // Filter by date range
      const filtered = allAppointments.filter((apt: any) => {
        const aptDate = new Date(apt.appointmentDate || apt.createdAt);
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);
        return aptDate >= start && aptDate <= end;
      });

      setAppointments(filtered.map((a: any) => ({
        _id: a._id,
        patient: {
          firstName: a.patient?.firstName || 'Patient',
          lastName: a.patient?.lastName || '',
          email: a.patient?.email || '',
          _id: typeof a.patient === 'string' ? a.patient : (a.patient?._id || a.patient?.id)
        },
        appointmentDate: a.appointmentDate,
        timeSlot: a.timeSlot || { startTime: '', endTime: '' },
        consultationType: a.consultationType || 'in_person',
        status: a.status,
        payment: {
          totalAmount: a.payment?.totalAmount || 0,
          advanceAmount: a.payment?.advanceAmount || 0,
          remainingAmount: a.payment?.remainingAmount || 0,
          advancePaymentStatus: a.payment?.advancePaymentStatus || 'pending',
          finalPaymentStatus: a.payment?.finalPaymentStatus || 'pending'
        },
        createdAt: a.createdAt,
        updatedAt: a.updatedAt
      })));
    } catch (error: any) {
      console.error('Error fetching appointments:', error);
      toast.show('Failed to load analytics data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const analytics = useMemo<AnalyticsData>(() => {
    if (appointments.length === 0) {
      return {
        totalAppointments: 0,
        completedAppointments: 0,
        pendingAppointments: 0,
        cancelledAppointments: 0,
        totalEarnings: 0,
        monthlyEarnings: 0,
        weeklyEarnings: 0,
        averageConsultationFee: 0,
        totalPatients: 0,
        newPatients: 0,
        returningPatients: 0,
        videoConsultations: 0,
        inPersonConsultations: 0,
        appointmentsByStatus: {},
        appointmentsByType: {},
        monthlyTrend: [],
        topPatients: [],
        dailyStats: []
      };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Basic stats
    const completed = appointments.filter(a => a.status === 'completed');
    const pending = appointments.filter(a => a.status === 'pending');
    const cancelled = appointments.filter(a => a.status === 'cancelled');
    
    // Earnings
    const totalEarnings = completed.reduce((sum, a) => sum + (a.payment?.totalAmount || 0), 0);
    const monthlyEarnings = completed
      .filter(a => {
        const date = new Date(a.appointmentDate);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      })
      .reduce((sum, a) => sum + (a.payment?.totalAmount || 0), 0);
    const weeklyEarnings = completed
      .filter(a => new Date(a.appointmentDate) >= oneWeekAgo)
      .reduce((sum, a) => sum + (a.payment?.totalAmount || 0), 0);
    const avgFee = completed.length > 0 ? totalEarnings / completed.length : 0;

    // Patients
    const patientMap = new Map<string, { patientId: string; name: string; appointments: number; totalSpent: number }>();
    appointments.forEach(apt => {
      const pid = apt.patient._id;
      const existing = patientMap.get(pid);
      if (existing) {
        existing.appointments++;
        if (apt.status === 'completed') {
          existing.totalSpent += apt.payment?.totalAmount || 0;
        }
      } else {
        patientMap.set(pid, {
          patientId: pid,
          name: `${apt.patient.firstName} ${apt.patient.lastName}`,
          appointments: 1,
          totalSpent: apt.status === 'completed' ? (apt.payment?.totalAmount || 0) : 0
        });
      }
    });

    const totalPatients = patientMap.size;
    const firstAppointmentMap = new Map<string, Date>();
    appointments.forEach(apt => {
      const pid = apt.patient._id;
      const aptDate = new Date(apt.appointmentDate);
      const existing = firstAppointmentMap.get(pid);
      if (!existing || aptDate < existing) {
        firstAppointmentMap.set(pid, aptDate);
      }
    });

    const newPatients = Array.from(firstAppointmentMap.values())
      .filter(date => {
        const sixMonthsAgo = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);
        return date >= sixMonthsAgo;
      }).length;

    // Consultation types
    const videoConsultations = appointments.filter(a => a.consultationType === 'video').length;
    const inPersonConsultations = appointments.filter(a => a.consultationType === 'in_person').length;

    // Status breakdown
    const statusBreakdown: { [key: string]: number } = {};
    appointments.forEach(a => {
      statusBreakdown[a.status] = (statusBreakdown[a.status] || 0) + 1;
    });

    // Type breakdown
    const typeBreakdown: { [key: string]: number } = {};
    appointments.forEach(a => {
      typeBreakdown[a.consultationType] = (typeBreakdown[a.consultationType] || 0) + 1;
    });

    // Monthly trend
    const monthlyMap = new Map<string, { count: number; earnings: number }>();
    appointments.forEach(apt => {
      const date = new Date(apt.appointmentDate);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const existing = monthlyMap.get(monthKey);
      if (existing) {
        existing.count++;
        if (apt.status === 'completed') {
          existing.earnings += apt.payment?.totalAmount || 0;
        }
      } else {
        monthlyMap.set(monthKey, {
          count: 1,
          earnings: apt.status === 'completed' ? (apt.payment?.totalAmount || 0) : 0
        });
      }
    });

    const monthlyTrend = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, data]) => {
        const [year, month] = key.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        return {
          month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          count: data.count,
          earnings: data.earnings
        };
      });

    // Top patients
    const topPatients = Array.from(patientMap.values())
      .sort((a, b) => b.appointments - a.appointments)
      .slice(0, 10);

    // Daily stats (last 30 days)
    const dailyMap = new Map<string, { appointments: number; earnings: number }>();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    appointments
      .filter(a => new Date(a.appointmentDate) >= thirtyDaysAgo)
      .forEach(apt => {
        const dateKey = new Date(apt.appointmentDate).toISOString().split('T')[0];
        const existing = dailyMap.get(dateKey);
        if (existing) {
          existing.appointments++;
          if (apt.status === 'completed') {
            existing.earnings += apt.payment?.totalAmount || 0;
          }
        } else {
          dailyMap.set(dateKey, {
            appointments: 1,
            earnings: apt.status === 'completed' ? (apt.payment?.totalAmount || 0) : 0
          });
        }
      });

    const dailyStats = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        appointments: data.appointments,
        earnings: data.earnings
      }));

    return {
      totalAppointments: appointments.length,
      completedAppointments: completed.length,
      pendingAppointments: pending.length,
      cancelledAppointments: cancelled.length,
      totalEarnings,
      monthlyEarnings,
      weeklyEarnings,
      averageConsultationFee: avgFee,
      totalPatients,
      newPatients,
      returningPatients: totalPatients - newPatients,
      videoConsultations,
      inPersonConsultations,
      appointmentsByStatus: statusBreakdown,
      appointmentsByType: typeBreakdown,
      monthlyTrend,
      topPatients,
      dailyStats
    };
  }, [appointments]);

  const maxMonthlyCount = analytics.monthlyTrend.length > 0
    ? Math.max(...analytics.monthlyTrend.map(m => m.count))
    : 1;

  const maxDailyAppointments = analytics.dailyStats.length > 0
    ? Math.max(...analytics.dailyStats.map(d => d.appointments))
    : 1;

  const handleExport = () => {
    const csv = [
      ['Date', 'Patient Name', 'Type', 'Status', 'Amount'].join(','),
      ...appointments.map(apt => [
        new Date(apt.appointmentDate).toLocaleDateString(),
        `"${apt.patient.firstName} ${apt.patient.lastName}"`,
        apt.consultationType,
        apt.status,
        apt.payment?.totalAmount || 0
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${dateRange.start}-to-${dateRange.end}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.show('Analytics data exported successfully', 'success');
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
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <ArrowLeftIcon className="h-6 w-6 text-gray-600" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
                <p className="text-gray-600 mt-1">Performance metrics and insights</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={handleExport}
                className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                <ArrowDownTrayIcon className="h-5 w-5" />
                <span>Export</span>
              </button>
              <LogoutButton />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Date Range Filter */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-700">Date Range:</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="border border-gray-300 rounded-md px-3 py-2"
            />
            <span className="text-gray-500">to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="border border-gray-300 rounded-md px-3 py-2"
            />
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Appointments</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.totalAppointments}</p>
              </div>
              <CalendarDaysIcon className="h-12 w-12 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Earnings</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">₹{analytics.totalEarnings.toLocaleString()}</p>
              </div>
              <CurrencyRupeeIcon className="h-12 w-12 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Patients</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.totalPatients}</p>
              </div>
              <UsersIcon className="h-12 w-12 text-purple-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg. Consultation Fee</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">₹{Math.round(analytics.averageConsultationFee)}</p>
              </div>
              <ChartBarIcon className="h-12 w-12 text-yellow-500" />
            </div>
          </div>
        </div>

        {/* Secondary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-sm text-gray-500">Completed</p>
            <p className="text-2xl font-bold text-green-600">{analytics.completedAppointments}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-sm text-gray-500">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{analytics.pendingAppointments}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-sm text-gray-500">Monthly Earnings</p>
            <p className="text-2xl font-bold text-blue-600">₹{analytics.monthlyEarnings.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-sm text-gray-500">Weekly Earnings</p>
            <p className="text-2xl font-bold text-indigo-600">₹{analytics.weeklyEarnings.toLocaleString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Appointment Status Breakdown */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Appointments by Status</h3>
            <div className="space-y-4">
              {Object.entries(analytics.appointmentsByStatus).map(([status, count]) => {
                const percentage = analytics.totalAppointments > 0
                  ? (count / analytics.totalAppointments) * 100
                  : 0;
                const color = status === 'completed' ? 'bg-green-500' :
                             status === 'pending' ? 'bg-yellow-500' :
                             status === 'confirmed' ? 'bg-blue-500' :
                             'bg-red-500';
                return (
                  <div key={status}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-gray-700 capitalize">{status}</span>
                      <span className="text-sm text-gray-500">{count} ({percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`${color} h-2 rounded-full transition-all`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Consultation Type Breakdown */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Consultation Type</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <VideoCameraIcon className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="font-medium text-gray-900">Video Consultations</p>
                    <p className="text-sm text-gray-500">{analytics.videoConsultations} appointments</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-blue-600">
                  {analytics.totalAppointments > 0
                    ? ((analytics.videoConsultations / analytics.totalAppointments) * 100).toFixed(0)
                    : 0}%
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <PhoneIcon className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="font-medium text-gray-900">In-Person Consultations</p>
                    <p className="text-sm text-gray-500">{analytics.inPersonConsultations} appointments</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-green-600">
                  {analytics.totalAppointments > 0
                    ? ((analytics.inPersonConsultations / analytics.totalAppointments) * 100).toFixed(0)
                    : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Trend Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Monthly Appointment Trend</h3>
          <div className="space-y-4">
            {analytics.monthlyTrend.map((month, index) => {
              const height = maxMonthlyCount > 0 ? (month.count / maxMonthlyCount) * 100 : 0;
              return (
                <div key={index} className="flex items-end space-x-2">
                  <div className="flex-1">
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-sm text-gray-600">{month.month}</span>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">{month.count} appointments</p>
                        <p className="text-xs text-gray-500">₹{month.earnings.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="bg-primary-600 h-8 rounded-full transition-all flex items-center justify-end pr-2"
                        style={{ width: `${height}%` }}
                      >
                        {height > 20 && (
                          <span className="text-white text-xs font-medium">{month.count}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {analytics.monthlyTrend.length === 0 && (
              <p className="text-center text-gray-500 py-8">No data available for the selected period</p>
            )}
          </div>
        </div>

        {/* Daily Stats Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Daily Appointments (Last 30 Days)</h3>
          <div className="flex items-end space-x-1 h-64">
            {analytics.dailyStats.map((day, index) => {
              const height = maxDailyAppointments > 0
                ? (day.appointments / maxDailyAppointments) * 100
                : 0;
              return (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center group relative"
                  title={`${new Date(day.date).toLocaleDateString()}: ${day.appointments} appointments, ₹${day.earnings}`}
                >
                  <div className="w-full bg-gray-200 rounded-t relative" style={{ height: '100%' }}>
                    <div
                      className="bg-primary-600 rounded-t transition-all hover:bg-primary-700 cursor-pointer"
                      style={{ height: `${height}%`, width: '100%' }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 mt-1 transform -rotate-45 origin-top-left whitespace-nowrap">
                    {new Date(day.date).getDate()}
                  </span>
                </div>
              );
            })}
            {analytics.dailyStats.length === 0 && (
              <p className="text-center text-gray-500 py-8 w-full">No data available for the last 30 days</p>
            )}
          </div>
        </div>

        {/* Top Patients */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Top Patients</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Appointments
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Spent
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {analytics.topPatients.map((patient, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <UsersIcon className="h-6 w-6 text-primary-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{patient.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">{patient.appointments}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900">₹{patient.totalSpent.toLocaleString()}</span>
                    </td>
                  </tr>
                ))}
                {analytics.topPatients.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                      No patient data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Patient Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Patient Overview</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">New Patients</p>
                <p className="text-2xl font-bold text-blue-600">{analytics.newPatients}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Returning Patients</p>
                <p className="text-2xl font-bold text-green-600">{analytics.returningPatients}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Earnings Breakdown</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">This Month</p>
                <p className="text-2xl font-bold text-green-600">₹{analytics.monthlyEarnings.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">This Week</p>
                <p className="text-2xl font-bold text-indigo-600">₹{analytics.weeklyEarnings.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Performance</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Completion Rate</p>
                <p className="text-2xl font-bold text-purple-600">
                  {analytics.totalAppointments > 0
                    ? ((analytics.completedAppointments / analytics.totalAppointments) * 100).toFixed(1)
                    : 0}%
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Cancellation Rate</p>
                <p className="text-2xl font-bold text-red-600">
                  {analytics.totalAppointments > 0
                    ? ((analytics.cancelledAppointments / analytics.totalAppointments) * 100).toFixed(1)
                    : 0}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
