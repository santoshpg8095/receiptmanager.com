import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FaUser, FaEnvelope, FaLock, FaMapMarkerAlt, FaPhone,
  FaEye, FaEyeSlash, FaChevronRight, FaGem
} from 'react-icons/fa';
import { GiHouse } from 'react-icons/gi';
import toast from 'react-hot-toast';

// Moved InputField outside the component to prevent re-renders
const InputField = React.memo(({ 
  label, 
  name, 
  type = 'text', 
  icon, 
  value,
  onChange,
  required = false, 
  placeholder,
  maxLength,
  className = '',
  error,
  ...props 
}) => {
  return (
    <div className="mb-3 sm:mb-4">
      <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          {React.cloneElement(icon, { 
            className: "h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" 
          })}
        </div>
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          maxLength={maxLength}
          className={`
            block w-full pl-10 pr-3 py-2.5 text-sm sm:py-3 sm:text-base border rounded-xl 
            focus:ring-2 focus:ring-offset-1 transition-all duration-200
            bg-white dark:bg-gray-800
            text-gray-900 dark:text-white
            ${error 
              ? 'border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500' 
              : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500'
            }
            ${className}
          `}
          placeholder={placeholder}
          autoComplete="off"
          {...props}
        />
        {error && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-red-500">
            <FaEyeSlash className="w-4 h-4" />
          </div>
        )}
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
});

