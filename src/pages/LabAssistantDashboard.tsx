import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import LogoutButton from '../components/LogoutButton';
import useToastStore from '../store/toastStore';

interface TestRequest {
  id: string;
  patientName: string;
  testName: string;
  date: string;
  status: string;
  priority: string;
}

interface TestPackage {
  id: string;
  name: string;
  price: number;
  turnaroundTime: string;
  popularity: number;
}

const LabAssistantDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const toast = useToastStore();
  
  // Sample data - in a real app, this would come from an API
  const [testRequests, setTestRequests] = useState<TestRequest[]>([
    { id: 'TR001', patientName: 'John Doe', testName: 'Complete Blood Count', date: '2023-06-15', status: 'Pending', priority: 'High' },
    { id: 'TR002', patientName: 'Jane Smith', testName: 'Lipid Profile', date: '2023-06-14', status: 'Collected', priority: 'Medium' },
    { id: 'TR003', patientName: 'Robert Johnson', testName: 'Liver Function Test', date: '2023-06-13', status: 'Processing', priority: 'Medium' },
    { id: 'TR004', patientName: 'Emily Davis', testName: 'Thyroid Profile', date: '2023-06-12', status: 'Completed', priority: 'Low' },
    { id: 'TR005', patientName: 'Michael Wilson', testName: 'COVID-19 PCR', date: '2023-06-11', status: 'Pending', priority: 'High' },
  ]);

  const [testPackages] = useState<TestPackage[]>([
    { id: 'TP001', name: 'Complete Blood Count', price: 500, turnaroundTime: '24 hours', popularity: 85 },
    { id: 'TP002', name: 'Lipid Profile', price: 800, turnaroundTime: '24 hours', popularity: 75 },
    { id: 'TP003', name: 'Liver Function Test', price: 1200, turnaroundTime: '48 hours', popularity: 65 },
    { id: 'TP004', name: 'Thyroid Profile', price: 1500, turnaroundTime: '48 hours', popularity: 70 },
    { id: 'TP005', name: 'COVID-19 PCR', price: 2000, turnaroundTime: '12 hours', popularity: 90 },
  ]);

  const [stats] = useState({
    pendingTests: 12,
    completedToday: 8,
    sampleCollections: 5,
    reportsDelivered: 10
  });

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [reportNotes, setReportNotes] = useState<string>('');

  const openUploadModal = (requestId?: string) => {
    setSelectedRequestId(requestId || '');
    setReportFile(null);
    setReportNotes('');
    setIsUploadOpen(true);
  };

  const handleUpload = async () => {
    if (!selectedRequestId) {
      toast.show('Please select a test request', 'error');
      return;
    }
    if (!reportFile) {
      toast.show('Please choose a report file (PDF/Image)', 'error');
      return;
    }
    try {
      // Simulate API upload
      await new Promise((r) => setTimeout(r, 700));
      setTestRequests((prev) => prev.map((r) => r.id === selectedRequestId ? { ...r, status: 'Completed' } : r));
      setIsUploadOpen(false);
      toast.show('Report uploaded successfully', 'success');
    } catch (e) {
      toast.show('Failed to upload report', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="py-4 sm:py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Lab Assistant Dashboard
            </h1>
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              <div className="text-right flex-1 sm:flex-initial">
                <p className="text-xs sm:text-sm text-gray-500">Welcome,</p>
                <p className="text-base sm:text-lg font-medium text-gray-900">{user?.firstName} {user?.lastName}</p>
              </div>
              <div className="flex-shrink-0">
                <LogoutButton />
              </div>
            </div>
          </div>

          {/* Stats Overview */}
          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-yellow-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Pending Tests</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {stats.pendingTests}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Completed Today</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {stats.completedToday}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Sample Collections</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {stats.sampleCollections}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
                    <svg className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="ml-3 sm:ml-5 w-0 flex-1 min-w-0">
                    <dl>
                      <dt className="text-xs sm:text-sm font-medium text-gray-500 truncate">Reports Delivered</dt>
                      <dd className="flex items-baseline">
                        <div className="text-xl sm:text-2xl font-semibold text-gray-900">
                          {stats.reportsDelivered}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Test Requests */}
          <div className="mt-8">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Test Requests</h2>
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                Upload Test Report
              </button>
            </div>
            <div className="mt-4 flex flex-col">
              <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                  <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Request ID
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Patient
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Test
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Priority
                          </th>
                          <th scope="col" className="relative px-6 py-3">
                            <span className="sr-only">Actions</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {testRequests.map((request) => (
                          <tr key={request.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {request.id}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {request.patientName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {request.testName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {request.date}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                ${request.status === 'Completed' ? 'bg-green-100 text-green-800' : 
                                  request.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 
                                  request.status === 'Processing' ? 'bg-blue-100 text-blue-800' : 
                                  'bg-gray-100 text-gray-800'}`}>
                                {request.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                ${request.priority === 'High' ? 'bg-red-100 text-red-800' : 
                                  request.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' : 
                                  'bg-green-100 text-green-800'}`}>
                                {request.priority}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button onClick={() => openUploadModal(request.id)} className="text-primary-600 hover:text-primary-900 mr-4">Upload</button>
                              <button className="text-primary-600 hover:text-primary-900">View</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Test Packages */}
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900">Test Packages</h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {testPackages.map((pkg) => (
                <div key={pkg.id} className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-lg font-medium text-gray-900">{pkg.name}</h3>
                    <div className="mt-2 flex items-baseline">
                      <span className="text-2xl font-semibold text-gray-900">₹{pkg.price}</span>
                      <span className="ml-2 text-sm text-gray-500">/ test</span>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">Turnaround Time:</span>
                        <span className="text-sm font-medium text-gray-900">{pkg.turnaroundTime}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm text-gray-500">Popularity:</span>
                        <div className="flex items-center">
                          <span className="text-sm font-medium text-gray-900 mr-2">{pkg.popularity}%</span>
                          <div className="w-24 bg-gray-200 rounded-full h-2.5">
                            <div 
                              className="bg-primary-600 h-2.5 rounded-full" 
                              style={{ width: `${pkg.popularity}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-5">
                      <button
                        type="button"
                        className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Upload Test Report</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Test Request</label>
                <select
                  value={selectedRequestId}
                  onChange={(e) => setSelectedRequestId(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">Select request</option>
                  {testRequests.map((r) => (
                    <option key={r.id} value={r.id}>{r.id} - {r.patientName} ({r.testName})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Report File (PDF/Image)</label>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => setReportFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Notes (optional)</label>
                <textarea
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setIsUploadOpen(false)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</button>
              <button onClick={handleUpload} className="px-4 py-2 rounded-md bg-primary-600 text-white hover:bg-primary-700">Upload</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabAssistantDashboard;