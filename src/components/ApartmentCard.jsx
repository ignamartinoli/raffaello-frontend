import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/Card';
import { Building2, Edit2, Save, X, User, Trash2 } from 'lucide-react';
import { api } from '../services/api';

export const ApartmentCard = ({ apartment, isAdmin, onUpdate, onDelete, token }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(apartment);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');
  const [currentTenant, setCurrentTenant] = useState(null);
  const [loadingTenant, setLoadingTenant] = useState(true);

  useEffect(() => {
    fetchCurrentTenant();
  }, [apartment.id, token]);

  const fetchCurrentTenant = async () => {
    try {
      const data = await api.get(`/api/v1/contracts?active=true&apartment=${apartment.id}`, token);
      if (data.items && data.items.length > 0) {
        setCurrentTenant(data.items[0].user);
      } else {
        setCurrentTenant(null);
      }
    } catch (err) {
      console.error('Failed to fetch current tenant:', err);
    } finally {
      setLoadingTenant(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || 0 : value,
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError('');
    try {
      await onUpdate(apartment.id, formData);
      setIsEditing(false);
    } catch (error) {
      let errorMessage = 'Failed to update apartment';

      if (error.message) {
        try {
          const parsed = JSON.parse(error.message);
          if (parsed.detail && Array.isArray(parsed.detail)) {
            errorMessage = parsed.detail.map(err => err.msg).join(', ');
          } else if (typeof parsed.detail === 'string') {
            errorMessage = parsed.detail;
          }
        } catch {
          errorMessage = error.message;
        }
      }

      setError(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(apartment);
    setError('');
    setIsEditing(false);
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
    setError('');
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    setError('');
    try {
      await onDelete(apartment.id);
      // If successful, the card will be removed from the list
    } catch (err) {
      let errorMessage = 'Failed to delete apartment';

      if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.detail) {
            if (typeof parsed.detail === 'string') {
              errorMessage = parsed.detail;
            } else if (Array.isArray(parsed.detail)) {
              errorMessage = parsed.detail.map(e => e.msg).join(', ');
            }
          }
        } catch {
          errorMessage = err.message;
        }
      }

      setError(errorMessage);
      // Don't close the confirmation dialog on error
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setError('');
  };

  if (showDeleteConfirm) {
    return (
      <Card className="hover:shadow-xl transition-shadow border-2 border-red-500">
        <CardContent className="p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Apartment</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete apartment <strong>{apartment.floor} {apartment.letter}</strong>? This action cannot be undone.
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs mb-4">
                {error}
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
              <button
                onClick={handleDeleteCancel}
                disabled={isDeleting}
                className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isEditing) {
    return (
      <Card className="hover:shadow-xl transition-shadow">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Edit Apartment</h2>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                <Save size={20} />
              </button>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="p-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Floor
                </label>
                <input
                  type="number"
                  name="floor"
                  value={formData.floor}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Letter
                </label>
                <input
                  type="text"
                  name="letter"
                  value={formData.letter}
                  onChange={handleChange}
                  maxLength={1}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="is_mine"
                checked={formData.is_mine}
                onChange={handleChange}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label className="ml-2 text-sm font-medium text-gray-700">
                Is Mine
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ecogas
              </label>
              <input
                type="number"
                name="ecogas"
                value={formData.ecogas}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                EPEC Client
              </label>
              <input
                type="number"
                name="epec_client"
                value={formData.epec_client}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                EPEC Contract
              </label>
              <input
                type="number"
                name="epec_contract"
                value={formData.epec_contract}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Water
              </label>
              <input
                type="number"
                name="water"
                value={formData.water}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-xl transition-shadow">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Building2 size={24} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900">
                {apartment.floor} {apartment.letter}
              </h2>
              {isAdmin && apartment.is_mine && (
                <span className="inline-block mt-1 px-2 py-1 text-xs font-semibold text-green-700 bg-green-100 rounded-full">
                  Owned
                </span>
              )}
            </div>
          </div>
          {isAdmin && (
            <div className="flex gap-1">
              <button
                onClick={() => setIsEditing(true)}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="Edit apartment"
              >
                <Edit2 size={20} />
              </button>
              <button
                onClick={handleDeleteClick}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete apartment"
              >
                <Trash2 size={20} />
              </button>
            </div>
          )}
        </div>

        {/* Current Tenant */}
        {!loadingTenant && (
          <div className="mb-4 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <User size={16} className="text-gray-500" />
              <span className="text-sm text-gray-900">
                {currentTenant ? currentTenant.name : 'Vacant'}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Ecogas</span>
            <span className="text-sm font-medium text-gray-900">{apartment.ecogas}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">EPEC Client</span>
            <span className="text-sm font-medium text-gray-900">{apartment.epec_client}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">EPEC Contract</span>
            <span className="text-sm font-medium text-gray-900">{apartment.epec_contract}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Water</span>
            <span className="text-sm font-medium text-gray-900">{apartment.water}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
