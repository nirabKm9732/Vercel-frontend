import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import prescriptionService from '../services/prescriptionService';
import Container from '../components/Container';
import useToastStore from '../store/toastStore';

const PrescriptionsPage: React.FC = () => {
	const navigate = useNavigate();
	const toast = useToastStore();
	const [items, setItems] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [page, setPage] = useState(1);
	const [limit] = useState(12);
	const [total, setTotal] = useState(0);
	const [search, setSearch] = useState('');

	const pages = useMemo(() => Math.max(1, Math.ceil(total / limit)), [total, limit]);

	const load = async () => {
		setLoading(true);
		try {
			const res = await prescriptionService.listMine({ page, limit });
			const list = res.data?.prescriptions || [];
			setItems(list);
			setTotal(res.data?.pagination?.total || list.length);
		} catch (e) {
			console.error(e);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [page]);

	const download = async (id: string) => {
		try {
			const res = await prescriptionService.download(id);
			const url = res.data?.url || res.data?.downloadUrl;
			if (url) {
				// Create a temporary anchor element to trigger download
				const link = document.createElement('a');
				link.href = url;
				link.download = `prescription-${id}.pdf`;
				link.target = '_blank';
				document.body.appendChild(link);
				link.click();
				document.body.removeChild(link);
				toast.show('Download started', 'success');
				return;
			}
			toast.show('Download URL not available', 'error');
		} catch (e: any) {
			console.error(e);
			toast.show(e?.response?.data?.message || 'Failed to download prescription', 'error');
		}
	};


	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		if (!q) return items;
		return items.filter((p) =>
			(p.diagnosis || '').toLowerCase().includes(q) ||
			(`${p.doctor?.firstName || ''} ${p.doctor?.lastName || ''}`.toLowerCase().includes(q))
		);
	}, [items, search]);

	return (
		<div className="min-h-screen bg-gray-50 py-8">
			<Container>
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
					<h1 className="text-2xl font-semibold">My Prescriptions</h1>
					<div className="flex items-center gap-2 w-full sm:w-auto">
						<input
							type="text"
							placeholder="Search by diagnosis or doctor"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							className="w-full sm:w-80 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
						/>
					</div>
				</div>

				{loading ? (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
						{Array.from({ length: 6 }).map((_, i) => (
							<div key={i} className="h-32 bg-white rounded-lg border animate-pulse" />
						))}
					</div>
				) : filtered.length === 0 ? (
					<div className="bg-white border rounded-lg p-8 text-center text-gray-600">No prescriptions found.</div>
				) : (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
						{filtered.map((p) => (
							<div key={p._id} className="bg-white border rounded-lg p-4 flex flex-col">
								<div className="flex-1">
									<div className="font-medium text-gray-900 line-clamp-2">{p.diagnosis || 'Prescription'}</div>
									<div className="text-sm text-gray-600 mt-1">Doctor: Dr. {p.doctor?.firstName} {p.doctor?.lastName}</div>
									<div className="text-sm text-gray-600">Date: {new Date(p.createdAt).toLocaleString()}</div>
								</div>
								<div className="mt-4 flex flex-wrap items-center gap-2">
									<button 
										onClick={() => navigate(`/medicine-store?prescriptionId=${p._id}`)}
										className="inline-flex justify-center bg-primary-600 text-white rounded px-3 py-2 text-sm hover:bg-primary-700"
									>
										Buy Medicines
									</button>
									<button onClick={() => download(p._id)} className="inline-flex justify-center bg-gray-800 text-white rounded px-3 py-2 text-sm hover:bg-gray-900">Download</button>
								</div>
							</div>
						))}
					</div>
				)}

				{/* Pagination */}
				{!loading && pages > 1 && (
					<div className="mt-6 flex items-center justify-center gap-2">
						<button
							disabled={page === 1}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
							className="px-3 py-2 text-sm border border-gray-300 rounded disabled:opacity-50"
						>
							Previous
						</button>
						<span className="text-sm text-gray-700">Page {page} of {pages}</span>
						<button
							disabled={page === pages}
							onClick={() => setPage((p) => Math.min(pages, p + 1))}
							className="px-3 py-2 text-sm border border-gray-300 rounded disabled:opacity-50"
						>
							Next
						</button>
					</div>
				)}
			</Container>
		</div>
	);
};

export default PrescriptionsPage;


