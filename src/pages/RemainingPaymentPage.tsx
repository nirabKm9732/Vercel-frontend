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

const RemainingPaymentPage: React.FC = () => {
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
          if (res.data.appointment.payment?.finalPaymentStatus === 'paid') {
            toast.show('Remaining payment already completed for this appointment.', 'info');
          }
        } else {
          setError(res.message || 'Appointment not found.');
        }
      } catch (e: any) {
        setError(e?.response?.data?.message || e?.message || 'Failed to load appointment.');
      } finally {
        setLoadingDetails(false);
      }
    };

    fetchDetails();
  }, [id, toast]);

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

      if (!advancePaid) {
        toast.show('Please complete the advance payment first.', 'warning');
        setPaying(false);
        return;
      }

      if (appointment?.status !== 'confirmed') {
        toast.show('Doctor has not confirmed this appointment yet.', 'warning');
        setPaying(false);
        return;
      }

      const orderRes = await paymentService.createAppointmentOrder(id, 'remaining');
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
        description: 'Remaining payment for appointment',
        order_id: orderId,
        handler: async (response: any) => {
          try {
            await paymentService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              type: 'appointment',
              paymentType: 'remaining'
            });
            toast.show('Payment successful! You can now join the video consultation.', 'success');
            navigate('/dashboard', { replace: true });
          } catch (err: any) {
            console.error('Payment verification failed:', err);
            toast.show('Payment verification failed. Please contact support.', 'error');
          } finally {
            setPaying(false);
          }
        },
        prefill: {
          name: `${appointmentDetails?.doctorName || ''}`.trim()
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
      setError(e?.response?.data?.message || e?.message || 'Failed to process payment.');
      setPaying(false);
    }
  };

  const cameFromDashboard = typeof location.state === 'object' && location.state !== null && 'fromDashboard' in location.state;

  const remainingAmount = appointment?.payment?.remainingAmount || 0;
  const advancePaid = appointment?.payment?.advancePaymentStatus === 'paid';
  const finalPaid = appointment?.payment?.finalPaymentStatus === 'paid';
  const isConfirmed = appointment?.status === 'confirmed';

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold mb-4">Remaining Payment</h1>
      {loadingDetails ? (
        <div>Loading appointment details...</div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded p-3">{error}</div>
      ) : (
        <div className="bg-white shadow rounded p-4 space-y-4">
          <div>
            <p className="text-sm text-gray-600">
              Appointment with <span className="font-medium">{appointment?.doctor?.firstName} {appointment?.doctor?.lastName}</span>
            </p>
            <p className="text-sm text-gray-600">
              Scheduled on <span className="font-medium">{appointment ? new Date(appointment.appointmentDate).toLocaleString() : ''}</span>
            </p>
          </div>

          <div className="border rounded p-3 bg-gray-50">
            <p className="text-sm text-gray-700">Total Fee: ₹{appointment?.payment?.totalAmount || 0}</p>
            <p className="text-sm text-gray-700">Advance Paid: {advancePaid ? 'Yes' : 'No'}</p>
            <p className="text-sm text-gray-700 font-medium">Remaining Amount: ₹{remainingAmount}</p>
            <p className="text-sm text-gray-700">Remaining Payment Status: {finalPaid ? 'Paid' : 'Pending'}</p>
            <p className="text-sm text-gray-700">Appointment Status: {appointment?.status}</p>
          </div>

          {!advancePaid && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded p-3">
              Please complete the advance payment before paying the remaining amount.
            </div>
          )}

          {advancePaid && !isConfirmed && (
            <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded p-3">
              Waiting for the doctor to confirm your appointment. You can pay the remaining amount once it is confirmed.
            </div>
          )}

          {finalPaid ? (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded p-3">
              Remaining payment already completed. You can proceed to the video consultation when it&apos;s time.
            </div>
          ) : (
            <button
              className="px-4 py-2 rounded bg-primary-600 text-white disabled:opacity-50"
              onClick={handlePayment}
              disabled={paying || !advancePaid || !isConfirmed}
            >
              {paying ? 'Processing...' : `Pay Remaining ₹${remainingAmount}`}
            </button>
          )}

          <button
            className="px-4 py-2 rounded border border-gray-300 text-gray-700"
            onClick={() => {
              if (cameFromDashboard) {
                navigate('/dashboard');
              } else {
                navigate(-1);
              }
            }}
          >
            Go Back
          </button>
        </div>
      )}
    </div>
  );
};

export default RemainingPaymentPage;


