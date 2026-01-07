import React from 'react';
import { useAuthStore } from '../store/authStore';

const DebugAuth: React.FC = () => {
  const { user, token, isAuthenticated, isLoading } = useAuthStore();

  return (
    <div className="fixed bottom-4 left-4 bg-white shadow-lg rounded-lg p-4 max-w-sm border-2 border-red-200 z-50">
      <h3 className="text-sm font-bold text-red-600 mb-2">Auth Debug Info</h3>
      <div className="text-xs space-y-1">
        <div>
          <strong>Loading:</strong> {isLoading ? 'Yes' : 'No'}
        </div>
        <div>
          <strong>Authenticated:</strong> {isAuthenticated ? 'Yes' : 'No'}
        </div>
        <div>
          <strong>Token:</strong> {token ? `${token.substring(0, 20)}...` : 'None'}
        </div>
        <div>
          <strong>User:</strong> {user ? 'Present' : 'None'}
        </div>
        {user && (
          <div className="mt-2 p-2 bg-gray-100 rounded">
            <div><strong>ID:</strong> {user._id || user.id || 'Missing'}</div>
            <div><strong>Name:</strong> {user.firstName} {user.lastName}</div>
            <div><strong>Email:</strong> {user.email}</div>
            <div><strong>Role:</strong> {user.role}</div>
            <div><strong>Active:</strong> {user.isActive ? 'Yes' : 'No'}</div>
            <div><strong>Verified:</strong> {user.isVerified ? 'Yes' : 'No'}</div>
          </div>
        )}
        <div className="mt-2">
          <strong>LocalStorage:</strong>
          <div className="text-xs bg-gray-100 p-1 rounded mt-1">
            {localStorage.getItem('auth-storage')?.substring(0, 100) || 'Empty'}...
          </div>
        </div>
      </div>
    </div>
  );
};

export default DebugAuth;
