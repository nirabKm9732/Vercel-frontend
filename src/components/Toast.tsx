import React from 'react';
import { useToastStore } from '../store/toastStore';

const Toast: React.FC = () => {
  const { visible, message, type, hide } = useToastStore();
  if (!visible) return null;

  const bg = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
    warning: 'bg-yellow-600',
  }[type];

  return (
    <div className={`fixed bottom-6 right-6 text-white px-4 py-3 rounded shadow ${bg}`} role="alert" onClick={hide}>
      {message}
    </div>
  );
};

export default Toast;


