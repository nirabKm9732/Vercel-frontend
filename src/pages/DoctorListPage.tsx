import React, { useEffect, useState } from 'react';
import Container from '../components/Container';
import { userService } from '../services/userService';
import { User } from '../types';
import { StarIcon } from '@heroicons/react/24/solid';
import { useAuthStore } from '../store/authStore';

const DoctorListPage: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [location, setLocation] = useState('');

  const dedupeDoctors = (list: any[]): User[] => {
    // Prefer stable identity: email, then phone, then _id
    const map = new Map<string, any>();
    for (const d of list) {
      const key = (d.email || d.phone || d._id) as string;
      if (!map.has(key)) map.set(key, d);
    }
    return Array.from(map.values());
  };

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await userService.getDoctors({ specialization, location, page: 1, limit: 50 });
      const list: any[] = res.data?.doctors || [];
      setDoctors(dedupeDoctors(list));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specialization, location]);

  const filtered = dedupeDoctors(doctors).filter((d: any) => {
    const baseName = `${d.firstName || ''} ${d.lastName || ''}`.trim();
    const name = baseName.replace(/^dr\.?\s*/i, ''); // remove existing Dr. to avoid double prefix visually
    const q = search.toLowerCase();
    return !search || name.toLowerCase().includes(q) || (d.specialization || '').toLowerCase().includes(q);
  });

  const displayName = (d: any) => {
    const baseName = `${d.firstName || ''} ${d.lastName || ''}`.trim();
    const clean = baseName.replace(/^dr\.?\s*/i, '').trim();
    return `Dr. ${clean}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8">
      <Container>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6 px-2 sm:px-0">Find Doctors</h1>
        <div className="bg-white shadow rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or specialization"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
          <input
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
              placeholder="Specialization"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or State"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
            <button 
              onClick={fetchDoctors} 
              className="w-full bg-primary-600 text-white rounded-md px-4 py-2 text-sm sm:text-base font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors"
            >
              Search
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-gray-600">Loading doctors...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 sm:p-12 text-center">
            <p className="text-gray-600 text-lg">No doctors found. Try adjusting your search criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filtered.map((d: any) => (
              <div key={d._id} className="bg-white border border-gray-200 rounded-lg p-4 sm:p-5 hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex items-start space-x-3 sm:space-x-4 flex-1">
                    <img 
                      src={d.profileImage || '/logo192.png'} 
                      alt="avatar" 
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover flex-shrink-0" 
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 text-base sm:text-lg truncate">{displayName(d)}</div>
                      <div className="text-sm text-gray-600 mt-1">{d.specialization || 'General Physician'}</div>
                      <div className="flex items-center space-x-1 text-sm mt-2">
                        <StarIcon className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-400 flex-shrink-0" />
                      <span className="text-gray-900 font-medium">
                        {(d.ratingAverage ?? 0).toFixed(1)}
                      </span>
                      <span className="text-gray-500 text-xs">
                        ({d.ratingCount || 0} reviews)
                      </span>
                    </div>
                    {d.consultationFee != null && (
                      <div className="text-sm text-gray-800 mt-1">Fee: ₹{d.consultationFee}</div>
                    )}
                      {user?.role === 'doctor' && d.phone && (
                        <div className="text-sm text-gray-800 mt-1 break-all">Phone: {d.phone}</div>
                      )}
                      <div className="mt-2 text-xs text-gray-500 flex flex-wrap items-center gap-1 sm:gap-2">
                        <span className="hidden sm:inline">Doctor ID:</span>
                        <span className="font-mono text-gray-700 text-xs break-all">{d._id.substring(0, 12)}...</span>
                      <button
                        onClick={() => navigator.clipboard.writeText(d._id)}
                          className="px-2 py-0.5 text-xs border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        title="Copy ID"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </div>
                  <a 
                    href={`/book-appointment/${d._id}`} 
                    className="w-full sm:w-auto shrink-0 bg-primary-600 text-white rounded-md px-4 py-2 text-sm sm:text-base font-medium hover:bg-primary-700 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  >
                    Book
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
};

export default DoctorListPage;
