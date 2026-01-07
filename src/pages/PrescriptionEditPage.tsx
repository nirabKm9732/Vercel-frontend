import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import prescriptionService, { MedicationInput, LabTestInput } from '../services/prescriptionService';
import medicineService from '../services/medicineService';
import useToastStore from '../store/toastStore';
import Container from '../components/Container';
import { useAuthStore } from '../store/authStore';

const PrescriptionEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToastStore();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prescription, setPrescription] = useState<any>(null);
  
  // Form state
  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('');
  const [medications, setMedications] = useState<MedicationInput[]>([]);
  const [labTests, setLabTests] = useState<LabTestInput[]>([]);
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [prescriptionImage, setPrescriptionImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  // Medicine search
  const [medicineSearch, setMedicineSearch] = useState('');
  const [medicineResults, setMedicineResults] = useState<any[]>([]);
  const [showMedicineSearch, setShowMedicineSearch] = useState(false);

  useEffect(() => {
    if (!id) {
      toast.show('Prescription ID is required', 'error');
      navigate('/dashboard');
      return;
    }

    const loadPrescription = async () => {
      try {
        setLoading(true);
        const res = await prescriptionService.getById(id);
        const pres = res.data?.prescription;
        
        if (!pres) {
          toast.show('Prescription not found', 'error');
          navigate('/dashboard');
          return;
        }

        // Check if user is the doctor
        const doctorId = pres.doctor._id || pres.doctor;
        if (user?._id !== doctorId && user?.role !== 'admin') {
          toast.show('Access denied', 'error');
          navigate('/dashboard');
          return;
        }

        setPrescription(pres);
        setDiagnosis(pres.diagnosis || '');
        setAdvice(pres.advice || '');
        
        // Map medications to ensure proper format
        const mappedMedications = (pres.medications || []).map((med: any) => ({
          medicine: med.medicine?._id || med.medicine || '',
          dosage: med.dosage || '',
          frequency: med.frequency || 'twice_daily',
          customFrequency: med.customFrequency || '',
          duration: med.duration || '',
          instructions: med.instructions || '',
          beforeFood: med.beforeFood || false,
          afterFood: med.afterFood || false,
        }));
        setMedications(mappedMedications);
        
        setLabTests(pres.labTests || []);
        setFollowUpRequired(pres.followUpRequired || false);
        setFollowUpDate(pres.followUpDate ? new Date(pres.followUpDate).toISOString().split('T')[0] : '');
        setValidUntil(pres.validUntil ? new Date(pres.validUntil).toISOString().split('T')[0] : '');
        setImagePreview(pres.prescriptionImage || '');
      } catch (err: any) {
        console.error('Error loading prescription:', err);
        toast.show(err?.response?.data?.message || 'Failed to load prescription', 'error');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    loadPrescription();
  }, [id, navigate, toast, user]);

  const searchMedicines = async (query: string) => {
    if (query.length < 2) {
      setMedicineResults([]);
      return;
    }
    try {
      const res = await medicineService.search(query, 10);
      setMedicineResults(res.data?.medicines || []);
    } catch (err) {
      console.error('Error searching medicines:', err);
    }
  };

  const addMedication = (medicine: any) => {
    const newMed: MedicationInput = {
      medicine: medicine._id,
      dosage: '',
      frequency: 'twice_daily',
      duration: '',
      instructions: '',
      beforeFood: false,
      afterFood: false,
    };
    setMedications([...medications, newMed]);
    setMedicineSearch('');
    setMedicineResults([]);
    setShowMedicineSearch(false);
  };

  // Close medicine search when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.medicine-search-container')) {
        setShowMedicineSearch(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const updateMedication = (index: number, field: keyof MedicationInput, value: any) => {
    const updated = [...medications];
    updated[index] = { ...updated[index], [field]: value };
    setMedications(updated);
  };

  const removeMedication = (index: number) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const addLabTest = () => {
    setLabTests([...labTests, { testName: '', instructions: '', urgent: false }]);
  };

  const updateLabTest = (index: number, field: keyof LabTestInput, value: any) => {
    const updated = [...labTests];
    updated[index] = { ...updated[index], [field]: value };
    setLabTests(updated);
  };

  const removeLabTest = (index: number) => {
    setLabTests(labTests.filter((_, i) => i !== index));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPrescriptionImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!diagnosis.trim()) {
      toast.show('Diagnosis is required', 'warning');
      return;
    }

    if (!advice.trim()) {
      toast.show('Advice is required', 'warning');
      return;
    }

    try {
      setSaving(true);

      // Update prescription data
      const updateData: any = {
        diagnosis,
        advice,
        medications,
        labTests,
        followUpRequired,
      };

      if (followUpRequired && followUpDate) {
        updateData.followUpDate = followUpDate;
      }

      if (validUntil) {
        updateData.validUntil = validUntil;
      }

      await prescriptionService.update(id!, updateData);

      // Upload image if provided
      if (prescriptionImage) {
        await prescriptionService.uploadImage(id!, prescriptionImage);
      }

      toast.show('Prescription updated successfully', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Error updating prescription:', err);
      toast.show(err?.response?.data?.message || 'Failed to update prescription', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">Edit Prescription</h1>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-gray-600 hover:text-gray-800"
            >
              Cancel
            </button>
          </div>

          {prescription && (
            <div className="mb-4 text-sm text-gray-600">
              <p>Patient: {prescription.patient?.firstName} {prescription.patient?.lastName}</p>
              <p>Appointment Date: {new Date(prescription.appointment?.appointmentDate || Date.now()).toLocaleDateString()}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Diagnosis */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Diagnosis <span className="text-red-500">*</span>
              </label>
              <textarea
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                required
                rows={3}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Enter diagnosis..."
              />
            </div>

            {/* Medications */}
            <div>
              <div className="mb-3">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Medications</label>
                </div>
                <div className="relative medicine-search-container mb-3">
                  <input
                    type="text"
                    value={medicineSearch}
                    onChange={(e) => {
                      setMedicineSearch(e.target.value);
                      searchMedicines(e.target.value);
                      setShowMedicineSearch(true);
                    }}
                    onFocus={() => {
                      if (medicineSearch.length >= 2) {
                        setShowMedicineSearch(true);
                      }
                    }}
                    placeholder="Search medicines to add..."
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  />
                  {showMedicineSearch && medicineResults.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {medicineResults.map((med) => (
                        <button
                          key={med._id}
                          type="button"
                          onClick={() => addMedication(med)}
                          className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-200 last:border-b-0"
                        >
                          <div className="font-medium">{med.name}</div>
                          {med.genericName && (
                            <div className="text-sm text-gray-600">{med.genericName}</div>
                          )}
                          {med.manufacturer && (
                            <div className="text-xs text-gray-500">{med.manufacturer}</div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {medications.length === 0 && (
                  <p className="text-sm text-gray-500 italic">No medications added yet. Search above to add medicines.</p>
                )}
                {medications.map((med, index) => {
                  // Try to get medicine name from prescription data or from medicine ID
                  const medicineData = prescription?.medications?.[index]?.medicine;
                  const medicineName = medicineData?.name || medicineData || `Medicine ${index + 1}`;
                  
                  return (
                    <div key={index} className="border border-gray-300 rounded-md p-4 bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-medium text-gray-900">
                          {typeof medicineName === 'string' ? medicineName : (medicineName?.name || `Medicine ${index + 1}`)}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMedication(index)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Dosage</label>
                          <input
                            type="text"
                            value={med.dosage}
                            onChange={(e) => updateMedication(index, 'dosage', e.target.value)}
                            required
                            placeholder="e.g., 500mg"
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Frequency</label>
                          <select
                            value={med.frequency}
                            onChange={(e) => updateMedication(index, 'frequency', e.target.value)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                          >
                            <option value="once_daily">Once Daily</option>
                            <option value="twice_daily">Twice Daily</option>
                            <option value="thrice_daily">Thrice Daily</option>
                            <option value="four_times_daily">Four Times Daily</option>
                            <option value="as_needed">As Needed</option>
                            <option value="custom">Custom</option>
                          </select>
                        </div>
                        {med.frequency === 'custom' && (
                          <div className="md:col-span-2">
                            <label className="block text-xs text-gray-600 mb-1">Custom Frequency</label>
                            <input
                              type="text"
                              value={med.customFrequency || ''}
                              onChange={(e) => updateMedication(index, 'customFrequency', e.target.value)}
                              placeholder="e.g., Every 6 hours"
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Duration</label>
                          <input
                            type="text"
                            value={med.duration}
                            onChange={(e) => updateMedication(index, 'duration', e.target.value)}
                            required
                            placeholder="e.g., 7 days"
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs text-gray-600 mb-1">Instructions</label>
                          <input
                            type="text"
                            value={med.instructions || ''}
                            onChange={(e) => updateMedication(index, 'instructions', e.target.value)}
                            placeholder="Additional instructions..."
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                          />
                        </div>
                        <div className="flex gap-4">
                          <label className="flex items-center text-xs text-gray-600">
                            <input
                              type="checkbox"
                              checked={med.beforeFood || false}
                              onChange={(e) => updateMedication(index, 'beforeFood', e.target.checked)}
                              className="mr-1"
                            />
                            Before Food
                          </label>
                          <label className="flex items-center text-xs text-gray-600">
                            <input
                              type="checkbox"
                              checked={med.afterFood || false}
                              onChange={(e) => updateMedication(index, 'afterFood', e.target.checked)}
                              className="mr-1"
                            />
                            After Food
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lab Tests */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">Lab Tests</label>
                <button
                  type="button"
                  onClick={addLabTest}
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  + Add Lab Test
                </button>
              </div>
              <div className="space-y-3">
                {labTests.map((test, index) => (
                  <div key={index} className="border border-gray-300 rounded-md p-3 flex items-center gap-3">
                    <input
                      type="text"
                      value={test.testName}
                      onChange={(e) => updateLabTest(index, 'testName', e.target.value)}
                      placeholder="Test name"
                      className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
                    />
                    <input
                      type="text"
                      value={test.testCode || ''}
                      onChange={(e) => updateLabTest(index, 'testCode', e.target.value)}
                      placeholder="Test code (optional)"
                      className="w-32 border border-gray-300 rounded px-2 py-1 text-sm"
                    />
                    <label className="flex items-center text-xs text-gray-600">
                      <input
                        type="checkbox"
                        checked={test.urgent || false}
                        onChange={(e) => updateLabTest(index, 'urgent', e.target.checked)}
                        className="mr-1"
                      />
                      Urgent
                    </label>
                    <button
                      type="button"
                      onClick={() => removeLabTest(index)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Advice */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Advice <span className="text-red-500">*</span>
              </label>
              <textarea
                value={advice}
                onChange={(e) => setAdvice(e.target.value)}
                required
                rows={4}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Enter advice for the patient..."
              />
            </div>

            {/* Follow Up */}
            <div className="flex items-center gap-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={followUpRequired}
                  onChange={(e) => setFollowUpRequired(e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">Follow-up Required</span>
              </label>
              {followUpRequired && (
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="border border-gray-300 rounded px-3 py-2 text-sm"
                />
              )}
            </div>

            {/* Valid Until */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Valid Until</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            {/* Prescription Image */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Prescription Image</label>
              {imagePreview && (
                <img src={imagePreview} alt="Prescription" className="mb-2 max-w-xs rounded border" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Prescription'}
              </button>
            </div>
          </form>
        </div>
      </Container>
    </div>
  );
};

export default PrescriptionEditPage;

