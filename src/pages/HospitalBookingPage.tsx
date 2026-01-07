import React, { useEffect, useState } from 'react';
import hospitalService from '../services/hospitalService';
import paymentService from '../services/paymentService';
import useToastStore from '../store/toastStore';

const HospitalBookingPage: React.FC = () => {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    hospitalId: '',
    department: '',
    admissionDate: '',
    bedType: 'general',
    reason: '',
  });
  const toast = useToastStore();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await hospitalService.list({ page: 1, limit: 20 });
        setHospitals(res.data?.hospitals || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const submit = async () => {
    try {
      if (!form.hospitalId || !form.department || !form.admissionDate || !form.reason) {
        toast.show('Please fill all required fields', 'warning');
        return;
      }
      const res = await hospitalService.createAdmission({
        hospitalId: form.hospitalId,
        department: form.department,
        admissionDate: form.admissionDate,
        bedType: form.bedType,
        reason: form.reason,
      });
      const booking = res.data?.booking;
      try {
        const ok = await loadRazorpay();
        if (!ok) {
          toast.show('Failed to load Razorpay', 'error');
        } else {
          const order = await paymentService.createHospitalOrder(booking._id);
          const options: any = {
            key: order.data?.key,
            amount: order.data?.amount,
            currency: order.data?.currency,
            name: 'AROGYAM',
            description: 'Hospital Admission Advance',
            order_id: order.data?.orderId,
            handler: async (response: any) => {
              try {
                await paymentService.verifyPayment({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  type: 'hospital'
                });
                toast.show('Advance payment successful!', 'success');
              } catch (e) {
                console.error(e);
                toast.show('Payment verification failed', 'error');
              }
            },
            theme: { color: '#2563eb' }
          };
          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        }
      } catch {}
    } catch (e) {
      console.error(e);
      toast.show('Failed to submit admission request', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold mb-6">Hospital Admission</h1>
        <div className="bg-white border rounded-lg p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <select
              value={form.hospitalId}
              onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
              className="border border-gray-300 rounded px-3 py-2"
            >
              <option value="">Select Hospital</option>
              {hospitals.map((h) => (
                <option key={h._id} value={h._id}>{h.name}</option>
              ))}
            </select>
            <input
              placeholder="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="border border-gray-300 rounded px-3 py-2"
            />
            <input
              type="date"
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
              className="border border-gray-300 rounded px-3 py-2"
              min={new Date().toISOString().split('T')[0]}
            />
            <select
              value={form.bedType}
              onChange={(e) => setForm({ ...form, bedType: e.target.value })}
              className="border border-gray-300 rounded px-3 py-2"
            >
              <option value="general">General</option>
              <option value="private">Private</option>
              <option value="semi_private">Semi-Private</option>
              <option value="icu">ICU</option>
              <option value="emergency">Emergency</option>
            </select>
            <input
              placeholder="Reason for admission"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="border border-gray-300 rounded px-3 py-2 md:col-span-2"
            />
          </div>
          <button onClick={submit} className="mt-4 bg-primary-600 text-white rounded px-4 py-2">Submit Request</button>
        </div>

        <h2 className="text-xl font-semibold mb-3">Nearby Hospitals</h2>
        {loading ? (
          <div>Loading...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hospitals.map((h) => (
              <div key={h._id} className="bg-white border rounded-lg p-4">
                <div className="font-medium text-gray-900">{h.name}</div>
                <div className="text-sm text-gray-600">{h.address?.city}, {h.address?.state}</div>
                <div className="text-sm text-gray-600">Beds Available: General {h.bedCapacity?.general?.available ?? '-'} | ICU {h.bedCapacity?.icu?.available ?? '-'}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HospitalBookingPage;


