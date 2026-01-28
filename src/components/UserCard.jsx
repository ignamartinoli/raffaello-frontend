import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/Card';
import { User, Mail, Shield, Edit2, Save, X, Trash2 } from 'lucide-react';
import { api } from '../services/api';

export const UserCard = ({ user, isAdmin, onUpdate, onDelete, token, currentUserId }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    email: user.email,
    name: user.name,
    role_id: user.role.id,
  });
  const [roles, setRoles] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loadingRoles, setLoadingRoles] = useState(false);

  const isOwnProfile = user.id === currentUserId;
  const isAdminUser = user.role.name === 'admin';

  const getRoleBadgeColor = (roleName) => {
    switch (roleName.toLowerCase()) {
      case 'admin':
        return 'bg-purple-100 text-purple-700';
      case 'tenant':
        return 'bg-blue-100 text-blue-700';
      case 'owner':
        return 'bg-green-100 text-green-700';
      case 'accountant':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const fetchRoles = async () => {
    setLoadingRoles(true);
    try {
      const data = await api.get('/api/v1/roles', token);
      setRoles(data);
    } catch (err) {
      console.error('Failed to load roles:', err);
      setError('Failed to load roles');
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setError('');
    fetchRoles();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'role_id' ? parseInt(value) : value,
    });
  };

  const handleSave = async () => {
    setError('');

    if (!formData.email || !formData.name || !formData.role_id) {
      setError('All fields are required');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsSaving(true);
    try {
      // Exclude role_id when updating own profile
      const updateData = isOwnProfile
        ? { email: formData.email, name: formData.name }
        : { email: formData.email, name: formData.name, role_id: formData.role_id };

      await onUpdate(user.id, updateData);
      setIsEditing(false);
    } catch (err) {
      let errorMessage = 'Failed to update user';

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
    setFormData({
      email: user.email,
      name: user.name,
      role_id: user.role.id,
    });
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
      await onDelete(user.id);
      // If successful, the card will be removed from the list
    } catch (err) {
      let errorMessage = 'Failed to delete user';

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
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete User</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete <strong>{user.name}</strong>? This action cannot be undone.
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
            <h3 className="text-lg font-bold text-gray-900">Edit User</h3>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving || loadingRoles}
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

          {loadingRoles ? (
            <div className="text-center py-4 text-sm text-gray-600">
              Loading roles...
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  name="role_id"
                  value={formData.role_id}
                  onChange={handleChange}
                  disabled={isOwnProfile}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 capitalize disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id} className="capitalize">
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-xl transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
          </div>

          {/* User Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <h3 className="text-xl font-bold text-gray-900 truncate">
                {user.name}
              </h3>
              {isAdmin && (
                <div className="flex gap-1 flex-shrink-0 ml-2">
                  <button
                    onClick={handleEdit}
                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Edit user"
                  >
                    <Edit2 size={18} />
                  </button>
                  {!isAdminUser && (
                    <button
                      onClick={handleDeleteClick}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete user"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
              <Mail size={16} className="flex-shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>

            <div className="flex items-center gap-2 mt-3">
              <Shield size={16} className="text-gray-500" />
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${getRoleBadgeColor(user.role.name)}`}>
                {user.role.name}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
