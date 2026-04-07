import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Waves, UserPlus, Phone, Lock, MapPin, Zap } from "lucide-react";
import { useUser } from "../context/UserContext.jsx";
import { ActionButton } from "../components/system/FarmDesignSystem.jsx";

export default function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useUser();
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    password: "",
    location_village: "",
    location_district: "",
    experience_years: 0
  });
  
  const [detectedLocation, setDetectedLocation] = useState(null);
  const [experienceYesNo, setExperienceYesNo] = useState("yes");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Attempt to detect location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // In a real app, you'd reverse-geocode to get village/district
          // For now, we'll just note that detection was attempted
          console.log("Location access granted", position.coords);
        },
        (error) => {
          console.log("Location access denied or unavailable", error);
        }
      );
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.phone || !formData.password) {
      setError("Please fill in all required fields (Name, Phone, Password)");
      return;
    }

    if (formData.phone.length < 10) {
      setError("Please enter a valid phone number (at least 10 digits)");
      return;
    }

    if (!formData.location_village || !formData.location_district) {
      setError("Please confirm your location (Village and District)");
      return;
    }

    setLoading(true);
    setError("");
    
    const signupData = {
      name: formData.name,
      phone: formData.phone,
      password: formData.password,
      location_village: formData.location_village,
      location_district: formData.location_district,
      experience_years: experienceYesNo === "yes" ? 1 : 0
    };

    const result = await signup(signupData);
    
    if (result.success) {
      // After signup, redirect to setup wizard directly
      navigate("/setup-wizard");
    } else {
      setError(result.error || "Signup failed. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-linear-to-br from-[#1f7a63] to-[#0f4d43] px-4 py-12">
      <div className="w-full max-w-lg space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-white/10 text-[#a8d8c3] backdrop-blur-md">
              <Waves className="h-8 w-8" />
            </div>
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-white">
            Join the Future of Farming
          </h1>
          <p className="mt-2 text-white/70">
            Start with your basic details. Setup happens next.
          </p>
        </div>

        {/* Signup Form */}
        <div className="rounded-[32px] bg-white/10 p-8 shadow-2xl backdrop-blur-xl border border-white/10">
          <form onSubmit={handleSignup} className="space-y-5">
            {error && (
              <div className="rounded-2xl bg-red-500/20 px-4 py-3 text-sm font-medium text-red-100 border border-red-500/20">
                {error}
              </div>
            )}
            
            {/* Full Name */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">Full Name *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <UserPlus className="h-4 w-4 text-white/40" />
                </div>
                <input
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="block w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-[18px] text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-[#a8d8c3]/30 transition-all"
                  placeholder="Your full name"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">Phone Number *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Phone className="h-4 w-4 text-white/40" />
                </div>
                <input
                  name="phone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className="block w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-[18px] text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-[#a8d8c3]/30 transition-all"
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">Village / Town *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MapPin className="h-4 w-4 text-white/40" />
                </div>
                <input
                  name="location_village"
                  type="text"
                  required
                  value={formData.location_village}
                  onChange={handleChange}
                  className="block w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-[18px] text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-[#a8d8c3]/30 transition-all"
                  placeholder="e.g., Namakkal"
                />
              </div>
            </div>

            {/* District */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">District *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MapPin className="h-4 w-4 text-white/40" />
                </div>
                <input
                  name="location_district"
                  type="text"
                  required
                  value={formData.location_district}
                  onChange={handleChange}
                  className="block w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-[18px] text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-[#a8d8c3]/30 transition-all"
                  placeholder="e.g., Tamil Nadu"
                />
              </div>
            </div>

            {/* Experience Toggle */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">Farming Experience</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setExperienceYesNo("yes")}
                  className={`flex items-center justify-center gap-2 p-3 rounded-[16px] border-2 font-semibold transition-all ${
                    experienceYesNo === "yes"
                      ? "bg-[#a8d8c3] text-[#0f4d43] border-[#a8d8c3]"
                      : "bg-white/5 text-white border-white/10"
                  }`}
                >
                  <Zap className="h-4 w-4" />
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setExperienceYesNo("no")}
                  className={`flex items-center justify-center gap-2 p-3 rounded-[16px] border-2 font-semibold transition-all ${
                    experienceYesNo === "no"
                      ? "bg-[#a8d8c3] text-[#0f4d43] border-[#a8d8c3]"
                      : "bg-white/5 text-white border-white/10"
                  }`}
                >
                  New Farmer
                </button>
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">Create Password *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-white/40" />
                </div>
                <input
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-[18px] text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-[#a8d8c3]/30 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <ActionButton
                type="submit"
                size="lg"
                className="w-full bg-[#a8d8c3] text-[#0f4d43] hover:bg-white transition-all py-4 rounded-[18px] font-bold disabled:opacity-50"
                disabled={loading}
              >
                {loading ? "Creating Account..." : "Create Farmer Account"}
              </ActionButton>
            </div>
          </form>
        </div>

        {/* Footer Links */}
        <div className="text-center">
          <p className="text-white/60">
            Already have an account?{" "}
            <Link to="/login" className="font-bold text-[#a8d8c3] hover:underline">
              Log In with Phone
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
