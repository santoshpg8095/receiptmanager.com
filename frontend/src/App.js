import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { X } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import SaasHeader from './components/SaasHeader';
import SaasSidebar from './components/SaasSidebar';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import Profile from './pages/Profile';
import VerifyReceipt from './pages/VerifyReceipt';
import ReceiptDetails from './pages/ReceiptDetails';
import Email from './pages/Email'; 
import Analytics from './pages/Analytics';
import EditReceipt from './pages/EditReceipt';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword'; 
import Rooms from './pages/Rooms';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" />;
    }

    return children;
};

// App.js - Updated DashboardLayout with dark mode
const DashboardLayout = ({ children }) => {
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    return (
        <div className="app-shell">
            <SaasHeader />
            <div className="app-body">
                <SaasSidebar
                    isOpen={isMobileSidebarOpen}
                    onOpen={() => setIsMobileSidebarOpen(true)}
                    onClose={() => setIsMobileSidebarOpen(false)}
                />
                <main className="app-main">
                    <div className="app-content">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

const AuthModalRoute = ({ children }) => {
    const navigate = useNavigate();

    return (
        <>
            <Landing />
            <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-gray-950/60 p-3 backdrop-blur-sm sm:items-center sm:p-6">
                <button
                    type="button"
                    className="absolute inset-0 h-full w-full cursor-default"
                    onClick={() => navigate('/')}
                    aria-label="Close authentication dialog"
                />
                <section
                    role="dialog"
                    aria-modal="true"
                    aria-label="Account access"
                    className="relative z-10 my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
                >
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                    {children}
                </section>
            </div>
        </>
    );
};

const App = () => {
    useEffect(() => {
        const blurNumericInputOnWheel = (event) => {
            const input = event.target;
            if (input instanceof HTMLInputElement && input.type === 'number') {
                event.preventDefault();
                if (input === document.activeElement) input.blur();
            }
        };
        document.addEventListener('wheel', blurNumericInputOnWheel, { capture: true, passive: false });
        return () => document.removeEventListener('wheel', blurNumericInputOnWheel, true);
    }, []);

    return (
        <Router>
            <AuthProvider>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: { background: '#363636', color: '#fff' },
                        success: { duration: 3000, style: { background: '#10B981' } },
                        error: { duration: 4000, style: { background: '#EF4444' } },
                    }}
                />

                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<AuthModalRoute><Login /></AuthModalRoute>} />
                    <Route path="/register" element={<AuthModalRoute><Register /></AuthModalRoute>} />
                    <Route path="/verify" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <VerifyReceipt />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/verify/:hash" element={<VerifyReceipt />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    {/* Protected Routes with Dashboard Layout */}
                    <Route path="/dashboard" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <Dashboard />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    <Route path="/rooms" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <Rooms />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    <Route path="/receipts" element={<Navigate to="/rooms" replace />} />

                    <Route path="/receipts/:id" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <ReceiptDetails />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    <Route path="/history" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <History />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    <Route path="/email" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <Email />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    <Route path="/analytics" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <Analytics />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />

                    <Route path="/profile" element={
                        <ProtectedRoute>
                            <DashboardLayout>
                                <Profile />
                            </DashboardLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="/receipts/edit/:id" element={
  <ProtectedRoute>
    <DashboardLayout>
      <EditReceipt />
    </DashboardLayout>
  </ProtectedRoute>
} />

                    {/* Fallback Route */}
                    <Route path="*" element={<Navigate to="/" />} />
                </Routes>
            </AuthProvider>
        </Router>
    );
};

export default App;
