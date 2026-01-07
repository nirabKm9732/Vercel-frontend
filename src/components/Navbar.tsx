import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const Navbar: React.FC = () => {
	const { isAuthenticated, user } = useAuthStore();
	const [open, setOpen] = useState(false);

	const toggle = () => setOpen(v => !v);
	const close = () => setOpen(false);

	return (
		<header className="sticky top-0 z-40 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-gray-100">
			<nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="h-16 flex items-center justify-between">
					<Link to="/" className="flex items-center" onClick={close}>
						<h1 className="text-xl sm:text-2xl font-bold text-primary-600">AROGYAM</h1>
					</Link>

					<div className="flex items-center gap-2">
						<button aria-label="Toggle menu" onClick={toggle} className="inline-flex items-center justify-center p-2 rounded-md text-gray-600 hover:text-primary-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 sm:hidden">
							<svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
								{open ? (
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
								) : (
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
								)}
							</svg>
						</button>

						<div className="hidden sm:flex items-center space-x-4">
							<Link to="/doctors" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">Find Doctors</Link>
							<Link to="/medicine-store" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">Medicines</Link>
							{user?.role !== 'doctor' && (
								<Link to="/lab-tests" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">Lab Tests</Link>
							)}
							<Link to="/blogs" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">Health Blog</Link>
							{isAuthenticated && (user?.role === 'admin' || user?.role === 'pharmacy') && (
								<Link to="/admin/orders" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">Admin Orders</Link>
							)}
							{isAuthenticated && user?.role === 'doctor' && (
								<Link to="/doctor/appointments" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">My Appointments</Link>
							)}
							{isAuthenticated ? (
								<Link to="/dashboard" className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md text-sm font-medium">Dashboard</Link>
							) : (
								<div className="flex items-center space-x-2">
									<Link to="/login" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium">Login</Link>
									<Link to="/register" className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md text-sm font-medium">Sign Up</Link>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* Mobile menu */}
				{open && (
					<div className="sm:hidden pb-4" role="dialog" aria-modal="true">
						<div className="space-y-1">
							<Link to="/doctors" onClick={close} className="block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">Find Doctors</Link>
							<Link to="/medicine-store" onClick={close} className="block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">Medicines</Link>
							{user?.role !== 'doctor' && (
								<Link to="/lab-tests" onClick={close} className="block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">Lab Tests</Link>
							)}
							<Link to="/blogs" onClick={close} className="block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">Health Blog</Link>
							{isAuthenticated && (user?.role === 'admin' || user?.role === 'pharmacy') && (
								<Link to="/admin/orders" onClick={close} className="block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">Admin Orders</Link>
							)}
							{isAuthenticated && user?.role === 'doctor' && (
								<Link to="/doctor/appointments" onClick={close} className="block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">My Appointments</Link>
							)}
							{isAuthenticated ? (
								<Link to="/dashboard" onClick={close} className="block px-4 py-2 bg-primary-600 text-white rounded-md">Go to Dashboard</Link>
							) : (
								<div className="px-4 pt-2 flex items-center gap-2">
									<Link to="/login" onClick={close} className="flex-1 text-center px-4 py-2 border border-gray-300 rounded-md text-gray-700">Login</Link>
									<Link to="/register" onClick={close} className="flex-1 text-center px-4 py-2 bg-primary-600 text-white rounded-md">Sign Up</Link>
								</div>
							)}
						</div>
					</div>
				)}
			</nav>
		</header>
	);
};

export default Navbar;

