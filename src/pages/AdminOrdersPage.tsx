import React, { useEffect, useMemo, useState } from 'react';
import { medicineService, MedicineOrder } from '../services/medicineService';

type Status =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

const statusOptions: Status[] = ['pending','confirmed','processing','shipped','delivered','cancelled'];

const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<MedicineOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const queryParams = useMemo(() => ({
    status: statusFilter || undefined,
    page,
    limit,
    sort: '-createdAt'
  }), [statusFilter, page, limit]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await medicineService.getAllOrdersAdmin(queryParams);
      if (res.success && res.data) {
        setOrders(res.data.orders);
        setTotalPages(res.data.pagination?.pages || 1);
      } else {
        setError(res.message || 'Failed to load orders');
      }
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page, limit]);

  const handleStatusChange = async (orderId: string, nextStatus: Status) => {
    try {
      setUpdatingId(orderId);
      const res = await medicineService.updateOrderStatus(orderId, { status: nextStatus });
      if (res.success && res.data) {
        const updated = res.data.order;
        setOrders(prev => prev.map(o => o._id === orderId ? updated : o));
      } else {
        alert(res.message || 'Failed to update status');
      }
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to update status';
      alert(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkDelivered = async (orderId: string) => {
    try {
      setUpdatingId(orderId);
      const res = await medicineService.markOrderDelivered(orderId);
      if (res.success && res.data) {
        const updated = res.data.order;
        setOrders(prev => prev.map(o => o._id === orderId ? updated : o));
      } else {
        alert(res.message || 'Failed to mark delivered');
      }
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to mark delivered';
      alert(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Manage Medicine Orders</h1>
        <div className="flex items-center gap-2">
          <label className="text-sm">Status:</label>
          <select
            className="border rounded px-2 py-1"
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
          >
            <option value="">All</option>
            {statusOptions.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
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
                <th className="text-left p-2">Order #</th>
                <th className="text-left p-2">Patient</th>
                <th className="text-left p-2">Items</th>
                <th className="text-left p-2">Amount</th>
                <th className="text-left p-2">Payment</th>
                <th className="text-left p-2">Status</th>
                <th className="text-left p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order._id} className="border-t">
                  <td className="p-2">{order.orderNumber}</td>
                  <td className="p-2">
                    {order.patient?.firstName} {order.patient?.lastName}
                    <div className="text-gray-500">{order.patient?.email}</div>
                  </td>
                  <td className="p-2">
                    {order.items.map((it, idx) => (
                      <div key={idx}>
                        {it.medicine?.name} x {it.quantity}
                      </div>
                    ))}
                  </td>
                  <td className="p-2 font-medium">₹{order.pricing?.total}</td>
                  <td className="p-2">
                    {order.payment?.method.toUpperCase()} • {order.payment?.status}
                  </td>
                  <td className="p-2">
                    <select
                      className="border rounded px-2 py-1"
                      value={order.status}
                      onChange={(e) => handleStatusChange(order._id, e.target.value as Status)}
                      disabled={!!updatingId}
                    >
                      {statusOptions.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      <button
                        className="px-3 py-1 rounded bg-blue-600 text-white disabled:opacity-50"
                        onClick={() => handleStatusChange(order._id, order.status)}
                        disabled={!!updatingId}
                      >
                        Save
                      </button>
                      <button
                        className="px-3 py-1 rounded bg-green-600 text-white disabled:opacity-50"
                        onClick={() => handleMarkDelivered(order._id)}
                        disabled={!!updatingId || order.status === 'delivered'}
                      >
                        Mark Delivered
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td className="p-4 text-center text-gray-500" colSpan={7}>
                    No orders found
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

export default AdminOrdersPage;


