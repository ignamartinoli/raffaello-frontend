import { useState } from 'react';
import { Card, CardContent } from './ui/Card';
import { Building2, User, Calendar, RefreshCw, Edit2, Save, X, Trash2 } from 'lucide-react';

export const ContractCard = ({ contract, isAdmin, onUpdate, onDelete, users, apartments }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formData, setFormData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Present';
    const [year, month] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: 'numeric',
    }).format(date);
  };

  const isActive = !contract.end_date;

  const getMonthYear = (dateStr) => {
    if (!dateStr) return { month: '', year: '' };
    const [year, month] = dateStr.split('-').map(Number);
    return {
      month: month,
      year: year,
    };
  };

  const handleEdit = () => {
    const startDate = getMonthYear(contract.start_date);
    const endDate = getMonthYear(contract.end_date);

    setFormData({
      user_id: contract.user_id,
      apartment_id: contract.apartment_id,
      start_month: startDate.month,
      start_year: startDate.year,
      end_month: endDate.month,
      end_year: endDate.year,
      adjustment_months: contract.adjustment_months,
    });
    setIsEditing(true);
    setError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: ['user_id', 'apartment_id', 'start_month', 'start_year', 'end_month', 'end_year', 'adjustment_months'].includes(name)
        ? parseInt(value) || ''
        : value,
    });
  };

  const handleSave = async () => {
    setError('');

    if (!formData.user_id || !formData.apartment_id || !formData.start_month || !formData.start_year || !formData.adjustment_months) {
      setError('All required fields must be filled');
      return;
    }

    setIsSaving(true);
    try {
      const submitData = {
        user_id: formData.user_id,
        apartment_id: formData.apartment_id,
        start_month: formData.start_month,
        start_year: formData.start_year,
        end_month: formData.end_month || null,
        end_year: formData.end_year || null,
        adjustment_months: formData.adjustment_months,
      };
      await onUpdate(contract.id, submitData);
      setIsEditing(false);
      setFormData(null);
    } catch (err) {
      let errorMessage = 'Failed to update contract';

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
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData(null);
    setError('');
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
    setError('');
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    setError('');
    try {
      await onDelete(contract.id);
      // If successful, the card will be removed from the list
    } catch (err) {
      let errorMessage = 'Failed to delete contract';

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

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  if (showDeleteConfirm) {
    return (
      <Card className="hover:shadow-xl transition-shadow border-2 border-red-500">
        <CardContent className="p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Contract</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete the contract for <strong>{contract.apartment.floor} {contract.apartment.letter}</strong> with <strong>{contract.user.name}</strong>? This action cannot be undone.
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

  if (isEditing && formData) {
    return (
      <Card className="hover:shadow-xl transition-shadow">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-bold text-gray-900">Edit Contract</h3>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                <Save size={18} />
              </button>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="p-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs mb-3">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Tenant</label>
              <select
                name="user_id"
                value={formData.user_id}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Apartment</label>
              <select
                name="apartment_id"
                value={formData.apartment_id}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {apartments.map((apt) => (
                  <option key={apt.id} value={apt.id}>{apt.floor} {apt.letter}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  name="start_month"
                  value={formData.start_month}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  name="start_year"
                  value={formData.start_year}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  name="end_month"
                  value={formData.end_month}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">-</option>
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  name="end_year"
                  value={formData.end_year || ''}
                  onChange={handleChange}
                  placeholder="Year"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Adjustment Months</label>
              <input
                type="number"
                name="adjustment_months"
                value={formData.adjustment_months}
                onChange={handleChange}
                min="1"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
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
        {/* Header: Apartment */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Building2 size={24} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900">
                {contract.apartment.floor} {contract.apartment.letter}
              </h2>
              <p className="text-xs text-gray-500">Apartment</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isActive && (
              <span className="px-3 py-1 text-xs font-semibold text-green-700 bg-green-100 rounded-full">
                Active
              </span>
            )}
            {isAdmin && (
              <div className="flex gap-1">
                <button
                  onClick={handleEdit}
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Edit contract"
                >
                  <Edit2 size={18} />
                </button>
                <button
                  onClick={handleDeleteClick}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete contract"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tenant Info */}
        <div className="border-t border-gray-100 pt-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <User size={18} className="text-gray-500" />
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {contract.user.name}
              </p>
              <p className="text-xs text-gray-500">{contract.user.email}</p>
            </div>
          </div>
        </div>

        {/* Contract Details */}
        <div className="space-y-3 border-t border-gray-100 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar size={16} />
              <span>Start Date</span>
            </div>
            <span className="text-sm font-medium text-gray-900">
              {formatDate(contract.start_date)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar size={16} />
              <span>End Date</span>
            </div>
            <span className="text-sm font-medium text-gray-900">
              {formatDate(contract.end_date)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <RefreshCw size={16} />
              <span>Adjustment Period</span>
            </div>
            <span className="text-sm font-medium text-gray-900">
              {contract.adjustment_months} {contract.adjustment_months === 1 ? 'month' : 'months'}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
