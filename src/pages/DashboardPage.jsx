import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ChargeCard } from '../components/ChargeCard';
import { api } from '../services/api';

export const DashboardPage = () => {
  const { user, token } = useAuth();
  const [charges, setCharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCharges();
  }, [token]);

  const fetchCharges = async () => {
    try {
      const data = await api.get('/api/v1/charges?unpaid=true', token);
      setCharges(data);
    } catch (err) {
      setError('Failed to load charges');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {loading && (
        <div className="text-center py-12">
          <div className="text-gray-600">Loading unpaid charges...</div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Unpaid Charges</h3>
            <p className="text-sm text-gray-600">
              {charges.length} {charges.length === 1 ? 'charge' : 'charges'} pending payment
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {charges.map((charge) => (
              <ChargeCard
                key={charge.id}
                charge={charge}
                isAdmin={user?.role?.name === 'admin'}
                showOverdueWarning={true}
                token={token}
              />
            ))}
          </div>
        </>
      )}

      {!loading && !error && charges.length === 0 && (
        <div className="text-center py-12 bg-green-50 rounded-lg border border-green-200">
          <p className="text-green-700 font-medium">All charges are paid! 🎉</p>
        </div>
      )}
    </>
  );
};
