import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/Card';
import { CheckCircle, Eye, EyeOff, AlertTriangle, Edit2, Save, X, Send, Trash2 } from 'lucide-react';
import { api } from '../services/api';

export const ChargeCard = ({ charge, isAdmin, showOverdueWarning = false, onUpdate, onDelete, apartments, contracts, token }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { contract, rent, expenses, municipal_tax, provincial_tax, water_bill, payment_date, is_visible, period, is_adjusted } = charge;
  const { apartment } = contract;

  const total = rent + expenses + municipal_tax + provincial_tax + water_bill;

  // Initialize form data when editing starts
  useEffect(() => {
    if (isEditing && !formData) {
      const [year, month] = period.split('-').map(Number);
      setFormData({
        contract_id: contract.id,
        apartment_id: apartment.id,
        month: month,
        year: year,
        rent: rent,
        expenses: expenses,
        municipal_tax: municipal_tax,
        provincial_tax: provincial_tax,
        water_bill: water_bill,
        is_adjusted: is_adjusted,
        is_visible: is_visible,
        payment_date: payment_date || '',
      });
    }
  }, [isEditing]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(amount);
  };

  const formatPeriod = (periodStr) => {
    const [year, month] = periodStr.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(date);
  };

  const formatPaymentDate = (dateStr) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  // Check if charge is overdue (previous to current month and unpaid)
  const isOverdue = () => {
    if (payment_date || !showOverdueWarning) return false;

    const [chargeYear, chargeMonth] = period.split('-').map(Number);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    return chargeYear < currentYear || (chargeYear === currentYear && chargeMonth < currentMonth);
  };

  const overdue = isOverdue();

  const handleEdit = () => {
    setIsEditing(true);
    setError('');
    setSuccessMessage('');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox'
        ? checked
        : ['rent', 'expenses', 'municipal_tax', 'provincial_tax', 'water_bill'].includes(name)
          ? parseFloat(value) || 0
          : value || null,
    });
  };

  const handleApartmentChange = (apartmentId) => {
    // Find the active contract for this apartment
    const newContract = contracts.find(c => c.apartment_id === parseInt(apartmentId));
    if (newContract) {
      setFormData({
        ...formData,
        apartment_id: parseInt(apartmentId),
        contract_id: newContract.id,
      });
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccessMessage('');
    setIsSaving(true);

    try {
      // Prepare data for API - exclude apartment_id, include contract_id
      const submitData = {
        contract_id: formData.contract_id,
        month: formData.month,
        year: formData.year,
        rent: formData.rent,
        expenses: formData.expenses,
        municipal_tax: formData.municipal_tax,
        provincial_tax: formData.provincial_tax,
        water_bill: formData.water_bill,
        is_adjusted: formData.is_adjusted,
        is_visible: formData.is_visible,
        payment_date: formData.payment_date || null,
      };

      await onUpdate(charge.id, submitData);
      setIsEditing(false);
      setFormData(null);
    } catch (err) {
      let errorMessage = 'Failed to update charge';

      if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.detail && Array.isArray(parsed.detail)) {
            errorMessage = parsed.detail.map(e => e.msg).join(', ');
          } else if (typeof parsed.detail === 'string') {
            errorMessage = parsed.detail;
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
    setSuccessMessage('');
  };

  const handleSendEmail = async () => {
    setError('');
    setSuccessMessage('');
    setIsSending(true);

    try {
      const response = await api.post(`/api/v1/charges/${charge.id}/send-email`, {}, token);
      setSuccessMessage(response.message || 'Email sent successfully');

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage('');
      }, 3000);
    } catch (err) {
      let errorMessage = 'Failed to send email';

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

      // Clear error message after 3 seconds
      setTimeout(() => {
        setError('');
      }, 3000);
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
    setError('');
    setSuccessMessage('');
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    setError('');
    setSuccessMessage('');
    try {
      await onDelete(charge.id);
      // If successful, the card will be removed from the list
    } catch (err) {
      let errorMessage = 'Failed to delete charge';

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

  // Filter apartments that have active contracts
  const apartmentsWithContracts = apartments?.filter(apt =>
    contracts?.some(c => c.apartment_id === apt.id)
  ) || [];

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
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Charge</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete the charge for <strong>{apartment.floor} {apartment.letter}</strong> ({formatPeriod(period)})? This action cannot be undone.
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
            <h3 className="text-lg font-bold text-gray-900">Edit Charge</h3>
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
              <label className="block text-xs font-medium text-gray-700 mb-1">Apartment</label>
              <select
                value={formData.apartment_id}
                onChange={(e) => handleApartmentChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {apartmentsWithContracts.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.floor} {apt.letter}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Rent</label>
              <input
                type="number"
                name="rent"
                value={formData.rent}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Expenses</label>
              <input
                type="number"
                name="expenses"
                value={formData.expenses}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Municipal Tax</label>
              <input
                type="number"
                name="municipal_tax"
                value={formData.municipal_tax}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Provincial Tax</label>
              <input
                type="number"
                name="provincial_tax"
                value={formData.provincial_tax}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Water Bill</label>
              <input
                type="number"
                name="water_bill"
                value={formData.water_bill}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Payment Date</label>
              <input
                type="date"
                name="payment_date"
                value={formData.payment_date || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div className="flex gap-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_adjusted"
                  checked={formData.is_adjusted}
                  onChange={handleChange}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label className="ml-2 text-xs font-medium text-gray-700">
                  Is Adjusted
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_visible"
                  checked={formData.is_visible}
                  onChange={handleChange}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label className="ml-2 text-xs font-medium text-gray-700">
                  Is Visible
                </label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`hover:shadow-xl transition-shadow ${overdue ? 'border-2 border-red-500' : ''}`}>
      <CardContent className="p-6">
        {/* Success/Error Messages */}
        {successMessage && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-xs mb-3">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs mb-3">
            {error}
          </div>
        )}

        {/* Header: Apartment and Period */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-3xl font-bold text-gray-900">
                {apartment.floor} {apartment.letter}
              </h2>
              {overdue && (
                <div className="relative group">
                  <AlertTriangle size={24} className="text-red-600" />
                  <div className="absolute left-0 top-full mt-1 hidden group-hover:block bg-gray-900 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-10">
                    Overdue payment
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-sm text-gray-500">{formatPeriod(period)}</p>
              {is_adjusted && (
                <span className="px-2 py-0.5 text-xs font-semibold text-orange-700 bg-orange-100 rounded-full">
                  Adjusted
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <>
                <div className="text-gray-400">
                  {is_visible ? <Eye size={20} /> : <EyeOff size={20} />}
                </div>
                <button
                  onClick={handleSendEmail}
                  disabled={isSending || !is_visible}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={is_visible ? "Send email" : "Charge not visible"}
                >
                  <Send size={18} />
                </button>
                {onUpdate && apartments && contracts && (
                  <button
                    onClick={handleEdit}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Edit charge"
                  >
                    <Edit2 size={18} />
                  </button>
                )}
                {onDelete && !showOverdueWarning && (
                  <button
                    onClick={handleDeleteClick}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete charge"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Charges Breakdown */}
        <div className="space-y-2 mb-4 border-t border-gray-100 pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Rent</span>
            <span className="font-medium text-gray-900">{formatCurrency(rent)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Expenses</span>
            <span className="font-medium text-gray-900">{formatCurrency(expenses)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Municipal Tax</span>
            <span className="font-medium text-gray-900">{formatCurrency(municipal_tax)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Provincial Tax</span>
            <span className="font-medium text-gray-900">{formatCurrency(provincial_tax)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Water Bill</span>
            <span className="font-medium text-gray-900">{formatCurrency(water_bill)}</span>
          </div>
        </div>

        {/* Total */}
        <div className="border-t-2 border-gray-200 pt-4 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-700">Total</span>
            <span className={`text-2xl font-bold ${overdue ? 'text-red-600' : 'text-blue-600'}`}>
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        {/* Payment Status */}
        <div className="flex items-center">
          {payment_date ? (
            <div className="group relative flex items-center text-green-600">
              <CheckCircle size={20} className="mr-2" />
              <span className="text-sm font-medium">Paid</span>

              {/* Tooltip */}
              <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block bg-gray-900 text-white text-xs rounded py-1 px-2 whitespace-nowrap">
                {formatPaymentDate(payment_date)}
              </div>
            </div>
          ) : (
            <div className={`flex items-center ${overdue ? 'text-red-600' : 'text-gray-400'}`}>
              <div className={`w-5 h-5 border-2 ${overdue ? 'border-red-600' : 'border-gray-300'} rounded mr-2`}></div>
              <span className="text-sm font-medium">{overdue ? 'Overdue' : 'Unpaid'}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
