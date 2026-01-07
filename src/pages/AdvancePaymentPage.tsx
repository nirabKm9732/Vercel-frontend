import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import appointmentService from '../services/appointmentService';
import paymentService from '../services/paymentService';
import useToastStore from '../store/toastStore';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

const loadRazorpay = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const AdvancePaymentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToastStore();

  const [loadingDetails, setLoadingDetails] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appointment, setAppointment] = useState<any>(null);

  useEffect(() => {
    const fetchDetails = async () => {
      if (!id) {
        setError('Appointment ID is required.');
        setLoadingDetails(false);
        return;
      }

      try {
        setLoadingDetails(true);
        const res = await appointmentService.getById(id);
        if (res.success && res.data?.appointment) {
          setAppointment(res.data.appointment);
        } else {
          setError(res.message || 'Failed to load appointment.');
        }
      } catch (e: any) {
        setError(e?.response?.data?.message || e?.message || 'Failed to load appointment.');
      } finally {
        setLoadingDetails(false);
      }
    };

    fetchDetails();
  }, [id]);

  const handlePayment = async () => {
    if (!id) return;
    try {
      setPaying(true);
      const ok = await loadRazorpay();
      if (!ok) {
        toast.show('Unable to load payment gateway. Please try again.', 'error');
        setPaying(false);
        return;
      }

      const orderRes = await paymentService.createAppointmentOrder(id, 'advance');
      if (!orderRes.success || !orderRes.data) {
        toast.show(orderRes.message || 'Failed to create payment order.', 'error');
        setPaying(false);
        return;
      }

      const { orderId, amount, currency, key, appointmentDetails } = orderRes.data;

      const options = {
        key,
        amount,
        currency,
        name: 'AROGYAM',
        description: 'Advance payment for appointment',
        order_id: orderId,
        handler: async (response: any) => {
          try {
            await paymentService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              type: 'appointment',
              paymentType: 'advance'
            });
            toast.show('Advance payment successful!', 'success');
            setAppointment((prev: any) => (
              prev
                ? {
                    ...prev,
                    payment: {
                      ...prev.payment,
                      advancePaymentStatus: 'paid'
                    }
                  }
                : prev
            ));
            setTimeout(() => navigate('/dashboard', { replace: true }), 600);
          } catch (err: any) {
            console.error('Payment verification failed:', err);
            toast.show('Payment verification failed. Please contact support.', 'error');
          } finally {
            setPaying(false);
          }
        },
        prefill: {
          name:
            appointment?.patient
              ? `${appointment.patient.firstName || ''} ${appointment.patient.lastName || ''}`.trim()
              : appointmentDetails?.doctorName || '',
          contact: appointment?.patient?.phone || '',
          email: appointment?.patient?.email || ''
        },
        theme: { color: '#2563eb' }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp: any) => {
        toast.show(resp?.error?.description || 'Payment failed. Please try again.', 'error');
        setPaying(false);
      });
      rzp.open();
    } catch (e: any) {
      console.error('Advance payment error:', e);
      setError(e?.response?.data?.message || e?.message || 'Failed to process payment.');
      setPaying(false);
    }
  };

  const advanceAmount = appointment?.payment?.advanceAmount || 0;
  const advancePaid = appointment?.payment?.advancePaymentStatus === 'paid';
  const remainingAmount = appointment?.payment?.remainingAmount || 0;

  const cameFromDashboard = typeof location.state === 'object' && location.state !== null && 'fromDashboard' in location.state;
  const cameFromOrders = typeof location.state === 'object' && location.state !== null && 'fromOrders' in location.state;
  const cameFromBooking = typeof location.state === 'object' && location.state !== null && 'fromBooking' in location.state;

  const handleBack = () => {
    if (cameFromDashboard || cameFromBooking) {
      navigate('/dashboard');
    } else if (cameFromOrders) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold mb-4">Advance Payment</h1>
      <p className="mb-4">Pay the advance fee to confirm your appointment.</p>

      {loadingDetails ? (
        <div>Loading appointment details...</div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded p-3 mb-4">{error}</div>
      ) : (
        <div className="bg-white shadow rounded p-4 space-y-4">
          <div>
            <p className="text-sm text-gray-600">
              Appointment with{' '}
              <span className="font-medium">
                {appointment?.doctor?.firstName} {appointment?.doctor?.lastName}
              </span>
            </p>
            <p className="text-sm text-gray-600">
              Scheduled on{' '}
              <span className="font-medium">
                {appointment ? new Date(appointment.appointmentDate).toLocaleString() : ''}
              </span>
            </p>
          </div>

          <div className="border rounded p-3 bg-gray-50">
            <p className="text-sm text-gray-700">Total Fee: ₹{appointment?.payment?.totalAmount || 0}</p>
            <p className="text-sm text-gray-700 font-medium">Advance Amount: ₹{advanceAmount}</p>
            <p className="text-sm text-gray-700">Remaining Amount: ₹{remainingAmount}</p>
            <p className="text-sm text-gray-700">Advance Status: {appointment?.payment?.advancePaymentStatus}</p>
          </div>

          {advancePaid ? (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded p-3">
              Advance payment already completed. You can wait for the doctor to confirm the appointment.
            </div>
          ) : (
            <button
              className="px-4 py-2 rounded bg-primary-600 text-white disabled:opacity-50"
              onClick={handlePayment}
              disabled={paying}
            >
              {paying ? 'Processing...' : `Pay Advance ₹${advanceAmount}`}
            </button>
          )}

          <button
            className="px-4 py-2 rounded border border-gray-300 text-gray-700"
            onClick={handleBack}
          >
            Go Back
          </button>
        </div>
      )}
    </div>
  );
};

export default AdvancePaymentPage;


