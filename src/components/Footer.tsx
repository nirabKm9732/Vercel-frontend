import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
	return (
		<footer className="bg-gray-900 text-gray-300 pt-12">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-10">
					<div>
						<h3 className="text-white text-lg font-semibold mb-4">Arogyam</h3>
						<p className="text-sm text-gray-400 leading-6">
							Your complete healthcare platform for appointments, prescriptions,
							lab tests, and more.
						</p>
						<div className="mt-4 flex items-center gap-3">
							<a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="p-2 rounded-md bg-gray-800 hover:bg-gray-700">
								<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987H7.898v-2.89h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562v1.875h2.773l-.443 2.89h-2.33v6.987C18.343 21.128 22 16.991 22 12z"/></svg>
							</a>
							<a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter" className="p-2 rounded-md bg-gray-800 hover:bg-gray-700">
								<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19.633 7.997c.013.176.013.353.013.53 0 5.383-4.096 11.59-11.59 11.59-2.306 0-4.452-.676-6.257-1.84.33.038.647.05.99.05a8.19 8.19 0 0 0 5.081-1.753 4.098 4.098 0 0 1-3.827-2.84c.254.038.508.063.774.063.368 0 .736-.05 1.079-.14A4.09 4.09 0 0 1 2.8 9.945v-.05c.54.304 1.17.49 1.838.515A4.09 4.09 0 0 1 2.78 6.7a11.62 11.62 0 0 0 8.437 4.279 4.612 4.612 0 0 1-.101-.94 4.089 4.089 0 0 1 7.078-2.798 8.06 8.06 0 0 0 2.594-.986 4.11 4.11 0 0 1-1.797 2.256 8.2 8.2 0 0 0 2.36-.64 8.83 8.83 0 0 1-2.215 2.284z"/></svg>
							</a>
							<a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="p-2 rounded-md bg-gray-800 hover:bg-gray-700">
								<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M7 2C4.243 2 2 4.243 2 7v10c0 2.757 2.243 5 5 5h10c2.757 0 5-2.243 5-5V7c0-2.757-2.243-5-5-5H7zm10 2c1.654 0 3 1.346 3 3v10c0 1.654-1.346 3-3 3H7c-1.654 0-3-1.346-3-3V7c0-1.654 1.346-3 3-3h10zm-5 3a5 5 0 100 10 5 5 0 000-10zm0 2a3 3 0 110 6 3 3 0 010-6zm4.5-.75a.75.75 0 100 1.5.75.75 0 000-1.5z"/></svg>
							</a>
							<a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="p-2 rounded-md bg-gray-800 hover:bg-gray-700">
								<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M4.983 3.5C4.983 4.88 3.88 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.483 1.12 2.483 2.5zM.5 8.5h4V23h-4V8.5zM8.5 8.5h3.833v1.975h.053c.534-1.012 1.84-2.08 3.786-2.08C20.42 8.395 23 10.46 23 15.02V23h-4v-7.03c0-1.676-.03-3.83-2.333-3.83-2.336 0-2.693 1.82-2.693 3.703V23h-4V8.5z"/></svg>
							</a>
						</div>
					</div>

					<div>
						<h4 className="text-white font-semibold mb-4">Features</h4>
						<ul className="space-y-2 text-sm">
							<li><Link to="/doctors" className="hover:text-white">Doctor Consultation</Link></li>
							<li><Link to="/prescriptions" className="hover:text-white">Digital Prescriptions</Link></li>
							<li><Link to="/lab-tests" className="hover:text-white">Lab Tests</Link></li>
							<li><Link to="/medicines" className="hover:text-white">Medicine Store</Link></li>
							<li><Link to="/blogs" className="hover:text-white">Health Blog</Link></li>
						</ul>
					</div>

					<div>
						<h4 className="text-white font-semibold mb-4">Services</h4>
						<ul className="space-y-2 text-sm">
							<li><Link to="/book-appointment" className="hover:text-white">Book Appointment</Link></li>
							<li><Link to="/hospital-admission" className="hover:text-white">Hospital Admission</Link></li>
							<li><Link to="/insurance" className="hover:text-white">Insurance</Link></li>
							<li><Link to="/dashboard" className="hover:text-white">User Dashboard</Link></li>
						</ul>
					</div>

					<div>
						<h4 className="text-white font-semibold mb-4">For Doctors</h4>
						<ul className="space-y-2 text-sm">
							<li><Link to="/doctor/availability" className="hover:text-white">Manage Availability</Link></li>
							<li><Link to="/blogs/create" className="hover:text-white">Write Health Articles</Link></li>
						</ul>
					</div>

					<div>
						<h4 className="text-white font-semibold mb-4">Company</h4>
						<ul className="space-y-2 text-sm">
							<li><Link to="/" className="hover:text-white">About</Link></li>
							<li><a href="mailto:support@arogyam.app" className="hover:text-white">Contact</a></li>
							<li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
							<li><Link to="/terms" className="hover:text-white">Terms of Service</Link></li>
						</ul>
					</div>
				</div>

				<div className="border-t border-gray-800 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
					<p className="text-xs text-gray-400">© {new Date().getFullYear()} AROGYAM. All rights reserved.</p>
					<div className="text-xs text-gray-400">Made with ❤ for better healthcare.</div>
				</div>
			</div>
		</footer>
	);
};

export default Footer;

