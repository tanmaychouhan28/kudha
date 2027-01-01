import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SavedAddress } from '../../types';
import {
  User as UserIcon,
  Phone,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  LocateFixed,
  ArrowRight,
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [label, setLabel] = useState('Home');
  const [fullAddress, setFullAddress] = useState('');
  const [area, setArea] = useState('');
  const [pincode, setPincode] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const loadAddresses = async () => {
    try {
      const res = await apiRequest<{ addresses: SavedAddress[] }>('/customer/addresses');
      setAddresses(res.addresses || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'CUSTOMER') {
      setLoading(false);
      return;
    }
    loadAddresses();
  }, [user]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(pincode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/customer/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: label.trim(),
          fullAddress: fullAddress.trim(),
          area: area.trim(),
          pincode: pincode.trim(),
          latitude: coords?.lat,
          longitude: coords?.lng,
          isDefault: addresses.length === 0,
        }),
      });
      setLabel('Home');
      setFullAddress('');
      setArea('');
      setPincode('');
      setCoords(null);
      setShowAdd(false);
      showToast('Household address saved!', 'success');
      await loadAddresses();
      await refreshUser();
    } catch (err: any) {
      setError(err.message || 'Could not save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await apiRequest(`/customer/addresses/${id}/default`, { method: 'PATCH' });
      showToast('Default address updated.', 'success');
      await loadAddresses();
      await refreshUser();
    } catch (err: any) {
      showToast(err.message || 'Could not update default address.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await apiRequest(`/customer/addresses/${deleteTargetId}`, { method: 'DELETE' });
      setDeleteTargetId(null);
      showToast('Address removed.', 'info');
      await loadAddresses();
      await refreshUser();
    } catch (err: any) {
      showToast(err.message || 'Could not delete address.', 'error');
    }
  };

  if (!user || user.role !== 'CUSTOMER') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="k-card p-8 text-center max-w-sm">
          <h2 className="font-display font-bold text-xl text-[#1E2421]">Sign in to view profile</h2>
          <p className="text-sm text-[#5A635E] mt-2">
            Manage your household contact details and saved pickup addresses.
          </p>
          <Link to="/auth?redirect=/profile" className="k-btn-primary mt-5 px-5 py-2.5 text-sm">
            Sign In
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F1EA] pb-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E2421]">
            Household Profile
          </h1>
          <p className="text-sm text-[#5A635E] mt-0.5">
            Save multiple home addresses for faster pickup booking.
          </p>
        </div>

        {/* Account Info */}
        <div className="k-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-md bg-[#14452F] text-[#E4F0E9] flex items-center justify-center shrink-0">
            <UserIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-[#1E2421]">{user.fullName}</h2>
            <p className="text-xs text-[#5A635E] flex items-center gap-1.5 mt-0.5">
              <Phone className="w-3.5 h-3.5 text-[#227A4E]" />
              {user.phone}
            </p>
          </div>
        </div>

        {/* Saved Addresses */}
        <div className="k-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-bold text-lg text-[#1E2421]">
              Saved Household Addresses
            </h3>
            <button
              type="button"
              onClick={() => setShowAdd(!showAdd)}
              className="k-btn-primary py-2 px-3.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          {showAdd && (
            <form
              onSubmit={handleAdd}
              className="mb-5 p-4 rounded-md bg-[#F4F1EA] border border-[#E0E8E1] space-y-3"
            >
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1">Label</label>
                  <input
                    type="text"
                    required
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Home / Parents Home"
                    className="k-input py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="401107"
                    className="k-input py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1">Area</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Mira Road East"
                  className="k-input py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                  Full Address
                </label>
                <textarea
                  rows={2}
                  required
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="Flat, Wing, Building, Landmark"
                  className="k-input py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={handleUseLocation}
                className="k-btn-secondary py-1.5 px-3 text-xs"
              >
                <LocateFixed className="w-3.5 h-3.5 text-[#227A4E]" />
                {coords
                  ? `GPS saved (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                  : 'Attach current GPS'}
              </button>
              {error && <p className="text-xs text-[#991B1B]">{error}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="k-btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="k-btn-primary py-2 px-4 text-xs"
                >
                  {saving ? 'Saving...' : 'Save Address'}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="space-y-3">
              <div className="h-20 rounded-md k-shimmer" />
              <div className="h-20 rounded-md k-shimmer" />
            </div>
          ) : addresses.length === 0 ? (
            <p className="text-xs text-[#5A635E]">No saved addresses yet.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`p-4 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    addr.isDefault
                      ? 'bg-[#E4F0E9] border-[#B8DBC8]'
                      : 'bg-white border-[#E0E8E1]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#227A4E] mt-0.5 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#1E2421]">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#14452F] text-[#E4F0E9]">
                            <CheckCircle2 className="w-3 h-3" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5A635E] mt-0.5">{addr.fullAddress}</p>
                      <p className="text-[11px] font-medium text-[#1E2421] mt-0.5">
                        {addr.area} · {addr.pincode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="k-btn-secondary py-1.5 px-3 text-xs"
                      >
                        Set default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(addr.id)}
                      className="p-2 rounded-md text-[#991B1B] hover:bg-[#FEE2E2] transition-colors"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Address Confirmation Modal */}
      {deleteTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setDeleteTargetId(null)}
        >
          <div
            className="k-card max-w-sm w-full p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-lg text-[#1E2421]">Remove Address?</h3>
            <p className="text-xs text-[#5A635E] mt-2">
              This saved household address will be deleted from your profile.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="k-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
