import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ApartmentCard } from '../components/ApartmentCard';
import { api } from '../services/api';
import { Plus } from 'lucide-react';

export const ApartmentsPage = () => {
  const { user, token } = useAuth();
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const isAdmin = user?.role?.name === 'admin';

  useEffect(() => {
    fetchApartments();
  }, [token]);

  const fetchApartments = async () => {
    try {
      const data = await api.get('/api/v1/apartments', token);
      setApartments(data);
    } catch (err) {
      setError('Failed to load apartments');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, updatedData) => {
    try {
      await api.put(`/api/v1/apartments/${id}`, updatedData, token);
      // Refresh the list
      await fetchApartments();
    } catch (err) {
      console.error('Failed to update apartment:', err);
      throw err;
    }
  };

  const handleCreate = async (newApartment) => {
    try {
      await api.post('/api/v1/apartments', newApartment, token);
      setShowCreateForm(false);
      await fetchApartments();
    } catch (err) {
      console.error('Failed to create apartment:', err);
      throw err;
    }
  };

  const handleDelete = async (apartmentId) => {
    try {
      await api.delete(`/api/v1/apartments/${apartmentId}`, token);
      await fetchApartments();
    } catch (err) {
      console.error('Failed to delete apartment:', err);
      throw err;
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Apartments</h2>
        {isAdmin && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            Add Apartment
          </button>
        )}
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="text-gray-600">Loading apartments...</div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {showCreateForm && (
        <CreateApartmentForm
          onSubmit={handleCreate}
          onCancel={() => setShowCreateForm(false)}
        />
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {apartments.map((apartment) => (
            <ApartmentCard
              key={apartment.id}
              apartment={apartment}
              isAdmin={isAdmin}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              token={token}
            />
          ))}
        </div>
      )}

      {!loading && !error && apartments.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No apartments found.</p>
        </div>
      )}
    </>
  );
};

const CreateApartmentForm = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    floor: 0,
    letter: '',
    is_mine: false,
    ecogas: 0,
    epec_client: 0,
    epec_contract: 0,
    water: 0,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || 0 : value,
    });
  };

  const handleSubmit = async () => {
    setError('');
    setIsSaving(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      // Handle API validation errors
      let errorMessage = 'Failed to create apartment';

      if (error.message) {
        try {
          const parsed = JSON.parse(error.message);
          if (parsed.detail && Array.isArray(parsed.detail)) {
            // Format validation errors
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

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-900">Create New Apartment</h3>
      </div>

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

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-4">
          <button
            onClick={handleSubmit}
            disabled={isSaving}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Creating...' : 'Create Apartment'}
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
