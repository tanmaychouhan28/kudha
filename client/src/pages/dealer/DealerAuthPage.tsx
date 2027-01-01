import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Store,
  Phone,
  Lock,
  MapPin,
  ArrowRight,
  ShieldCheck,
  User,
  IndianRupee,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export const DealerAuthPage: React.FC = () => {
  const { loginDealer, registerDealer } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [area, setArea] = useState('Mira Road East');
  const [pincode, setPincode] = useState('401107');
  const [serviceRadiusKm, setServiceRadiusKm] = useState('7');
  const [workingHours, setWorkingHours] = useState('8:30 AM – 7:30 PM');
  const [identityDocRef, setIdentityDocRef] = useState('');
  const [businessDocRef, setBusinessDocRef] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFillDemo = () => {
    setMode('login');
    setIdentifier('9820111001');
    setPassword('123456');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginDealer(identifier.trim(), password);
      } else {
        await registerDealer({
          businessName: businessName.trim(),
          ownerName: ownerName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          password,
          shopAddress: shopAddress.trim(),
          area: area.trim(),
          pincode: pincode.trim(),
          serviceRadiusKm: parseFloat(serviceRadiusKm) || 6,
          workingHours: workingHours.trim(),
          identityDocRef: identityDocRef.trim() || undefined,
          businessDocRef: businessDocRef.trim() || undefined,
        });
      }
      navigate('/dealer/dashboard');
    } catch (err: any) {
      setError(err.message || 'Could not authenticate dealer account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-110px)] bg-[#F4F1EA] py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Brand Showcase Panel */}
        <div className="lg:col-span-5 bg-[#14452F] text-white rounded-md p-7 sm:p-8 flex flex-col justify-between shadow-lg">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#E4F0E9] text-xs font-semibold">
              <Store className="w-3.5 h-3.5" />
              KUDHA Partner Portal
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-tight leading-tight mt-5">
              Grow your household scrap pickups in Bhayandar &amp; Mira Road.
            </h1>
            <p className="mt-3 text-sm text-[#E4F0E9] leading-relaxed">
              Manage your own per-kg and per-piece rates, see scrap photos before accepting, and
              coordinate pickups directly with nearby families.
            </p>

            <div className="mt-7 space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-white/10 text-[#E4F0E9] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-white">Your Own Rates</p>
                  <p className="text-xs text-[#E4F0E9]">
                    Update prices anytime for all 10 household categories.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-white/10 text-[#E4F0E9] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-white">Control Your Availability</p>
                  <p className="text-xs text-[#E4F0E9]">
                    Pause requests when busy and share real manual ETAs.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-white/10 text-[#E4F0E9] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-white">Verified Shop Profile</p>
                  <p className="text-xs text-[#E4F0E9]">
                    Earn customer trust with honest ratings and reviews.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 p-4 rounded-md bg-white/10 border border-white/15">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E4F0E9]">
              Demo Raddi Wala Account
            </p>
            <p className="text-xs text-[#E4F0E9] mt-1">
              Phone: <strong className="text-white">9820111001</strong> · Password:{' '}
              <strong className="text-white">123456</strong>
            </p>
            <button
              type="button"
              onClick={handleFillDemo}
              className="mt-3 k-btn-accent py-1.5 px-4 text-xs"
            >
              Use Demo Login
            </button>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7 bg-white rounded-md border border-[#E0E8E1] p-6 sm:p-8 shadow-sm">
          <div className="mb-5">
            <h2 className="font-display text-2xl font-extrabold text-[#1E2421]">
              {mode === 'login' ? 'Dealer Sign In' : 'Register Your Scrap Shop'}
            </h2>
            <p className="text-xs sm:text-sm text-[#5A635E] mt-1">
              {mode === 'login'
                ? 'Access your pickup requests, prices, and customer messages.'
                : 'Set up your shop in Bhayandar or Mira Road to start receiving requests.'}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-md bg-[#E4F0E9] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#14452F] text-white shadow-sm'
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
              className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#14452F] text-white shadow-sm'
                  : 'text-[#5A635E] hover:text-[#1E2421]'
              }`}
            >
              Register Shop
            </button>
          </div>

          <form key={mode} onSubmit={handleSubmit} className="space-y-4 k-step-in">
            {mode === 'login' ? (
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                  Phone Number or Email
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 9820111001"
                    className="k-input pl-10"
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                      Shop / Business Name
                    </label>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Ramesh Raddi Center"
                      className="k-input py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                      Owner Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#6B7F73] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Owner full name"
                        className="k-input pl-9 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="k-input py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                      Email (optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="shop@example.com"
                      className="k-input py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                    Shop Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#6B7F73] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={shopAddress}
                      onChange={(e) => setShopAddress(e.target.value)}
                      placeholder="Shop no., road, landmark"
                      className="k-input pl-9 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">Area</label>
                    <select
                      value={area}
                      onChange={(e) => {
                        const val = e.target.value;
                        setArea(val);
                        if (val === 'Mira Road East') setPincode('401107');
                        else if (val === 'Bhayandar West') setPincode('401101');
                        else if (val === 'Bhayandar East') setPincode('401105');
                        else if (val === 'Mira Road West / Kashimira') setPincode('401104');
                      }}
                      className="k-input py-2 text-sm"
                    >
                      <option value="Mira Road East">Mira Road East</option>
                      <option value="Bhayandar West">Bhayandar West</option>
                      <option value="Bhayandar East">Bhayandar East</option>
                      <option value="Mira Road West / Kashimira">Mira Road West</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">PIN Code</label>
                    <input
                      type="text"
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="k-input py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                      Radius (km)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="25"
                      value={serviceRadiusKm}
                      onChange={(e) => setServiceRadiusKm(e.target.value)}
                      className="k-input py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                    Working Hours
                  </label>
                  <input
                    type="text"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    placeholder="8:30 AM – 7:30 PM"
                    className="k-input py-2 text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A635E] mb-1">
                      ID Doc Reference (optional)
                    </label>
                    <input
                      type="text"
                      value={identityDocRef}
                      onChange={(e) => setIdentityDocRef(e.target.value)}
                      placeholder="For verification review"
                      className="k-input py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A635E] mb-1">
                      Shop Proof Ref (optional)
                    </label>
                    <input
                      type="text"
                      value={businessDocRef}
                      onChange={(e) => setBusinessDocRef(e.target.value)}
                      placeholder="Shop Act / Gumasta ref"
                      className="k-input py-2 text-xs"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[#5A635E] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />
                  New dealer profiles start unverified until documents are verified.
                </p>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">Password</label>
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
            </div>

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
                ? 'Sign In to Dealer Hub'
                : 'Create Dealer Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-[#E4F0E9] text-center text-xs text-[#5A635E]">
            Selling household scrap instead?{' '}
            <Link to="/auth" className="font-semibold text-[#1E2421] hover:underline">
              Customer Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default DealerAuthPage;
