import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import userService from '../services/userService';
import { Availability, User } from '../types';

const DoctorAvailabilityPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const toast = useToastStore();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const daysOfWeek = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' }
  ];

  const todayISO = new Date().toISOString().split('T')[0];

  const buildEmptyWeekly = () => {
    const initial: Record<string, { timeSlots: Array<{ startTime: string; endTime: string; isAvailable: boolean }> }> = {};
    daysOfWeek.forEach(day => {
      initial[day.value] = { timeSlots: [] };
    });
    return initial;
  };

  const [weeklyAvailability, setWeeklyAvailability] = useState<Record<string, { timeSlots: Array<{ startTime: string; endTime: string; isAvailable: boolean }> }>>(buildEmptyWeekly);
  const [dateAvailability, setDateAvailability] = useState<Array<{ date: string; timeSlots: Array<{ startTime: string; endTime: string; isAvailable: boolean }> }>>([]);

  useEffect(() => {
    if (user?.role !== 'doctor') {
      toast.show('Only doctors can manage availability', 'error');
      navigate('/dashboard');
      return;
    }

    const loadAvailability = async () => {
      if (!user?._id) return;
      try {
        setLoading(true);
        const response = await userService.getDoctorById(user._id);
        if (response.success && response.data?.doctor) {
          const fetchedUser = response.data.doctor as User;
          // Update auth store with fresh user data
          setUser(fetchedUser);

          const loadedWeekly: Record<string, { timeSlots: Array<{ startTime: string; endTime: string; isAvailable: boolean }> }> = buildEmptyWeekly();
          const loadedDates: Array<{ date: string; timeSlots: Array<{ startTime: string; endTime: string; isAvailable: boolean }> }> = [];

          (fetchedUser.availability || []).forEach((avail: Availability) => {
            const slots = (avail.timeSlots || []).map(slot => ({
              startTime: slot.startTime,
              endTime: slot.endTime,
              isAvailable: slot.isAvailable !== false
            }));

            if (avail.specificDate) {
              loadedDates.push({
                date: avail.specificDate,
                timeSlots: slots
              });
            } else if (avail.day && loadedWeekly[avail.day]) {
              loadedWeekly[avail.day].timeSlots = slots;
            }
          });

          setWeeklyAvailability(loadedWeekly);
          setDateAvailability(loadedDates);
        }
      } catch (error: any) {
        console.error('Failed to load availability:', error);
        toast.show(error.message || 'Failed to load availability', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadAvailability();
  }, [user?._id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-600">Loading availability...</p>
        </div>
      </div>
    );
  }

  const addTimeSlot = (day: string) => {
    setWeeklyAvailability(prev => ({
      ...prev,
      [day]: {
        timeSlots: [
          ...(prev[day]?.timeSlots || []),
          { startTime: '09:00', endTime: '09:30', isAvailable: true }
        ]
      }
    }));
  };

  const removeTimeSlot = (day: string, index: number) => {
    setWeeklyAvailability(prev => ({
      ...prev,
      [day]: {
        timeSlots: prev[day].timeSlots.filter((_, i) => i !== index)
      }
    }));
  };

  const updateTimeSlot = (day: string, index: number, field: 'startTime' | 'endTime', value: string) => {
    setWeeklyAvailability(prev => ({
      ...prev,
      [day]: {
        timeSlots: prev[day].timeSlots.map((slot, i) =>
          i === index ? { ...slot, [field]: value } : slot
        )
      }
    }));
  };

  const addDateEntry = () => {
    setDateAvailability(prev => ([
      ...prev,
      {
        date: todayISO,
        timeSlots: [{ startTime: '09:00', endTime: '09:30', isAvailable: true }]
      }
    ]));
  };

  const updateDateEntry = (index: number, date: string) => {
    setDateAvailability(prev => prev.map((entry, i) => (
      i === index ? { ...entry, date } : entry
    )));
  };

  const removeDateEntry = (index: number) => {
    setDateAvailability(prev => prev.filter((_, i) => i !== index));
  };

  const addDateSlot = (index: number) => {
    setDateAvailability(prev => prev.map((entry, i) => (
      i === index
        ? { ...entry, timeSlots: [...entry.timeSlots, { startTime: '09:00', endTime: '09:30', isAvailable: true }] }
        : entry
    )));
  };

  const updateDateSlot = (entryIndex: number, slotIndex: number, field: 'startTime' | 'endTime', value: string) => {
    setDateAvailability(prev => prev.map((entry, i) => (
      i === entryIndex
        ? {
            ...entry,
            timeSlots: entry.timeSlots.map((slot, sIdx) =>
              sIdx === slotIndex ? { ...slot, [field]: value } : slot
            )
          }
        : entry
    )));
  };

  const removeDateSlot = (entryIndex: number, slotIndex: number) => {
    setDateAvailability(prev => prev.map((entry, i) => (
      i === entryIndex
        ? {
            ...entry,
            timeSlots: entry.timeSlots.filter((_, sIdx) => sIdx !== slotIndex)
          }
        : entry
    )));
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Convert to array format expected by backend
      const weeklyAvailabilityArray = daysOfWeek.map(day => ({
        day: day.value,
        timeSlots: weeklyAvailability[day.value]?.timeSlots || []
      })).filter(avail => avail.timeSlots.length > 0);

      const dateAvailabilityArray = dateAvailability
        .filter(entry => entry.date && entry.timeSlots.length > 0)
        .map(entry => ({
          date: entry.date,
          timeSlots: entry.timeSlots
        }));

      console.log('Saving availability:', { weekly: weeklyAvailabilityArray, dates: dateAvailabilityArray });

      const response = await userService.updateAvailability({
        weekly: weeklyAvailabilityArray,
        dates: dateAvailabilityArray
      });
      
      const combinedAvailability: Availability[] = [
        ...weeklyAvailabilityArray.map(entry => ({
          day: entry.day as Availability['day'],
          timeSlots: entry.timeSlots
        })),
        ...dateAvailabilityArray.map(entry => ({
          specificDate: entry.date,
          timeSlots: entry.timeSlots
        }))
      ];
      
      if (response.success) {
        toast.show('Availability updated successfully', 'success');
        if (response.data?.doctor) {
          setUser(response.data.doctor as User);
        } else if (user) {
          const updatedUser: User = { ...user, availability: combinedAvailability };
          setUser(updatedUser);
        }
      } else {
        throw new Error(response.message || 'Failed to update availability');
      }
    } catch (error: any) {
      console.error('Error saving availability:', error);
      toast.show(error.message || 'Failed to update availability', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>Manage Availability - Doctor Dashboard</title>
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center text-gray-600 hover:text-primary-600 mb-4"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Manage Availability</h1>
          <p className="mt-2 text-gray-600">Set your weekly schedule and available time slots</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Weekly Availability</h2>
          {daysOfWeek.map(day => (
            <div key={day.value} className="mb-6 pb-6 border-b border-gray-200 last:border-0">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{day.label}</h3>
                <button
                  onClick={() => addTimeSlot(day.value)}
                  className="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700"
                >
                  + Add Slot
                </button>
              </div>

              <div className="space-y-3">
                {weeklyAvailability[day.value]?.timeSlots.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No time slots added for this day</p>
                ) : (
                  weeklyAvailability[day.value]?.timeSlots.map((slot, index) => (
                    <div key={index} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1 grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Start Time</label>
                          <input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) => updateTimeSlot(day.value, index, 'startTime', e.target.value)}
                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">End Time</label>
                          <input
                            type="time"
                            value={slot.endTime}
                            onChange={(e) => updateTimeSlot(day.value, index, 'endTime', e.target.value)}
                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => removeTimeSlot(day.value, index)}
                        className="px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}

          <div className="mt-10 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Date-specific Availability</h2>
              <button
                onClick={addDateEntry}
                className="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700"
              >
                + Add Date
              </button>
            </div>

            {dateAvailability.length === 0 ? (
              <p className="text-sm text-gray-500 italic">No date-specific availability added.</p>
            ) : (
              <div className="space-y-6">
                {dateAvailability.map((entry, entryIndex) => (
                  <div key={`${entry.date}-${entryIndex}`} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Date</label>
                        <input
                          type="date"
                          value={entry.date}
                          min={todayISO}
                          onChange={(e) => updateDateEntry(entryIndex, e.target.value)}
                          className="border border-gray-300 rounded px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        onClick={() => removeDateEntry(entryIndex)}
                        className="px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded self-start sm:self-auto"
                      >
                        Remove Date
                      </button>
                    </div>

                    <div className="space-y-3">
                      {entry.timeSlots.map((slot, slotIndex) => (
                        <div key={slotIndex} className="flex items-center gap-4 p-3 bg-white rounded border border-gray-200">
                          <div className="flex-1 grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">Start Time</label>
                              <input
                                type="time"
                                value={slot.startTime}
                                onChange={(e) => updateDateSlot(entryIndex, slotIndex, 'startTime', e.target.value)}
                                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">End Time</label>
                              <input
                                type="time"
                                value={slot.endTime}
                                onChange={(e) => updateDateSlot(entryIndex, slotIndex, 'endTime', e.target.value)}
                                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                              />
                            </div>
                          </div>
                          <button
                            onClick={() => removeDateSlot(entryIndex, slotIndex)}
                            className="px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => addDateSlot(entryIndex)}
                        className="px-3 py-1 text-sm bg-primary-100 text-primary-700 rounded hover:bg-primary-200"
                      >
                        + Add Slot
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 flex justify-end gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Availability'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorAvailabilityPage;

