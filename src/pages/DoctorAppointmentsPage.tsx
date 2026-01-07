import React, { useEffect, useMemo, useState } from 'react';
import appointmentService from '../services/appointmentService';

type Status = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
type UpdatableStatus = Exclude<Status, 'pending'>;

const DoctorAppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const params = useMemo(() => ({
    status: statusFilter || undefined,
    page,
    limit,
  }), [statusFilter, page, limit]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await appointmentService.getMine(params);
      if (res.success && res.data) {
        setAppointments(res.data.appointments);
        setTotalPages(res.data.pagination?.pages || 1);
      } else {
        setError(res.message || 'Failed to load appointments');
      }
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page, limit]);

  const updateStatus = async (id: string, status: UpdatableStatus) => {
    try {
      setUpdatingId(id);
      const res = await appointmentService.updateStatus(id, status);
      if (res.success && res.data?.appointment) {
        const updated = res.data.appointment;
        setAppointments(prev => prev.map(a => a._id === id ? updated : a));
      } else {
        alert(res.message || 'Failed to update status');
      }
    } catch (e: any) {
      alert(e?.response?.data?.message || e?.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">My Appointments</h1>
        <div className="flex items-center gap-2">
          <label className="text-sm">Status:</label>
          <select
            className="border rounded px-2 py-1"
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
          >
            <option value="">All</option>
            <option value="pending">pending</option>
            <option value="confirmed">confirmed</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
            <option value="no_show">no_show</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 border border-red-200 rounded p-3 mb-3">
          {error}
        </div>
      )}

      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="overflow-auto border rounded">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-2">Date</th>
                <th className="text-left p-2">Time</th>
                <th className="text-left p-2">Patient</th>
                <th className="text-left p-2">Symptoms</th>
                <th className="text-left p-2">Advance</th>
                <th className="text-left p-2">Remaining</th>
                <th className="text-left p-2">Status</th>
                <th className="text-left p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map(ap => (
                <tr key={ap._id} className="border-t">
                  <td className="p-2">{new Date(ap.appointmentDate).toLocaleDateString()}</td>
                  <td className="p-2">{ap.timeSlot?.startTime} - {ap.timeSlot?.endTime}</td>
                  <td className="p-2">{ap.patient?.firstName} {ap.patient?.lastName}</td>
                  <td className="p-2">{ap.symptoms}</td>
                  <td className="p-2">{ap.payment?.advancePaymentStatus}</td>
                  <td className="p-2">{ap.payment?.finalPaymentStatus}</td>
                  <td className="p-2">{ap.status}</td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      <button
                        className="px-3 py-1 rounded bg-green-600 text-white disabled:opacity-50"
                        onClick={() => updateStatus(ap._id, 'confirmed')}
                        disabled={!!updatingId || ap.status !== 'pending' || ap.payment?.advancePaymentStatus !== 'paid'}
                        title={ap.payment?.advancePaymentStatus !== 'paid' ? 'Advance not paid' : ''}
                      >
                        Confirm
                      </button>
                      <button
                        className="px-3 py-1 rounded bg-red-600 text-white disabled:opacity-50"
                        onClick={() => updateStatus(ap._id, 'cancelled')}
                        disabled={!!updatingId || !['pending','confirmed'].includes(ap.status)}
                      >
                        Cancel
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {appointments.length === 0 && (
                <tr>
                  <td className="p-4 text-center text-gray-500" colSpan={7}>
                    No appointments found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between mt-4">
        <button
          className="px-3 py-1 border rounded disabled:opacity-50"
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page <= 1 || loading}
        >
          Previous
        </button>
        <div className="text-sm">
          Page {page} of {totalPages}
        </div>
        <button
          className="px-3 py-1 border rounded disabled:opacity-50"
          onClick={() => setPage(p => p + 1)}
          disabled={page >= totalPages || loading}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default DoctorAppointmentsPage;


