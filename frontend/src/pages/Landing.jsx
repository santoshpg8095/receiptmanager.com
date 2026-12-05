import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  FaReceipt, 
  FaShieldAlt, 
  FaEnvelope, 
  FaQrcode, 
  FaChartLine, 
  FaArrowRight,
  FaChevronDown,
  FaChevronUp,
} from 'react-icons/fa';
import Navbar from '../components/Navbar';

const Landing = () => {
  const [openFaq, setOpenFaq] = useState(null);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const features = [
    {
      icon: <FaReceipt className="text-2xl sm:text-3xl" />,
      title: 'Payment receipts',
      description: 'Record tenant payments and create clear, numbered receipts.',
    },
    {
      icon: <FaShieldAlt className="text-2xl sm:text-3xl" />,
      title: 'Receipt verification',
      description: 'Scan a receipt QR to check its details, verification count, and recent check times.',
      id: 'receipt-verification',
    },
    {
      icon: <FaEnvelope className="text-2xl sm:text-3xl" />,
      title: 'Email delivery',
      description: 'Send receipts to tenants and track email status.',
    },
    {
      icon: <FaQrcode className="text-2xl sm:text-3xl" />,
      title: 'Rooms and tenants',
      description: 'Keep room occupancy and tenant payment history together.',
    },
    {
      icon: <FaChartLine className="text-2xl sm:text-3xl" />,
      title: 'History and reports',
      description: 'Search receipts, review payment activity, and export reports.',
    },
  ];

  const faqs = [
    {
      question: 'Can I manage rooms and tenants?',
      answer: 'Yes. Add rooms, keep tenant details, and review occupancy from the Rooms page.',
    },
    {
      question: 'How can a tenant verify a receipt?',
      answer: 'Each receipt includes a QR code and a verification link that can be opened without signing in.',
    },
    {
      question: 'Can I send receipts by email?',
      answer: 'Yes. Send a receipt to the tenant from the email tools and check its delivery status later.',
    },
    {
      question: 'Can I access the workspace on my phone?',
      answer: 'Yes. The workspace adapts to mobile screens as well as desktop browsers.',
    },
  ];

  return (
    <div className="app-page-background min-h-screen transition-colors duration-300">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden px-3 py-12 sm:px-4 sm:py-16 md:py-28">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-purple-600/5 dark:from-blue-400/5 dark:to-purple-400/5" />
        <div className="container mx-auto relative">
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300 mb-3">For PG owners and hostel managers</p>
            <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-6 leading-tight">
              PG receipt management
            </h1>
            
            <p className="text-base sm:text-lg md:text-xl text-gray-600 dark:text-gray-400 mb-6 sm:mb-10 max-w-3xl mx-auto">
              Manage rooms, record tenant payments, and send verifiable receipts from one workspace.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
              <Link
                to="/register"
                className="inline-flex items-center justify-center px-5 py-3 sm:px-8 sm:py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-2xl text-base sm:text-lg transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/30"
              >
                Create account
                <FaArrowRight className="ml-2 sm:ml-3" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-5 py-3 sm:px-8 sm:py-4 bg-white dark:bg-gray-800 text-gray-800 dark:text-white font-bold rounded-2xl text-base sm:text-lg border-2 border-gray-200 dark:border-gray-700 hover:border-blue-600 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-300"
              >
                Sign In
              </Link>
            </div>
            
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-white dark:bg-gray-800">
        <div className="container mx-auto px-3 sm:px-4">
          <div className="text-center mb-8 sm:mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4">
              Manage PG receipts in one place
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Keep payment, tenant, and receipt workflows connected.
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                id={feature.id}
                className="group bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 lg:p-8 border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300"
              >
                <div className="text-blue-600 dark:text-blue-400 mb-3 sm:mb-5 transform group-hover:scale-110 transition-transform duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-b from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
        <div className="container mx-auto px-3 sm:px-4">
          <div className="text-center mb-8 sm:mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4">
              A simple payment workflow
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              From tenant payment to receipt delivery.
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 max-w-4xl mx-auto">
            <div className="text-center relative">
              <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-2xl flex items-center justify-center text-xl sm:text-2xl font-bold mx-auto mb-3 sm:mb-5 shadow-lg">
                1
              </div>
              <div className="absolute top-10 left-1/2 w-full h-0.5 bg-gradient-to-r from-blue-500 to-transparent hidden md:block" />
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">Set up your workspace</h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                Add your property, rooms, and tenant details.
              </p>
            </div>
            
            <div className="text-center relative">
              <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-2xl flex items-center justify-center text-xl sm:text-2xl font-bold mx-auto mb-3 sm:mb-5 shadow-lg">
                2
              </div>
              <div className="absolute top-10 left-1/2 w-full h-0.5 bg-gradient-to-r from-purple-500 to-transparent hidden md:block" />
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">Record a payment</h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                Record rent and create a receipt for the tenant.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-green-500 to-green-600 text-white rounded-2xl flex items-center justify-center text-xl sm:text-2xl font-bold mx-auto mb-3 sm:mb-5 shadow-lg">
                3
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">Send and review</h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                Email receipts and follow payment activity in history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-b from-white to-gray-50 dark:from-gray-800 dark:to-gray-900">
        <div className="container mx-auto px-3 sm:px-4">
          <div className="text-center mb-8 sm:mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Get answers to common questions about PG Receipts.
            </p>
          </div>
          
          <div className="max-w-3xl mx-auto">
            {faqs.map((faq, index) => (
              <div key={index} className="mb-3 sm:mb-4">
                <button
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full flex justify-between items-center gap-3 p-4 sm:p-5 md:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 transition-all duration-300 text-left"
                >
                  <span className="text-sm sm:text-base md:text-lg font-medium text-gray-900 dark:text-white">{faq.question}</span>
                  {openFaq === index ? (
                    <FaChevronUp className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <FaChevronDown className="h-4 w-4 shrink-0 text-gray-400 dark:text-gray-500" />
                  )}
                </button>
                {openFaq === index && (
                  <div className="mt-2 p-4 sm:p-5 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                    <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Terms & Conditions Modal */}
      {showTerms && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-4xl max-h-[85vh] bg-white dark:bg-gray-800 rounded-2xl overflow-y-auto">
            <div className="p-4 sm:p-8">
              <div className="flex justify-between items-center mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">Terms & Conditions</h2>
                <button
                  onClick={() => setShowTerms(false)}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4 sm:space-y-6 text-sm sm:text-base text-gray-700 dark:text-gray-300">
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">1. Acceptance of Terms</h3>
                  <p>
                    By accessing and using PG Receipts, you accept and agree to be bound by the terms and provision of this agreement.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">2. Service Description</h3>
                  <p>
                    PG Receipts provides an online platform for PG owners and managers to generate, manage, and track payment receipts.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">3. User Responsibilities</h3>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>You are responsible for maintaining the confidentiality of your account</li>
                    <li>You must provide accurate and complete information</li>
                    <li>You agree to use the service only for lawful purposes</li>
                  </ul>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">4. Payment Terms</h3>
                  <p>
                    Free plan includes basic features. Premium features require subscription payment. All payments are non-refundable.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">5. Limitation of Liability</h3>
                  <p>
                    PG Receipts shall not be liable for any indirect, incidental, special, consequential or punitive damages.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">6. Termination</h3>
                  <p>
                    We reserve the right to terminate or suspend access to our service immediately, without prior notice.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">7. Changes to Terms</h3>
                  <p>
                    We reserve the right to modify these terms at any time. Users will be notified of any changes.
                  </p>
                </section>
              </div>
              
              <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t dark:border-gray-700">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {new Date().toLocaleDateString('en-IN', { 
                    day: 'numeric', 
                    month: 'long', 
                    year: 'numeric' 
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-4xl max-h-[85vh] bg-white dark:bg-gray-800 rounded-2xl overflow-y-auto">
            <div className="p-4 sm:p-8">
              <div className="flex justify-between items-center mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">Privacy Policy</h2>
                <button
                  onClick={() => setShowPrivacy(false)}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4 sm:space-y-6 text-sm sm:text-base text-gray-700 dark:text-gray-300">
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">1. Information We Collect</h3>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>Account information (name, email, PG details)</li>
                    <li>Receipt data (tenant information, payment details)</li>
                    <li>Usage data (how you use our platform)</li>
                    <li>Device information (IP address, browser type)</li>
                  </ul>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">2. How We Use Your Information</h3>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>To provide and maintain our service</li>
                    <li>To process transactions</li>
                    <li>To send important notifications</li>
                    <li>To improve our services</li>
                    <li>To comply with legal obligations</li>
                  </ul>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">3. Data Security</h3>
                  <p>
                    We implement industry-standard security measures including encryption, firewalls, and secure servers to protect your data.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">4. Data Retention</h3>
                  <p>
                    We retain your data only for as long as necessary to provide our services and comply with legal requirements.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">5. Third-Party Services</h3>
                  <p>
                    We use trusted third-party services for payment processing and email delivery. These services have their own privacy policies.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">6. Your Rights</h3>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>Right to access your personal data</li>
                    <li>Right to correct inaccurate data</li>
                    <li>Right to delete your data</li>
                    <li>Right to data portability</li>
                    <li>Right to withdraw consent</li>
                  </ul>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">7. Cookies</h3>
                  <p>
                    We use cookies to improve your experience. You can control cookies through your browser settings.
                  </p>
                </section>
                
                <section>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">8. Contact Us</h3>
                  <p>
                    For privacy-related questions, contact us at privacy@pgreceipts.com
                  </p>
                </section>
              </div>
              
              <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t dark:border-gray-700">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {new Date().toLocaleDateString('en-IN', { 
                    day: 'numeric', 
                    month: 'long', 
                    year: 'numeric' 
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CTA Section */}
      <section className="mx-3 sm:mx-4 lg:mx-8 my-6 sm:my-8 rounded-2xl overflow-hidden py-12 sm:py-16 md:py-20 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="container mx-auto px-3 sm:px-4 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 sm:mb-6">
            Ready to organize your PG receipts?
          </h2>
          <p className="text-sm sm:text-base md:text-xl text-blue-100 mb-6 sm:mb-10 max-w-2xl mx-auto">
            Create an account to manage rooms, payments, and receipts in one workspace.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center justify-center px-5 py-3 sm:px-8 sm:py-4 bg-white text-blue-600 font-bold rounded-2xl text-base sm:text-lg hover:shadow-2xl transition-all duration-300"
          >
            Create account
            <FaArrowRight className="ml-2 sm:ml-3" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-gray-950 text-white py-8 sm:py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4 flex items-center">
                <FaReceipt className="mr-2 h-5 w-5" />
                PG Receipts
              </h3>
              <p className="text-sm text-gray-400 max-w-sm">
                Room, tenant, payment, and receipt management for PGs and hostels.
              </p>
            </div>
            
            <div>
              <h4 className="text-base sm:text-lg font-bold mb-3 sm:mb-4">Explore</h4>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-3 text-sm">
                <li>
                  <Link to="/login" className="text-gray-400 hover:text-white transition">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-gray-400 hover:text-white transition">
                    Register
                  </Link>
                </li>
                <li>
                  <a href="/#receipt-verification" className="text-gray-400 hover:text-white transition">
                    Receipt verification
                  </a>
                </li>
                <li>
                  <button
                    onClick={() => setShowTerms(true)}
                    className="text-gray-400 hover:text-white transition text-left"
                  >
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setShowPrivacy(true)}
                    className="text-gray-400 hover:text-white transition text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
              </ul>
            </div>
            
          </div>
          
          <div className="border-t border-gray-800 dark:border-gray-700 mt-6 sm:mt-8 pt-5 sm:pt-6 text-center">
            <p className="text-xs sm:text-sm text-gray-400">
              &copy; {new Date().getFullYear()} PG Receipts. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;