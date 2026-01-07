import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import userService from '../services/userService';
import appointmentService, { TimeSlot } from '../services/appointmentService';
import useToastStore from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import Container from '../components/Container';

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const AppointmentBookingPage: React.FC = () => {
  const query = useQuery();
  const { doctorId: doctorIdFromPath } = useParams();
  const doctorIdFromQuery = query.get('doctorId') || '';
  const [doctorId, setDoctorId] = useState(doctorIdFromPath || doctorIdFromQuery);
  const [doctor, setDoctor] = useState<any>(null);
  const [date, setDate] = useState<string>('');
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [createdAppointment, setCreatedAppointment] = useState<any>(null);
  const toast = useToastStore();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  useEffect(() => {
    const loadDoctor = async () => {
      if (!doctorId) return;
      try {
        const res = await userService.getDoctorById(doctorId);
        setDoctor(res.data?.doctor);
      } catch (e) {
        console.error(e);
      }
    };
    loadDoctor();
  }, [doctorId]);

  useEffect(() => {
    const loadSlots = async () => {
      if (!doctorId || !date) {
        setSlots([]);
        return;
      }
      try {
        setLoadingSlots(true);
        const res = await appointmentService.getDoctorAvailability(doctorId, date);
        console.log('Availability API response:', res);
        const availableSlots = res.data?.availableSlots || [];
        setSlots(availableSlots);
        
        if (availableSlots.length === 0) {
          console.log(`No available slots for doctor ${doctorId} on ${date}`);
          if (res.data?.debug) {
            console.log('Debug info:', res.data.debug);
            toast.show(
              `No slots available. Doctor is available on: ${res.data.debug.availableDays?.join(', ') || 'none'}`,
              'info'
            );
          }
        }
      } catch (e: any) {
        console.error('Error loading slots:', e);
        console.error('Error details:', e.response?.data || e.message);
        toast.show(e.message || 'Failed to load available slots', 'error');
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };
    loadSlots();
  }, [doctorId, date, toast]);

  const createAppointment = async () => {
    if (!doctorId || !date || !selectedSlot || !symptoms) {
      toast.show('Please fill all required fields', 'warning');
      return;
    }
    
    // Check if address is complete
    if (!user?.address || !user.address.street || !user.address.city || !user.address.state || !user.address.zipCode) {
      toast.show('Please complete your profile address before booking an appointment. Go to your dashboard to update your address.', 'error');
      navigate('/dashboard');
      return;
    }
    
    setLoading(true);
    try {
      const res = await appointmentService.create({
        doctorId,
        appointmentDate: /^\d{2}-\d{2}-\d{4}$/.test(date) ? `${date.slice(6,10)}-${date.slice(3,5)}-${date.slice(0,2)}` : date,
        timeSlot: selectedSlot,
        symptoms,
        consultationType: 'video',
      });
      setCreatedAppointment(res.data?.appointment);
      toast.show('Appointment created. Proceed to advance payment.', 'success');
    } catch (e: any) {
      console.error(e);
      const msg = e?.response?.data?.message || 'Failed to create appointment';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const initiateAdvancePayment = () => {
    if (!createdAppointment?._id) {
      toast.show('Please create an appointment first.', 'warning');
      return;
    }
    toast.show('Redirecting to advance payment...', 'info');
    navigate(`/appointments/${createdAppointment._id}/advance-payment`, { state: { fromBooking: true } });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8">
      <Container>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6">Book Appointment</h1>

        <div className="bg-white shadow rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Doctor ID</label>
              <input
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                placeholder="Enter Doctor ID or navigate from Doctors page"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {doctor && (
                <div className="mt-2 text-xs sm:text-sm text-gray-700 truncate">Dr. {doctor.firstName} {doctor.lastName} • {doctor.specialization} • Fee ₹{doctor.consultationFee}</div>
              )}
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  const v = e.target.value;
                  const normalized = /^\d{2}-\d{2}-\d{4}$/.test(v) ? `${v.slice(6,10)}-${v.slice(3,5)}-${v.slice(0,2)}` : v;
                  setDate(normalized);
                }}
                min={new Date().toISOString().split('T')[0]}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Available Slots</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {loadingSlots && date ? (
                <div className="text-xs sm:text-sm text-gray-500 col-span-full">Loading slots...</div>
              ) : slots.length > 0 ? (
                slots.map((s, idx) => (
                <button
                  key={`${s.startTime}-${idx}`}
                  onClick={() => setSelectedSlot(s)}
                    className={`border rounded px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm transition-colors ${selectedSlot?.startTime === s.startTime ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-300 hover:border-primary-400'}`}
                >
                  {s.startTime} - {s.endTime}
                </button>
                ))
              ) : date ? (
                <div className="text-xs sm:text-sm text-gray-500 col-span-full">
                  No available slots for this date. The doctor may not be available on this day or all slots are booked.
                </div>
              ) : (
                <div className="text-xs sm:text-sm text-gray-500 col-span-full">Select a date to load slots</div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Symptoms</label>
            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Describe your symptoms"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500"
              rows={4}
            />
          </div>

          {!createdAppointment ? (
            <button
              disabled={loading}
              onClick={createAppointment}
              className="w-full sm:w-auto bg-primary-600 text-white rounded px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-base hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : 'Create Appointment'}
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-xs sm:text-sm text-gray-700 break-all">Appointment ID: {createdAppointment._id}</span>
              <button onClick={initiateAdvancePayment} className="w-full sm:w-auto bg-green-600 text-white rounded px-4 sm:px-6 py-2 text-sm sm:text-base hover:bg-green-700">Pay Advance</button>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};

export default AppointmentBookingPage;
