import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ContractCard } from '../components/ContractCard';
import { api } from '../services/api';
import { Filter, X, ChevronDown, Plus } from 'lucide-react';

export const ContractsPage = () => {
  const { user, token } = useAuth();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [totalContracts, setTotalContracts] = useState(0);

  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedApartmentId, setSelectedApartmentId] = useState('');
  const [showActive, setShowActive] = useState(true);

  // Data for filters
  const [users, setUsers] = useState([]);
  const [apartments, setApartments] = useState([]);

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);

  const isAdmin = user?.role?.name === 'admin';

  useEffect(() => {
    fetchContracts();
  }, [page, token]);

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
      fetchApartments();
    }
  }, [isAdmin, token]);

  const fetchContracts = async () => {
    setLoading(true);
    try {
      let endpoint = `/api/v1/contracts?page=${page}&page_size=${pageSize}`;

      if (isAdmin) {
        if (selectedUserId) endpoint += `&user=${selectedUserId}`;
        if (selectedApartmentId) endpoint += `&apartment=${selectedApartmentId}`;
        endpoint += `&active=${showActive}`;
      }

      const data = await api.get(endpoint, token);
      setContracts(data.items);
      setTotalContracts(data.total);
    } catch (err) {
      setError('Failed to load contracts');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await api.get('/api/v1/users?page=1&page_size=100', token);
      setUsers(data.items);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const fetchApartments = async () => {
    try {
      const data = await api.get('/api/v1/apartments', token);
      setApartments(data);
    } catch (err) {
      console.error('Failed to load apartments:', err);
    }
  };

  const handleApplyFilters = () => {
    setPage(1);
    fetchContracts();
  };

  const handleClearFilters = () => {
    setSelectedUserId('');
    setSelectedApartmentId('');
    setShowActive(true);
    setPage(1);
    setTimeout(() => fetchContracts(), 0);
  };

  const handleCreateContract = async (contractData) => {
    try {
      await api.post('/api/v1/contracts', contractData, token);
      setShowCreateForm(false);
      setPage(1);
      await fetchContracts();
    } catch (err) {
      console.error('Failed to create contract:', err);
      throw err;
    }
  };

  const handleUpdateContract = async (contractId, contractData) => {
    try {
      await api.put(`/api/v1/contracts/${contractId}`, contractData, token);
      await fetchContracts();
    } catch (err) {
      console.error('Failed to update contract:', err);
      throw err;
    }
  };

  const handleDeleteContract = async (contractId) => {
    try {
      await api.delete(`/api/v1/contracts/${contractId}`, token);
      await fetchContracts();
    } catch (err) {
      console.error('Failed to delete contract:', err);
      throw err;
    }
  };

  const totalPages = Math.ceil(totalContracts / pageSize);

  return (
    <>
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Contracts</h2>
            <p className="text-sm text-gray-600 mt-1">
              {totalContracts} {totalContracts === 1 ? 'contract' : 'contracts'} total
            </p>
          </div>

          <div className="flex gap-2">
            {isAdmin && (
              <>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Filter size={20} />
                  {showFilters ? 'Hide Filters' : 'Show Filters'}
                </button>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Plus size={20} />
                  Create Contract
                </button>
              </>
            )}
          </div>
        </div>

        {/* Admin Filters */}
        {isAdmin && showFilters && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Filter Contracts</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* User Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tenant
                </label>
                <SearchableSelect
                  options={users}
                  value={selectedUserId}
                  onChange={setSelectedUserId}
                  placeholder="Search tenant..."
                  getLabel={(u) => u.name}
                  getValue={(u) => u.id}
                  filterFn={(u, search) => u.name.toLowerCase().includes(search.toLowerCase())}
                />
              </div>

              {/* Apartment Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Apartment
                </label>
                <SearchableSelect
                  options={apartments}
                  value={selectedApartmentId}
                  onChange={setSelectedApartmentId}
                  placeholder="Search apartment..."
                  getLabel={(apt) => `${apt.floor} ${apt.letter}`}
                  getValue={(apt) => apt.id}
                  filterFn={(apt, search) =>
                    `${apt.floor}${apt.letter}`.toLowerCase().includes(search.toLowerCase())
                  }
                />
              </div>

              {/* Active Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={showActive ? 'true' : 'false'}
                  onChange={(e) => setShowActive(e.target.value === 'true')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="true">Active Only</option>
                  <option value="false">Inactive Only</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleApplyFilters}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Apply Filters
              </button>
              <button
                onClick={handleClearFilters}
                className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                <X size={20} />
                Clear Filters
              </button>
            </div>
          </div>
        )}

        {/* Create Form */}
        {showCreateForm && (
          <ContractForm
            users={users}
            apartments={apartments}
            onSubmit={handleCreateContract}
            onCancel={() => setShowCreateForm(false)}
          />
        )}
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="text-gray-600">Loading contracts...</div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-6">
            {contracts.map((contract) => (
              <ContractCard
                key={contract.id}
                contract={contract}
                isAdmin={isAdmin}
                onUpdate={handleUpdateContract}
                onDelete={handleDeleteContract}
                users={users}
                apartments={apartments}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {!loading && !error && contracts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No contracts found.</p>
        </div>
      )}
    </>
  );
};

// Contract Form Component
const ContractForm = ({ users, apartments, onSubmit, onCancel, initialData = null }) => {
  // Convert date string to month/year if initialData exists
  const getMonthYear = (dateStr) => {
    if (!dateStr) return { month: '', year: '' };
    // Parse as local date by splitting the string
    const [year, month, day] = dateStr.split('-').map(Number);
    return {
      month: month,
      year: year,
    };
  };

  const startDate = initialData ? getMonthYear(initialData.start_date) : { month: '', year: '' };
  const endDate = initialData ? getMonthYear(initialData.end_date) : { month: '', year: '' };

  const [formData, setFormData] = useState({
    user_id: initialData?.user_id || '',
    apartment_id: initialData?.apartment_id || '',
    start_month: startDate.month,
    start_year: startDate.year,
    end_month: endDate.month,
    end_year: endDate.year,
    adjustment_months: initialData?.adjustment_months || 3,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: ['user_id', 'apartment_id', 'start_month', 'start_year', 'end_month', 'end_year', 'adjustment_months'].includes(name)
        ? parseInt(value) || ''
        : value,
    });
  };

  const validateForm = () => {
    if (!formData.user_id) {
      setError('Tenant is required');
      return false;
    }
    if (!formData.apartment_id) {
      setError('Apartment is required');
      return false;
    }
    if (!formData.start_month || !formData.start_year) {
      setError('Start month and year are required');
      return false;
    }
    if (formData.start_month < 1 || formData.start_month > 12) {
      setError('Start month must be between 1 and 12');
      return false;
    }
    if (formData.end_month && !formData.end_year) {
      setError('If end month is specified, end year is required');
      return false;
    }
    if (formData.end_year && !formData.end_month) {
      setError('If end year is specified, end month is required');
      return false;
    }
    if (formData.end_month && (formData.end_month < 1 || formData.end_month > 12)) {
      setError('End month must be between 1 and 12');
      return false;
    }
    if (!formData.adjustment_months || formData.adjustment_months < 1) {
      setError('Adjustment months must be at least 1');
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
      // Prepare data - convert empty values to null for end_month and end_year
      const submitData = {
        user_id: formData.user_id,
        apartment_id: formData.apartment_id,
        start_month: formData.start_month,
        start_year: formData.start_year,
        end_month: formData.end_month || null,
        end_year: formData.end_year || null,
        adjustment_months: formData.adjustment_months,
      };
      await onSubmit(submitData);
    } catch (err) {
      setError(err.message || 'Failed to save contract');
    } finally {
      setIsSaving(false);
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

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => currentYear - 5 + i);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-xl font-bold text-gray-900 mb-4">
        {initialData ? 'Edit Contract' : 'Create New Contract'}
      </h3>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tenant <span className="text-red-500">*</span>
          </label>
          <select
            name="user_id"
            value={formData.user_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">Select tenant</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Apartment <span className="text-red-500">*</span>
          </label>
          <select
            name="apartment_id"
            value={formData.apartment_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">Select apartment</option>
            {apartments.map((apt) => (
              <option key={apt.id} value={apt.id}>
                {apt.floor} {apt.letter}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Start Date <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              name="start_month"
              value={formData.start_month}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Month</option>
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              name="start_year"
              value={formData.start_year}
              onChange={handleChange}
              placeholder="Year"
              min="1900"
              max="2100"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            End Date
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              name="end_month"
              value={formData.end_month}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Month</option>
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              name="end_year"
              value={formData.end_year}
              onChange={handleChange}
              placeholder="Year"
              min="1900"
              max="2100"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">Leave empty for ongoing contract</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Adjustment Months <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            name="adjustment_months"
            value={formData.adjustment_months}
            onChange={handleChange}
            min="1"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSubmit}
          disabled={isSaving}
          className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
        >
          {isSaving ? 'Saving...' : (initialData ? 'Update Contract' : 'Create Contract')}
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
  );
};

// Searchable Select Component
const SearchableSelect = ({ options, value, onChange, placeholder, getLabel, getValue, filterFn }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = search
    ? options.filter(opt => filterFn(opt, search))
    : options;

  const selectedOption = options.find(opt => getValue(opt) === value);

  const handleSelect = (option) => {
    onChange(getValue(option));
    setSearch('');
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setSearch('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={isOpen ? search : (selectedOption ? getLabel(selectedOption) : '')}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full px-3 py-2 pr-8 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          {value && (
            <button
              onClick={handleClear}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
          <ChevronDown size={20} className="text-gray-400" />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 max-h-60 overflow-y-auto border border-gray-300 rounded-lg bg-white shadow-lg">
          {!value && (
            <button
              onClick={() => {
                onChange('');
                setIsOpen(false);
                setSearch('');
              }}
              className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm text-gray-500"
            >
              {placeholder.replace('Search ', 'All ')}
            </button>
          )}
          {filteredOptions.map((option) => (
            <button
              key={getValue(option)}
              onClick={() => handleSelect(option)}
              className={`w-full text-left px-3 py-2 hover:bg-gray-100 text-sm ${getValue(option) === value ? 'bg-blue-50 text-blue-700' : ''
                }`}
            >
              {getLabel(option)}
            </button>
          ))}
          {filteredOptions.length === 0 && (
            <div className="px-3 py-2 text-sm text-gray-500">No results found</div>
          )}
        </div>
      )}
    </div>
  );
};
