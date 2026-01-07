import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import ProtectedRoute from './components/ProtectedRoute';
import { HelmetProvider } from 'react-helmet-async';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Import pages (we'll create these)
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import DoctorListPage from './pages/DoctorListPage';
import AppointmentBookingPage from './pages/AppointmentBookingPage';
import MedicineStore from './pages/MedicineStore';
import LabTests from './pages/LabTests';
import PrescriptionsPage from './pages/PrescriptionsPage';
import HospitalBookingPage from './pages/HospitalBookingPage';
import InsurancePage from './pages/InsurancePage';
import Toast from './components/Toast';
import NotFoundPage from './pages/NotFoundPage';
import VideoCallPage from './pages/VideoCallPage';
import BlogListPage from './pages/BlogListPage';
import BlogDetailPage from './pages/BlogDetailPage';
import BlogCreatePage from './pages/BlogCreatePage';
import DoctorAvailabilityPage from './pages/DoctorAvailabilityPage';
import TemplatesPage from './pages/TemplatesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PaymentsPage from './pages/PaymentsPage';
import PrescriptionEditPage from './pages/PrescriptionEditPage';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import DoctorAppointmentsPage from './pages/DoctorAppointmentsPage';
import AdvancePaymentPage from './pages/AdvancePaymentPage';
import RemainingPaymentPage from './pages/RemainingPaymentPage';

function App() {
  const { checkAuth, isLoading } = useAuthStore();

  useEffect(() => {
    // Only check auth once on mount, not on every checkAuth function change
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array - only run once on mount

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <HelmetProvider>
      <Router>
        <div className="App">
          <Navbar />
          <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/doctors" element={<DoctorListPage />} />
          <Route path="/medicine-store" element={<MedicineStore />} />
          <Route path="/lab-tests" element={<LabTests />} />
          <Route 
            path="/cart" 
            element={
              <ProtectedRoute allowedRoles={['patient', 'doctor']}>
                <CartPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/orders" 
            element={
              <ProtectedRoute allowedRoles={['patient', 'doctor']}>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/checkout" 
            element={
              <ProtectedRoute allowedRoles={['patient', 'doctor']}>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route path="/blogs" element={<BlogListPage />} />
          <Route 
            path="/prescriptions" 
            element={
              <ProtectedRoute>
                <PrescriptionsPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/hospital-admission" 
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <HospitalBookingPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/insurance" 
            element={
              <ProtectedRoute>
                <InsurancePage />
              </ProtectedRoute>
            }
          />
          
          {/* Protected routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/book-appointment/:doctorId" 
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <AppointmentBookingPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/book-appointment" 
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <AppointmentBookingPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/video/:appointmentId" 
            element={
              <ProtectedRoute>
                <VideoCallPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/blogs/create" 
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <BlogCreatePage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/blogs/edit/:id" 
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <BlogCreatePage />
              </ProtectedRoute>
            }
          />
          <Route path="/blogs/:id" element={<BlogDetailPage />} />
          <Route 
            path="/doctor/availability" 
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <DoctorAvailabilityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/appointments"
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <DoctorAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/doctor/templates" 
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <TemplatesPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/doctor/analytics" 
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <AnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/doctor/payments" 
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <PaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointments/:id/advance-payment"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <AdvancePaymentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointments/:id/pay-remaining"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <RemainingPaymentPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/prescriptions/edit/:id" 
            element={
              <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                <PrescriptionEditPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute allowedRoles={['admin', 'pharmacy']}>
                <AdminOrdersPage />
              </ProtectedRoute>
            }
          />
          
          {/* Catch all route */}
          <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <Footer />
          <Toast />
        </div>
      </Router>
    </HelmetProvider>
  );
}

export default App;
