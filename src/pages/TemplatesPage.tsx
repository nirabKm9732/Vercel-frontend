import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '../components/Container';
import templateService, { PrescriptionTemplate, CreateTemplatePayload } from '../services/templateService';
import medicineService from '../services/medicineService';
import useToastStore from '../store/toastStore';
import { MedicationInput, LabTestInput } from '../services/prescriptionService';
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon, 
  DocumentTextIcon,
  XMarkIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

const TemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToastStore();
  const [templates, setTemplates] = useState<PrescriptionTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PrescriptionTemplate | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [formData, setFormData] = useState<CreateTemplatePayload>({
    name: '',
    description: '',
    diagnosis: '',
    medications: [],
    labTests: [],
    advice: '',
    followUpRequired: false,
    defaultFollowUpDays: 7,
    category: 'general'
  });

  // Medicine search
  const [medicineSearch, setMedicineSearch] = useState('');
  const [medicineResults, setMedicineResults] = useState<any[]>([]);
  const [showMedicineSearch, setShowMedicineSearch] = useState(false);

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'general', label: 'General' },
    { value: 'cardiology', label: 'Cardiology' },
    { value: 'diabetes', label: 'Diabetes' },
    { value: 'hypertension', label: 'Hypertension' },
    { value: 'respiratory', label: 'Respiratory' },
    { value: 'gastroenterology', label: 'Gastroenterology' },
    { value: 'orthopedics', label: 'Orthopedics' },
    { value: 'pediatrics', label: 'Pediatrics' },
    { value: 'gynecology', label: 'Gynecology' },
    { value: 'dermatology', label: 'Dermatology' },
    { value: 'other', label: 'Other' }
  ];

  useEffect(() => {
    fetchTemplates();
  }, [selectedCategory, searchQuery]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await templateService.getAll({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined
      });
      if (response.success && response.data?.templates) {
        setTemplates(response.data.templates);
      }
    } catch (error: any) {
      toast.show(error?.response?.data?.message || 'Failed to load templates', 'error');
    } finally {
      setLoading(false);
    }
  };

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
    setFormData({
      ...formData,
      medications: [...(formData.medications || []), newMed]
    });
    setMedicineSearch('');
    setMedicineResults([]);
    setShowMedicineSearch(false);
  };

  const updateMedication = (index: number, field: keyof MedicationInput, value: any) => {
    const updated = [...(formData.medications || [])];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, medications: updated });
  };

  const removeMedication = (index: number) => {
    setFormData({
      ...formData,
      medications: (formData.medications || []).filter((_, i) => i !== index)
    });
  };

  const addLabTest = () => {
    setFormData({
      ...formData,
      labTests: [...(formData.labTests || []), { testName: '', instructions: '', urgent: false }]
    });
  };

  const updateLabTest = (index: number, field: keyof LabTestInput, value: any) => {
    const updated = [...(formData.labTests || [])];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, labTests: updated });
  };

  const removeLabTest = (index: number) => {
    setFormData({
      ...formData,
      labTests: (formData.labTests || []).filter((_, i) => i !== index)
    });
  };

  const openCreateModal = () => {
    setEditingTemplate(null);
    setFormData({
      name: '',
      description: '',
      diagnosis: '',
      medications: [],
      labTests: [],
      advice: '',
      followUpRequired: false,
      defaultFollowUpDays: 7,
      category: 'general'
    });
    setIsModalOpen(true);
  };

  const openEditModal = (template: PrescriptionTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || '',
      diagnosis: template.diagnosis,
      medications: template.medications || [],
      labTests: template.labTests || [],
      advice: template.advice,
      followUpRequired: template.followUpRequired,
      defaultFollowUpDays: template.defaultFollowUpDays,
      category: template.category
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTemplate) {
        await templateService.update(editingTemplate._id, formData);
        toast.show('Template updated successfully', 'success');
      } else {
        await templateService.create(formData);
        toast.show('Template created successfully', 'success');
      }
      setIsModalOpen(false);
      fetchTemplates();
    } catch (error: any) {
      toast.show(error?.response?.data?.message || 'Failed to save template', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this template?')) {
      return;
    }
    try {
      await templateService.delete(id);
      toast.show('Template deleted successfully', 'success');
      fetchTemplates();
    } catch (error: any) {
      toast.show(error?.response?.data?.message || 'Failed to delete template', 'error');
    }
  };

  const getMedicineName = (medication: MedicationInput, index: number) => {
    if (editingTemplate && editingTemplate.medications[index]) {
      const med = editingTemplate.medications[index] as any;
      if (med.medicine && typeof med.medicine === 'object') {
        return med.medicine.name || 'Unknown Medicine';
      }
    }
    return `Medicine ${index + 1}`;
  };

	return (
		<div className="min-h-screen bg-gray-50 py-8">
			<Container>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Prescription Templates</h1>
            <p className="text-gray-600 mt-1">Create and manage reusable prescription templates</p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
          >
            <PlusIcon className="h-5 w-5" />
            <span>Create Template</span>
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Templates List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
          </div>
        ) : templates.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <DocumentTextIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
            <p className="text-gray-600 mb-4">Create your first prescription template to get started</p>
            <button
              onClick={openCreateModal}
              className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
            >
              Create Template
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <div key={template._id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">{template.name}</h3>
                      <span className="inline-block px-2 py-1 text-xs font-medium bg-primary-100 text-primary-800 rounded">
                        {categories.find(c => c.value === template.category)?.label || template.category}
                      </span>
                    </div>
                  </div>
                  {template.description && (
                    <p className="text-sm text-gray-600 mb-3">{template.description}</p>
                  )}
                  <div className="text-sm text-gray-500 mb-4">
                    <p className="mb-1"><strong>Diagnosis:</strong> {template.diagnosis}</p>
                    <p className="mb-1"><strong>Medications:</strong> {template.medications?.length || 0}</p>
                    <p><strong>Lab Tests:</strong> {template.labTests?.length || 0}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <span className="text-xs text-gray-500">Used {template.usageCount} times</span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openEditModal(template)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded"
                        title="Edit"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(template._id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="Delete"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create/Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingTemplate ? 'Edit Template' : 'Create Template'}
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Template Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="e.g., Common Cold Treatment"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                      required
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      {categories.filter(c => c.value !== 'all').map(cat => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Brief description of when to use this template..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Diagnosis <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.diagnosis}
                    onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                    required
                    rows={3}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Enter diagnosis..."
                  />
                </div>

                {/* Medications */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Medications
                  </label>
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
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    {(formData.medications || []).map((med, index) => (
                      <div key={index} className="border border-gray-300 rounded-md p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-3">
                          <div className="font-medium text-gray-900">
                            {getMedicineName(med, index)}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeMedication(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Lab Tests */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Lab Tests
                    </label>
                    <button
                      type="button"
                      onClick={addLabTest}
                      className="text-sm text-primary-600 hover:text-primary-700"
                    >
                      + Add Lab Test
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(formData.labTests || []).map((test, index) => (
                      <div key={index} className="border border-gray-300 rounded-md p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-medium text-gray-900">Lab Test {index + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeLabTest(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Test Name</label>
                            <input
                              type="text"
                              value={test.testName}
                              onChange={(e) => updateLabTest(index, 'testName', e.target.value)}
                              placeholder="e.g., Complete Blood Count"
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Test Code</label>
                            <input
                              type="text"
                              value={test.testCode || ''}
                              onChange={(e) => updateLabTest(index, 'testCode', e.target.value)}
                              placeholder="e.g., CBC"
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs text-gray-600 mb-1">Instructions</label>
                            <input
                              type="text"
                              value={test.instructions || ''}
                              onChange={(e) => updateLabTest(index, 'instructions', e.target.value)}
                              placeholder="Special instructions..."
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            />
                          </div>
                          <div>
                            <label className="flex items-center text-xs text-gray-600">
                              <input
                                type="checkbox"
                                checked={test.urgent || false}
                                onChange={(e) => updateLabTest(index, 'urgent', e.target.checked)}
                                className="mr-2"
                              />
                              Urgent
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Advice <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.advice}
                    onChange={(e) => setFormData({ ...formData, advice: e.target.value })}
                    required
                    rows={3}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Enter advice for the patient..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="followUp"
                      checked={formData.followUpRequired}
                      onChange={(e) => setFormData({ ...formData, followUpRequired: e.target.checked })}
                      className="mr-2"
                    />
                    <label htmlFor="followUp" className="text-sm text-gray-700">
                      Follow-up Required
                    </label>
                  </div>
                  {formData.followUpRequired && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Default Follow-up Days
                      </label>
                      <input
                        type="number"
                        value={formData.defaultFollowUpDays}
                        onChange={(e) => setFormData({ ...formData, defaultFollowUpDays: parseInt(e.target.value) || 7 })}
                        min="1"
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                  >
                    {editingTemplate ? 'Update Template' : 'Create Template'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
			</Container>
		</div>
	);
};

export default TemplatesPage;