InputField.displayName = 'InputField';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    pgName: '',
    pgAddress: '',
    pgContact: '',
    gstin: '',
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formErrors, setFormErrors] = useState({});
  
  const { register } = useAuth();
  const navigate = useNavigate();

  // Use useCallback for change handler to prevent re-renders
  const handleChange = React.useCallback((e) => {
    const { name, value } = e.target;
    
    // Clear error for this field when user starts typing
    setFormErrors(prev => ({
      ...prev,
      [name]: ''
    }));
    
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  const validateStep = (step) => {
    const errors = {};
    
    if (step === 1) {
      if (!formData.name.trim()) errors.name = 'Name is required';
      if (!formData.email.trim()) errors.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = 'Email is invalid';
      
      if (!formData.password) errors.password = 'Password is required';
      else if (formData.password.length < 6) errors.password = 'Password must be at least 6 characters';
      
      if (!formData.confirmPassword) errors.confirmPassword = 'Please confirm password';
      else if (formData.password !== formData.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    }
    
    if (step === 2) {
      if (!formData.pgName.trim()) errors.pgName = 'PG name is required';
      if (!formData.pgAddress.trim()) errors.pgAddress = 'PG address is required';
      
      if (!formData.pgContact) errors.pgContact = 'Contact number is required';
      else if (!/^\d{10}$/.test(formData.pgContact)) errors.pgContact = 'Enter a valid 10-digit number';
      
      // GSTIN validation (optional field)
      if (formData.gstin && formData.gstin.trim() !== '') {
        const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
        if (!gstinRegex.test(formData.gstin.toUpperCase())) {
          errors.gstin = 'Enter a valid GSTIN format (e.g., 22AAAAA0000A1Z5)';
        }
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const nextStep = (e) => {
    e?.preventDefault();
    if (validateStep(1)) {
      setCurrentStep(2);
    } else {
      // Show toast for errors on step 1
      toast.error('Please fix the errors before proceeding');
    }
  };

  const prevStep = () => {
    setCurrentStep(1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateStep(2)) {
      toast.error('Please fix the errors in the form');
      return;
    }
    
    setLoading(true);

    // Remove confirmPassword from submission data
    const { confirmPassword, ...submitData } = formData;
    
    try {
      const result = await register(submitData);
      
      if (result.success) {
        toast.success('🎉 Registration successful! Welcome to PG Receipts');
        navigate('/dashboard');
      } else {
        toast.error(result.error || 'Registration failed. Please try again.');
      }
    } catch (error) {
      toast.error('An unexpected error occurred. Please try again.');
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-white p-4 dark:bg-gray-800 sm:p-6">
            {/* Progress Steps */}
            <div className="mb-5 sm:mb-6">
              <div className="flex items-center justify-between mb-3">
                <h1 id="register-title" className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
                  {currentStep === 1 ? 'Create Your Account' : 'PG Details'}
                </h1>
                <span className="text-xs text-gray-500 dark:text-gray-400 sm:text-sm">Step {currentStep} of 2</span>
              </div>
              
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: currentStep === 1 ? '50%' : '100%' }}
                ></div>
              </div>
              
              <div className="flex justify-between mt-2">
                <span className={`text-xs font-medium sm:text-sm ${currentStep >= 1 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                  Account Info
                </span>
                <span className={`text-xs font-medium sm:text-sm ${currentStep >= 2 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                  PG Setup
                </span>
              </div>
            </div>

            <form onSubmit={currentStep === 1 ? nextStep : handleSubmit}>
              {currentStep === 1 ? (
                <div className="space-y-4 sm:space-y-5">
                  <InputField
                    label="Full Name"
                    name="name"
                    icon={<FaUser />}
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="John Doe"
                    autoComplete="name"
                    error={formErrors.name}
                  />
                  
                  <InputField
                    label="Email Address"
                    name="email"
                    type="email"
                    icon={<FaEnvelope />}
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="owner@example.com"
                    autoComplete="email"
                    error={formErrors.email}
                  />
                  
                  <div className="space-y-3 sm:space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FaLock className="h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" />
                        </div>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          required
                          className={`block w-full pl-10 pr-12 py-2.5 text-sm sm:py-3 sm:text-base border rounded-xl focus:ring-2 focus:ring-offset-1 transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                            formErrors.password 
                              ? 'border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500' 
                              : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500'
                          }`}
                          placeholder="Minimum 6 characters"
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center"
                          tabIndex={-1}
                        >
                          {showPassword ? (
                            <FaEyeSlash className="h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" />
                          ) : (
                            <FaEye className="h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" />
                          )}
                        </button>
                      </div>
                      {formErrors.password && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{formErrors.password}</p>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Confirm Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FaLock className="h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" />
                        </div>
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          required
                          className={`block w-full pl-10 pr-12 py-2.5 text-sm sm:py-3 sm:text-base border rounded-xl focus:ring-2 focus:ring-offset-1 transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                            formErrors.confirmPassword 
                              ? 'border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500' 
                              : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500'
                          }`}
                          placeholder="Confirm your password"
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center"
                          tabIndex={-1}
                        >
                          {showConfirmPassword ? (
                            <FaEyeSlash className="h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" />
                          ) : (
                            <FaEye className="h-4 w-4 text-gray-400 dark:text-gray-500 sm:h-5 sm:w-5" />
                          )}
                        </button>
                      </div>
                      {formErrors.confirmPassword && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{formErrors.confirmPassword}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-start p-3 sm:items-center sm:p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                    <input
                      id="terms"
                      type="checkbox"
                      required
                      className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                    />
                    <label htmlFor="terms" className="ml-2 text-xs text-gray-700 dark:text-gray-300 sm:ml-3 sm:text-sm">
                      I agree to the{' '}
                      <Link to="/terms" className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 font-medium">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link to="/privacy" className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 font-medium">
                        Privacy Policy
                      </Link>
                    </label>
                  </div>
                  
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm sm:py-3 sm:text-base bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-md hover:shadow-lg transition-all duration-300"
                  >
                    Continue to PG Details
                    <FaChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-5">
                  <InputField
                    label="PG Name"
                    name="pgName"
                    icon={<GiHouse />}
                    value={formData.pgName}
                    onChange={handleChange}
                    required
                    placeholder="Sunshine PG"
                    error={formErrors.pgName}
                  />
                  
                  <InputField
                    label="PG Address"
                    name="pgAddress"
                    icon={<FaMapMarkerAlt />}
                    value={formData.pgAddress}
                    onChange={handleChange}
                    required
                    placeholder="Street, City, State, PIN"
                    error={formErrors.pgAddress}
                  />
                  
                  <InputField
                    label="Contact Number"
                    name="pgContact"
                    type="tel"
                    icon={<FaPhone />}
                    value={formData.pgContact}
                    onChange={handleChange}
                    required
                    placeholder="9876543210"
                    maxLength={10}
                    inputMode="numeric"
                    error={formErrors.pgContact}
                  />
                  
                  <InputField
                    label="GSTIN (Optional)"
                    name="gstin"
                    icon={<FaGem />}
                    value={formData.gstin}
                    onChange={handleChange}
                    placeholder="22AAAAA0000A1Z5"
                    className="uppercase"
                    error={formErrors.gstin}
                  />
                  
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={prevStep}
                      className="flex-1 py-2.5 px-3 text-sm sm:py-3 sm:px-4 sm:text-base border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all duration-300"
                    >
                      Back
                    </button>
                    
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-2.5 px-3 text-sm sm:py-3 sm:px-4 sm:text-base bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    >
                      {loading ? (
                        <div className="flex items-center justify-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Creating Account...
                        </div>
                      ) : (
                        'Create Account'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <div className="mt-5 text-center sm:mt-6">
              <p className="text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
                Already have an account?{' '}
                <Link to="/login" className="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300">
                  Sign in here
                </Link>
              </p>
            </div>
        </div>
  );
};

export default Register;