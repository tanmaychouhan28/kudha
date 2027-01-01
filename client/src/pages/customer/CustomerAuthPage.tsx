import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Phone,
  Lock,
  User,
  MapPin,
  LocateFixed,
  ArrowRight,
  ShieldCheck,
  Store,
} from 'lucide-react';

export const CustomerAuthPage: React.FC = () => {
  const { loginCustomer, registerCustomer } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/sell';
  const redirectTo =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/sell';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('Mira Road East');
  const [pincode, setPincode] = useState('401107');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setError('Could not detect location. You can enter your address manually.');
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleFillDemo = () => {
    setMode('login');
    setPhone('9820011223');
    setPassword('123456');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (mode === 'register' && !/^\d{6}$/.test(pincode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginCustomer(phone.trim(), password);
      } else {
        await registerCustomer({
          fullName: fullName.trim(),
          phone: phone.trim(),
          password,
          address: address.trim(),
          area: area.trim(),
          pincode: pincode.trim(),
          latitude: coords?.lat,
          longitude: coords?.lng,
        });
      }
      navigate(redirectTo);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-120px)] bg-[#F4F1EA] py-10 px-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E2421]">
            {mode === 'login' ? 'Welcome back' : 'Create household account'}
          </h1>
          <p className="text-sm text-[#5A635E] mt-1.5">
            {mode === 'login'
              ? 'Sign in with your mobile number to book and track pickups.'
              : 'Save your home addresses and compare nearby Raddi Walas.'}
          </p>
        </div>

        <div className="k-card p-6 sm:p-7">
          {/* Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-md bg-[#E4F0E9] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#1E2421] shadow-sm'
                  : 'text-[#5A635E] hover:text-[#1E2421]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#1E2421] shadow-sm'
                  : 'text-[#5A635E] hover:text-[#1E2421]'
              }`}
            >
              Register
            </button>
          </div>

          <form key={mode} onSubmit={handleSubmit} className="space-y-4 k-step-in">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="k-input pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="k-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                {mode === 'login' ? 'PIN / Password' : 'Create PIN / Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="k-input pl-10"
                />
              </div>
              <p className="text-[11px] text-[#5A635E] mt-1">
                SMS OTP verification can be connected in production; demo uses a 6-digit PIN.
              </p>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                    Home Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-3.5" />
                    <textarea
                      required
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Flat/House No., Building, Street"
                      className="k-input pl-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                      Area / Locality
                    </label>
                    <input
                      type="text"
                      required
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Mira Road East"
                      className="k-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                      PIN Code
                    </label>
                    <input
                      type="text"
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="401107"
                      className="k-input"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={locating}
                  className="w-full k-btn-secondary py-2.5 text-xs"
                >
                  <LocateFixed className="w-3.5 h-3.5 text-[#227A4E]" />
                  {coords
                    ? `GPS saved (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                    : locating
                    ? 'Detecting location...'
                    : 'Allow GPS location (optional)'}
                </button>
              </>
            )}

            {error && (
              <div className="p-3 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full k-btn-primary py-3 text-sm"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Helper */}
          <div className="mt-5 pt-4 border-t border-[#E4F0E9] flex items-center justify-between gap-2 text-xs">
            <span className="text-[#5A635E]">
              Demo: <strong className="text-[#1E2421]">9820011223</strong> /{' '}
              <strong className="text-[#1E2421]">123456</strong>
            </span>
            <button
              type="button"
              onClick={handleFillDemo}
              className="font-semibold text-[#227A4E] hover:underline"
            >
              Fill demo
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-[#5A635E] px-1">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#227A4E]" />
            Address kept private until accepted
          </span>
          <Link
            to="/dealer/auth"
            className="inline-flex items-center gap-1 font-semibold text-[#1E2421] hover:underline"
          >
            <Store className="w-3.5 h-3.5" />
            Dealer login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CustomerAuthPage;
