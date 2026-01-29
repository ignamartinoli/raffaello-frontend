import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ChargeCard } from '../components/ChargeCard';
import { api } from '../services/api';
import { ChevronLeft, ChevronRight, Plus, Send } from 'lucide-react';

export const ChargesPage = () => {
  const { user, token } = useAuth();
  const [charges, setCharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Period selector
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Send all state
  const [isSendingAll, setIsSendingAll] = useState(false);
  const [sendAllMessage, setSendAllMessage] = useState('');

  // Data for editing
  const [apartments, setApartments] = useState([]);
  const [contracts, setContracts] = useState([]);

  const isAdmin = user?.role?.name === 'admin';

  useEffect(() => {
    fetchCharges();
  }, [selectedMonth, selectedYear, token]);

  useEffect(() => {
    if (isAdmin) {
      fetchApartmentsAndContracts();
    }
  }, [isAdmin, token]);

  const fetchCharges = async () => {
    setLoading(true);
    try {
      const data = await api.get(`/api/v1/charges?year=${selectedYear}&month=${selectedMonth}`, token);
      setCharges(data);
    } catch (err) {
      setError('Failed to load charges');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchApartmentsAndContracts = async () => {
    try {
      const [apartmentsData, contractsData] = await Promise.all([
        api.get('/api/v1/apartments', token),
        api.get('/api/v1/contracts?active=true', token),
      ]);

      setApartments(apartmentsData);
      setContracts(contractsData.items);
    } catch (err) {
      console.error('Failed to load apartments and contracts:', err);
    }
  };

  const handleCreateCharge = async (chargeData) => {
    try {
      await api.post('/api/v1/charges', chargeData, token);
      setShowCreateForm(false);
      await fetchCharges();
    } catch (err) {
      console.error('Failed to create charge:', err);
      throw err;
    }
  };

  const handleUpdateCharge = async (chargeId, chargeData) => {
    try {
      await api.put(`/api/v1/charges/${chargeId}`, chargeData, token);
      await fetchCharges();
    } catch (err) {
      console.error('Failed to update charge:', err);
      throw err;
    }
  };

  const handleDeleteCharge = async (chargeId) => {
    try {
      await api.delete(`/api/v1/charges/${chargeId}`, token);
      await fetchCharges();
    } catch (err) {
      console.error('Failed to delete charge:', err);
      throw err;
    }
  };

  const handleSendAll = async () => {
    setSendAllMessage('');
    setIsSendingAll(true);

    try {
      // Filter only visible charges
      const visibleCharges = charges.filter(charge => charge.is_visible);

      if (visibleCharges.length === 0) {
        setSendAllMessage('No visible charges to send');
        setTimeout(() => setSendAllMessage(''), 3000);
        setIsSendingAll(false);
        return;
      }

      // Send emails for all visible charges
      const results = await Promise.allSettled(
        visibleCharges.map(charge =>
          api.post(`/api/v1/charges/${charge.id}/send-email`, {}, token)
        )
      );

      const successful = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      if (failed === 0) {
        setSendAllMessage(`Successfully sent ${successful} email${successful !== 1 ? 's' : ''}`);
      } else {
        setSendAllMessage(`Sent ${successful} email${successful !== 1 ? 's' : ''}, ${failed} failed`);
      }

      setTimeout(() => setSendAllMessage(''), 5000);
    } catch (err) {
      setSendAllMessage('Failed to send emails');
      setTimeout(() => setSendAllMessage(''), 3000);
    } finally {
      setIsSendingAll(false);
    }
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

  const handlePreviousMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const handleToday = () => {
    const today = new Date();
    setSelectedMonth(today.getMonth() + 1);
    setSelectedYear(today.getFullYear());
  };

  const isCurrentMonth = selectedMonth === currentDate.getMonth() + 1 && selectedYear === currentDate.getFullYear();
  const visibleChargesCount = charges.filter(c => c.is_visible).length;

  return (
    <>
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Charges</h2>
            <p className="text-sm text-gray-600 mt-1">
              {charges.length} {charges.length === 1 ? 'charge' : 'charges'} for this period
              {isAdmin && visibleChargesCount > 0 && (
                <span className="ml-2">({visibleChargesCount} visible)</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Create Charge Button */}
            {isAdmin && (
              <>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
                >
                  <Plus size={20} />
                  Create Charge
                </button>

                {/* Send All Button */}
                <button
                  onClick={handleSendAll}
                  disabled={isSendingAll || visibleChargesCount === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  title={visibleChargesCount === 0 ? "No visible charges to send" : "Send all visible charges"}
                >
                  <Send size={20} />
                  {isSendingAll ? 'Sending...' : 'Send All'}
                </button>
              </>
            )}

            {/* Period Selector */}
            <div className="flex items-center gap-2 bg-white rounded-lg shadow p-2">
              {!isCurrentMonth && (
                <button
                  onClick={handleToday}
                  className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mr-2"
                >
                  Today
                </button>
              )}

              <button
                onClick={handlePreviousMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Previous month"
              >
                <ChevronLeft size={20} />
              </button>

              <div className="flex items-center gap-2">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value) || selectedYear)}
                  min="2000"
                  max="2100"
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>

              <button
                onClick={handleNextMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Next month"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Send All Message */}
        {sendAllMessage && (
          <div className={`px-4 py-3 rounded-lg text-sm ${sendAllMessage.includes('failed') || sendAllMessage.includes('No visible')
            ? 'bg-yellow-50 border border-yellow-200 text-yellow-700'
            : 'bg-green-50 border border-green-200 text-green-700'
            }`}>
            {sendAllMessage}
          </div>
        )}

        {/* Create Form */}
        {showCreateForm && (
          <CreateChargeForm
            month={selectedMonth}
            year={selectedYear}
            onSubmit={handleCreateCharge}
            onCancel={() => setShowCreateForm(false)}
            token={token}
          />
        )}
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="text-gray-600">Loading charges...</div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {charges.map((charge) => (
            <ChargeCard
              key={charge.id}
              charge={charge}
              isAdmin={isAdmin}
              onUpdate={handleUpdateCharge}
              onDelete={handleDeleteCharge}
              apartments={apartments}
              contracts={contracts}
              token={token}
            />
          ))}
        </div>
      )}

      {!loading && !error && charges.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No charges found for this period.</p>
        </div>
      )}
    </>
  );
};

// Create Charge Form Component
const CreateChargeForm = ({ month, year, onSubmit, onCancel, token }) => {
  const [apartments, setApartments] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [selectedApartmentId, setSelectedApartmentId] = useState('');
  const [autoFillMessage, setAutoFillMessage] = useState('');
  const [loadingApartments, setLoadingApartments] = useState(true);
  const [loadingPrevious, setLoadingPrevious] = useState(false);
  const [showAdjustmentWarning, setShowAdjustmentWarning] = useState(false);
  const [adjustmentContractId, setAdjustmentContractId] = useState(null);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestedValue, setSuggestedValue] = useState(null);

  const [formData, setFormData] = useState({
    contract_id: '',
    month: month,
    year: year,
    rent: 0,
    expenses: 0,
    municipal_tax: 0,
    provincial_tax: 0,
    water_bill: 0,
    is_adjusted: false,
    is_visible: false,
    payment_date: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchApartmentsAndContracts();
  }, [token]);

  useEffect(() => {
    if (selectedApartmentId) {
      fetchPreviousCharge();
    }
  }, [selectedApartmentId]);

  const fetchApartmentsAndContracts = async () => {
    try {
      const [apartmentsData, contractsData] = await Promise.all([
        api.get('/api/v1/apartments', token),
        api.get('/api/v1/contracts?active=true', token),
      ]);

      setApartments(apartmentsData);
      setContracts(contractsData.items);
    } catch (err) {
      setError('Failed to load apartments and contracts');
      console.error(err);
    } finally {
      setLoadingApartments(false);
    }
  };

  const fetchPreviousCharge = async () => {
    setLoadingPrevious(true);
    setAutoFillMessage('');
    setShowAdjustmentWarning(false);
    setAdjustmentContractId(null);
    setSuggestedValue(null);

    try {
      // Find the contract for this apartment
      const contract = contracts.find(c => c.apartment_id === parseInt(selectedApartmentId));

      // Always check for rent adjustment first
      if (contract) {
        await checkRentAdjustment(contract.id);
      }

      // Calculate previous month
      let prevMonth = month - 1;
      let prevYear = year;
      if (prevMonth === 0) {
        prevMonth = 12;
        prevYear = year - 1;
      }

      const data = await api.get(
        `/api/v1/charges?year=${prevYear}&month=${prevMonth}&apartment=${selectedApartmentId}`,
        token
      );

      if (data && data.length > 0) {
        const previousCharge = data[0];
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'];

        setFormData(prev => ({
          ...prev,
          rent: previousCharge.rent,
          expenses: previousCharge.expenses,
          municipal_tax: previousCharge.municipal_tax,
          provincial_tax: previousCharge.provincial_tax,
          water_bill: previousCharge.water_bill,
        }));

        setAutoFillMessage(prev =>
          prev ? `Auto-filled from ${monthNames[prevMonth - 1]} ${prevYear}\n${prev}`
            : `Auto-filled from ${monthNames[prevMonth - 1]} ${prevYear}`
        );
      } else {
        setFormData(prev => ({
          ...prev,
          rent: 0,
          expenses: 0,
          municipal_tax: 0,
          provincial_tax: 0,
          water_bill: 0,
          is_adjusted: true,
        }));
        setAutoFillMessage(prev =>
          prev ? `No previous charge found - fields set to 0\n${prev}`
            : 'No previous charge found - fields set to 0'
        );
      }
    } catch (err) {
      console.error('Failed to fetch previous charge:', err);
      setAutoFillMessage(prev =>
        prev ? `Could not load previous charge - fields set to 0\n${prev}`
          : 'Could not load previous charge - fields set to 0'
      );
    } finally {
      setLoadingPrevious(false);
    }
  };

  const checkRentAdjustment = async (contractId) => {
    try {
      const latestAdjusted = await api.get(
        `/api/v1/charges/latest-adjusted?contract_id=${contractId}`,
        token
      );

      if (latestAdjusted) {
        // Parse the latest adjusted charge period
        const [adjustedYear, adjustedMonth] = latestAdjusted.period.split('-').map(Number);

        // Calculate month difference
        const currentMonthTotal = year * 12 + month;
        const adjustedMonthTotal = adjustedYear * 12 + adjustedMonth;
        const monthsSinceAdjustment = currentMonthTotal - adjustedMonthTotal;

        const adjustmentMonths = latestAdjusted.contract.adjustment_months;

        if (monthsSinceAdjustment >= adjustmentMonths) {
          setShowAdjustmentWarning(true);
          setAdjustmentContractId(contractId);
          setAutoFillMessage(prev =>
            prev
              ? `${prev}\n⚠️ Rent adjustment needed! Last adjusted ${monthsSinceAdjustment} months ago (adjustment period: ${adjustmentMonths} months)`
              : `⚠️ Rent adjustment needed! Last adjusted ${monthsSinceAdjustment} months ago (adjustment period: ${adjustmentMonths} months)`
          );
        }
      }
    } catch (err) {
      // If no adjusted charge found, that's okay - just continue
      console.log('No adjusted charge found or error:', err);
    }
  };

  const handleSuggestAdjustment = async () => {
    if (!adjustmentContractId || suggestedValue !== null) return;

    setIsSuggesting(true);
    try {
      const result = await api.post(
        `/api/v1/charges/estimate-adjustment?contract_id=${parseInt(adjustmentContractId)}`,
        {},
        token
      );

      if (result && result.value !== undefined) {
        setSuggestedValue(result.value);

        // Auto-fill the rent field with suggested value
        setFormData(prev => ({
          ...prev,
          rent: result.value,
        }));

        // Update the message to show the applied value
        setAutoFillMessage(prev => {
          const lines = prev.split('\n');
          const otherLines = lines.filter(line =>
            !line.includes('⚠️ Rent adjustment needed') &&
            !line.includes('❌ Error:')
          );

          const newWarningLine = `✓ Suggested rent applied: $${result.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

          return otherLines.length > 0
            ? `${otherLines.join('\n')}\n${newWarningLine}`
            : newWarningLine;
        });
      }
    } catch (err) {
      let errorMessage = 'Failed to get rent suggestion';

      if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.detail) {
            errorMessage = typeof parsed.detail === 'string' ? parsed.detail : errorMessage;
          }
        } catch {
          errorMessage = err.message;
        }
      }

      // Mark as attempted (set to -1 to indicate error state)
      setSuggestedValue(-1);

      // Update message to show error, replacing any previous error
      setAutoFillMessage(prev => {
        const lines = prev.split('\n');
        const otherLines = lines.filter(line =>
          !line.includes('⚠️ Rent adjustment needed') &&
          !line.includes('❌ Error:')
        );

        const errorLine = `❌ Error getting suggestion: ${errorMessage}`;

        return otherLines.length > 0
          ? `${otherLines.join('\n')}\n${errorLine}`
          : errorLine;
      });
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleApartmentChange = (apartmentId) => {
    setSelectedApartmentId(apartmentId);

    // Find the active contract for this apartment
    const contract = contracts.find(c => c.apartment_id === parseInt(apartmentId));
    if (contract) {
      setFormData(prev => ({
        ...prev,
        contract_id: contract.id,
      }));
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox'
        ? checked
        : ['rent', 'expenses', 'municipal_tax', 'provincial_tax', 'water_bill', 'contract_id'].includes(name)
          ? parseFloat(value) || 0
          : value || null,
    });
  };

  const validateForm = () => {
    if (!formData.contract_id) {
      setError('Please select an apartment');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    setError('');

    if (!validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      // Prepare data - convert empty payment_date to null
      const submitData = {
        ...formData,
        payment_date: formData.payment_date || null,
      };
      await onSubmit(submitData);
    } catch (err) {
      let errorMessage = 'Failed to create charge';

      if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.detail) {
            const detail = typeof parsed.detail === 'string' ? parsed.detail : '';

            // Simplify the "already exists" error message
            if (detail.includes('Charge already exists')) {
              errorMessage = 'Charge already exists';
            } else if (Array.isArray(parsed.detail)) {
              errorMessage = parsed.detail.map(e => e.msg).join(', ');
            } else {
              errorMessage = detail;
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

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  // Filter apartments that have active contracts
  const apartmentsWithContracts = apartments.filter(apt =>
    contracts.some(c => c.apartment_id === apt.id)
  );

  if (loadingApartments) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="text-center text-gray-600">Loading apartments...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-xl font-bold text-gray-900 mb-4">
        Create Charge for {monthNames[month - 1]} {year}
      </h3>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {autoFillMessage && (
        <div className={`px-4 py-3 rounded-lg text-sm mb-4 whitespace-pre-line ${autoFillMessage.includes('⚠️')
          ? 'bg-orange-50 border border-orange-200 text-orange-700'
          : autoFillMessage.includes('✓ Suggested')
            ? 'bg-green-50 border border-green-200 text-green-700'
            : autoFillMessage.includes('❌')
              ? 'bg-red-50 border border-red-200 text-red-700'
              : autoFillMessage.includes('No previous')
                ? 'bg-yellow-50 border border-yellow-200 text-yellow-700'
                : 'bg-blue-50 border border-blue-200 text-blue-700'
          }`}>
          <div>{autoFillMessage}</div>
          {showAdjustmentWarning && suggestedValue === null && (
            <button
              onClick={handleSuggestAdjustment}
              disabled={isSuggesting}
              className="mt-2 px-3 py-1.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {isSuggesting ? 'Suggesting...' : 'Suggest'}
            </button>
          )}
        </div>
      )}

      <div className="space-y-4">
        {/* Apartment Selector */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Apartment <span className="text-red-500">*</span>
          </label>
          <select
            value={selectedApartmentId}
            onChange={(e) => handleApartmentChange(e.target.value)}
            disabled={loadingPrevious}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:opacity-50"
          >
            <option value="">Select apartment</option>
            {apartmentsWithContracts.map((apt) => (
              <option key={apt.id} value={apt.id}>
                {apt.floor} {apt.letter}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Only apartments with active contracts are shown
          </p>
        </div>

        {loadingPrevious && (
          <div className="text-center py-4 text-sm text-gray-600">
            Loading previous charge data...
          </div>
        )}

        {/* Financial Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rent <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="rent"
              value={formData.rent}
              onChange={handleChange}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Expenses <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="expenses"
              value={formData.expenses}
              onChange={handleChange}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Municipal Tax <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="municipal_tax"
              value={formData.municipal_tax}
              onChange={handleChange}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Provincial Tax <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="provincial_tax"
              value={formData.provincial_tax}
              onChange={handleChange}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Water Bill <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="water_bill"
              value={formData.water_bill}
              onChange={handleChange}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Date
            </label>
            <input
              type="date"
              name="payment_date"
              value={formData.payment_date || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
            <p className="text-xs text-gray-500 mt-1">Leave empty if unpaid</p>
          </div>
        </div>

        {/* Checkboxes */}
        <div className="flex gap-6">
          <div className="flex items-center">
            <input
              type="checkbox"
              name="is_adjusted"
              checked={formData.is_adjusted}
              onChange={handleChange}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label className="ml-2 text-sm font-medium text-gray-700">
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
            <label className="ml-2 text-sm font-medium text-gray-700">
              Is Visible
            </label>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 pt-4">
          <button
            onClick={handleSubmit}
            disabled={isSaving || loadingPrevious}
            className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Creating...' : 'Create Charge'}
          </button>
          <button
            onClick={onCancel}
            disabled={isSaving}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
