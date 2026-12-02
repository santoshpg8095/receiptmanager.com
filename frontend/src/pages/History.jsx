import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import toast from 'react-hot-toast';
import {
  FaSearch, FaFilter, FaDownload, FaEnvelope, FaEye, FaTrash,
  FaCalendar, FaFilePdf, FaChartBar, FaRupeeSign, FaHistory,
  FaChevronLeft, FaChevronRight, FaChevronUp, FaChevronDown,
  FaPrint, FaQrcode, FaCheckCircle, FaTimesCircle, FaRegClock,
  FaEdit, FaTimes, FaUndo
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

// --- Simple inline spinner (kept for export/print buttons) ---
const Spinner = ({ size = 'medium' }) => {
  const sizeMap = { small: 'w-4 h-4', medium: 'w-8 h-8', large: 'w-12 h-12' };
  return (
    <div className={`${sizeMap[size] || sizeMap.medium} border-4 border-gray-200 dark:border-gray-600 border-t-blue-600 rounded-full animate-spin`} />
  );
};

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const currentYear = new Date().getFullYear();
const currentMonth = months[new Date().getMonth()];
const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

// --- Table Skeleton (replaces spinner while loading) ---
const TableSkeleton = () => (
  <div className="overflow-x-auto animate-pulse">
    <table className="w-full">
      <thead>
        <tr className="bg-gray-50 dark:bg-gray-700">
          <th className="p-4"><div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-20"></div></th>
          <th className="p-4"><div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-20"></div></th>
          <th className="p-4"><div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-16"></div></th>
          <th className="p-4"><div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-24"></div></th>
          <th className="p-4"><div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-16"></div></th>
        </tr>
      </thead>
      <tbody>
        {[...Array(5)].map((_, i) => (
          <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
            <td className="p-4">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg mr-3"></div>
                <div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 mb-1"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
                </div>
              </div>
            </td>
            <td className="p-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16 mt-1"></div>
            </td>
            <td className="p-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-12 mt-1"></div>
            </td>
            <td className="p-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
              <div className="flex gap-2 mt-2">
                <div className="h-5 w-12 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
              </div>
            </td>
            <td className="p-4">
              <div className="flex gap-2">
                <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const History = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReceipts, setTotalReceipts] = useState(0);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [selectedPaymentModes, setSelectedPaymentModes] = useState([]);
  const [isVerified, setIsVerified] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [printing, setPrinting] = useState(false);

  // State for optimistic delete
  const [deletingId, setDeletingId] = useState(null);

  const itemsPerPage = 10;

  // Build query params – memoized
  const buildQueryParams = useCallback((includePagination = true) => {
    const params = new URLSearchParams();

    if (includePagination) {
      params.set('page', currentPage);
      params.set('limit', itemsPerPage);
    } else {
      params.set('limit', 1000);
    }

    if (searchTerm) params.set('search', searchTerm);
    if (selectedMonth) params.set('month', selectedMonth);
    if (selectedYear) params.set('year', selectedYear);
    if (selectedStatus !== 'all') params.set('status', selectedStatus);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (minAmount) params.set('minAmount', minAmount);
    if (maxAmount) params.set('maxAmount', maxAmount);
    if (selectedPaymentModes.length > 0) {
      params.set('paymentMode', selectedPaymentModes.join(','));
    }
    if (isVerified !== 'all') params.set('isVerified', isVerified);

    return params;
  }, [
    currentPage, searchTerm, selectedMonth, selectedYear,
    selectedStatus, startDate, endDate, minAmount, maxAmount,
    selectedPaymentModes, isVerified
  ]);

  // Fetch receipts – memoized
  const fetchReceipts = useCallback(async () => {
    setLoading(true);
    try {
      const params = buildQueryParams(true);
      const response = await api.get(`/receipts?${params.toString()}`);
      setReceipts(response.data.receipts);
      setTotalPages(response.data.totalPages);
      setTotalReceipts(response.data.totalReceipts);
    } catch (error) {
      toast.error('Failed to load receipts');
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  // Fetch dashboard stats – with optional silent mode
  const fetchDashboardStats = useCallback(async (silent = false) => {
    if (!silent) setLoadingStats(true);
    try {
      const response = await api.get('/dashboard/stats');
      setDashboardStats(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
      if (!silent) toast.error('Failed to load dashboard statistics');
    } finally {
      if (!silent) setLoadingStats(false);
    }
  }, []);

  // Trigger fetches on filter/page change
  useEffect(() => {
    fetchReceipts();
  }, [fetchReceipts]);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const resetToCurrentMonth = () => {
    setSearchTerm('');
    setSelectedMonth(currentMonth);
    setSelectedYear(currentYear);
    setSelectedStatus('all');
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setSelectedPaymentModes([]);
    setIsVerified('all');
    setCurrentPage(1);
    setShowFilters(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  // ----- OPTIMISTIC DELETE (with silent stats refresh) -----
  const handleDelete = async (e, receiptId) => {
    e.preventDefault();
    if (deletingId) return;

    if (!window.confirm('Are you sure you want to delete this receipt?')) return;

    const deletedReceipt = receipts.find(r => r._id === receiptId);
    if (!deletedReceipt) return;

    // Optimistic update
    setReceipts(prev => prev.filter(r => r._id !== receiptId));
    setTotalReceipts(prev => prev - 1);
    setDeletingId(receiptId);

    setDashboardStats(prev => {
      if (!prev) return prev;
      const newStats = { ...prev };
      newStats.stats.totalReceipts = Math.max(0, (newStats.stats.totalReceipts || 0) - 1);
      const now = new Date();
      const currentMonthName = months[now.getMonth()];
      if (deletedReceipt.month === currentMonthName && deletedReceipt.year === now.getFullYear()) {
        newStats.stats.currentMonthReceipts = Math.max(0, (newStats.stats.currentMonthReceipts || 0) - 1);
        newStats.stats.currentMonthAmount = Math.max(0, (newStats.stats.currentMonthAmount || 0) - (deletedReceipt.amountPaid || 0));
      }
      return newStats;
    });

    try {
      await api.delete(`/receipts/${receiptId}`);
      toast.success('Receipt deleted successfully');
      fetchDashboardStats(true); // silent refresh
    } catch (error) {
      // Rollback
      setReceipts(prev => {
        const newList = [...prev, deletedReceipt];
        return newList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      });
      setTotalReceipts(prev => prev + 1);
      fetchDashboardStats(true);
      toast.error('Failed to delete receipt');
    } finally {
      setDeletingId(null);
    }
  };

  // Other handlers
  const handleEdit = (receiptId) => {
    navigate(`/receipts/edit/${receiptId}`);
  };

  const handleDownload = async (receiptId, receiptNumber) => {
    try {
      const response = await api.get(`/receipts/${receiptId}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receipt-${receiptNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Receipt downloaded successfully');
    } catch (error) {
      toast.error('Failed to download receipt');
    }
  };

  const handleEmail = async (receiptId, tenantEmail) => {
    if (!tenantEmail) {
      toast.error('No email address available');
      return;
    }
    try {
      await api.post('/email/send', { receiptId, recipientEmail: tenantEmail });
      toast.success('Receipt sent via email successfully');
      fetchReceipts();
      fetchDashboardStats(true);
    } catch (error) {
      toast.error('Failed to send email');
    }
  };

  const handleViewDetails = (receiptId) => {
    navigate(`/receipts/${receiptId}`);
  };

  // --- CSV Export ---
  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const params = buildQueryParams(false);
      const response = await api.get(`/receipts?${params.toString()}`);
      const allReceipts = response.data.receipts;

      if (allReceipts.length === 0) {
        toast.error('No receipts to export with current filters');
        setExporting(false);
        return;
      }

      const headers = [
        'Receipt Number', 'Tenant Name', 'Tenant Email', 'Tenant Phone',
        'Room Number', 'Payment Type', 'Tenant Joining Date', 'Month', 'Year', 'Amount (₹)', 'Payment Mode',
        'Transaction ID', 'For Month', 'Created Date', 'Emailed Status',
        'Verification Count', 'Balance Due'
      ];

      const rows = allReceipts.map(receipt => [
        `"${receipt.receiptNumber || ''}"`,
        `"${receipt.tenantName || ''}"`,
        `"${receipt.tenantEmail || ''}"`,
        `"${receipt.tenantPhone || ''}"`,
        `"${receipt.roomNumber || ''}"`,
        `"${receipt.paymentType === 'initial' ? 'Initial payment' : receipt.paymentType === 'monthly' ? 'Monthly payment' : 'Unclassified legacy record'}"`,
        `"${receipt.tenantJoiningDate ? new Date(receipt.tenantJoiningDate).toLocaleDateString('en-IN') : ''}"`,
        `"${receipt.month || ''}"`,
        `"${receipt.year || ''}"`,
        `"${(receipt.amountPaid || 0).toFixed(2)}"`,
        `"${receipt.paymentMode || ''}"`,
        `"${receipt.transactionId || ''}"`,
        `"${receipt.forMonth || ''}"`,
        `"${new Date(receipt.createdAt).toLocaleDateString('en-IN')}"`,
        `"${receipt.sentViaEmail ? 'Yes' : 'No'}"`,
        `"${receipt.verificationCount || 0}"`,
        `"${(receipt.balanceDue || 0).toFixed(2)}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receipts_export_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(`Exported ${allReceipts.length} receipts successfully`);
    } catch (error) {
      toast.error('Failed to export CSV');
      console.error(error);
    } finally {
      setExporting(false);
    }
  };

  // --- Print Report ---
  const handlePrintReport = async () => {
    setPrinting(true);
    try {
      const params = buildQueryParams(false);
      const response = await api.get(`/receipts?${params.toString()}`);
      const filteredReceipts = response.data.receipts;

      if (filteredReceipts.length === 0) {
        toast.error('No receipts to print with current filters');
        setPrinting(false);
        return;
      }

      const totalAmount = filteredReceipts.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
      const emailedCount = filteredReceipts.filter(r => r.sentViaEmail).length;

      const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Receipts Report - ${user?.pgName || 'PG Receipts'}</title>
          <style>
            @media print {
              body { font-family: Arial, sans-serif; margin: 20px; background: white; }
              .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
              .header h1 { margin: 0; color: #2563eb; }
              .header p { margin: 5px 0; color: #666; }
              .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
              .stat-card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; text-align: center; }
              .stat-value { font-size: 24px; font-weight: bold; color: #2563eb; }
              .stat-label { color: #666; font-size: 14px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th { background: #f3f4f6; padding: 12px; text-align: left; border: 1px solid #ddd; }
              td { padding: 10px; border: 1px solid #ddd; }
              .footer { margin-top: 40px; text-align: center; color: #666; font-size: 12px; }
              .status-emailed { background: #dcfce7; color: #166534; padding: 4px 8px; border-radius: 4px; }
              .status-pending { background: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 4px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${user?.pgName || 'PG Receipts'} - Receipts Report</h1>
            <p>Generated on: ${new Date().toLocaleString('en-IN')}</p>
            <p>Total Receipts (filtered): ${filteredReceipts.length}</p>
            <p>Filters applied: ${selectedMonth ? `Month: ${selectedMonth}` : ''} ${selectedYear ? `Year: ${selectedYear}` : ''} ${searchTerm ? `Search: "${searchTerm}"` : ''}</p>
          </div>

          <div class="stats">
            <div class="stat-card">
              <div class="stat-value">${filteredReceipts.length}</div>
              <div class="stat-label">Total Receipts</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${filteredReceipts.filter(r => {
        const d = new Date(r.createdAt);
        return d.getMonth() === new Date().getMonth() && d.getFullYear() === new Date().getFullYear();
      }).length}</div>
              <div class="stat-label">This Month</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">₹${totalAmount.toLocaleString('en-IN')}</div>
              <div class="stat-label">Total Amount</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${emailedCount}</div>
              <div class="stat-label">Emailed</div>
            </div>
          </div>

          <h2>Receipts List</h2>
          <table>
            <thead>
              <tr>
                <th>Receipt No</th>
                <th>Tenant</th>
                <th>Room</th>
                <th>Amount</th>
                <th>Month</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filteredReceipts.map(receipt => `
                <tr>
                  <td>${receipt.receiptNumber}</td>
                  <td>${receipt.tenantName}</td>
                  <td>${receipt.roomNumber}</td>
                  <td>₹${(receipt.amountPaid || 0).toLocaleString('en-IN')}</td>
                  <td>${receipt.forMonth}</td>
                  <td>${new Date(receipt.createdAt).toLocaleDateString('en-IN')}</td>
                  <td>
                    <span class="${receipt.sentViaEmail ? 'status-emailed' : 'status-pending'}">
                      ${receipt.sentViaEmail ? 'Emailed' : 'Not Emailed'}
                    </span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="footer">
            <p>Report generated by PG Receipts System</p>
            <p>Page 1 of 1</p>
          </div>
        </body>
        </html>
      `;

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Please allow popups for this site');
        setPrinting(false);
        return;
      }
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();

      setTimeout(() => {
        printWindow.print();
        printWindow.onafterprint = () => printWindow.close();
        setPrinting(false);
      }, 500);

    } catch (error) {
      toast.error('Failed to generate print report');
      console.error(error);
      setPrinting(false);
    }
  };

  // --- Helper functions ---
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const stats = (() => {
    if (dashboardStats) {
      const stats = dashboardStats.stats;
      return {
        total: stats.totalReceipts,
        thisMonth: stats.currentMonthReceipts,
        totalRevenue: stats.currentMonthAmount,
        emailed: receipts.filter(r => r.sentViaEmail).length,
        pending: receipts.filter(r => !r.sentViaEmail && r.tenantEmail).length,
        emailedPercentage: receipts.length > 0 ? Math.round((receipts.filter(r => r.sentViaEmail).length / receipts.length) * 100) : 0,
        receiptChange: stats.receiptChange ? `${stats.receiptChange >= 0 ? '+' : ''}${stats.receiptChange}%` : '+12%',
        revenueChange: stats.amountChange ? `${stats.amountChange >= 0 ? '+' : ''}${stats.amountChange}%` : '+8%'
      };
    }
    const filtered = receipts;
    return {
      total: filtered.length,
      thisMonth: filtered.filter(r => {
        const d = new Date(r.createdAt);
        return d.getMonth() === new Date().getMonth() && d.getFullYear() === new Date().getFullYear();
      }).length,
      totalRevenue: filtered.reduce((sum, r) => sum + (r.amountPaid || 0), 0),
      emailed: filtered.filter(r => r.sentViaEmail).length,
      pending: filtered.filter(r => !r.sentViaEmail && r.tenantEmail).length,
      emailedPercentage: filtered.length > 0 ? Math.round((filtered.filter(r => r.sentViaEmail).length / filtered.length) * 100) : 0,
      receiptChange: '+0%',
      revenueChange: '+0%'
    };
  })();

  const showStatsSkeleton = loadingStats && !dashboardStats;

  return (
    <div className="app-page-background min-h-screen p-3 sm:p-4 md:p-6 lg:p-8 transition-colors duration-300">
      {/* Header */}
      <div className="mb-4 sm:mb-6 md:mb-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-1.5 sm:p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-md">
                <FaHistory className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                Receipt History
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={resetToCurrentMonth}
              className="px-3 py-2 sm:px-4 text-xs sm:text-sm bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl hover:from-amber-600 hover:to-amber-700 transition-all shadow-md flex items-center gap-2"
              title="Reset filters to current month"
            >
              <FaUndo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Reset to This Month</span>
            </button>
            <button
              onClick={() => navigate('/rooms')}
              className="px-3 py-2 sm:px-4 text-xs sm:text-sm bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-md flex items-center gap-2"
            >
              <FaFilePdf className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="font-medium">Record Payment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards Skeleton or Actual */}
      {showStatsSkeleton ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          {[1, 2, 3, 4, 5].map((_, index) => (
            <div key={index} className={`bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 text-white rounded-2xl shadow-lg p-3 sm:p-5 md:p-6 animate-pulse ${index === 4 ? 'col-span-2 lg:col-span-1' : ''}`}>
              <div className="flex justify-between items-start mb-2 sm:mb-4">
                <div>
                  <div className="h-4 bg-gray-300 dark:bg-gray-500 rounded w-24 mb-2"></div>
                  <div className="h-8 bg-gray-300 dark:bg-gray-500 rounded w-16"></div>
                </div>
                <div className="p-2 sm:p-3 bg-gray-400/20 backdrop-blur-sm rounded-xl">
                  <div className="h-6 w-6 bg-gray-300 dark:bg-gray-500 rounded"></div>
                </div>
              </div>
              <div className="pt-4 border-t border-gray-300/20">
                <div className="h-4 bg-gray-300 dark:bg-gray-500 rounded w-20"></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-6 mb-6 md:mb-8">
          {[
            { title: 'Total Receipts', value: stats.total, icon: FaFilePdf, color: 'from-blue-500 to-blue-600', change: stats.receiptChange },
            { title: 'This Month', value: stats.thisMonth, icon: FaCalendar, color: 'from-emerald-500 to-green-500', description: `${stats.thisMonth} receipts` },
            { title: 'Total Revenue', value: `₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}`, icon: FaRupeeSign, color: 'from-amber-500 to-orange-500', change: stats.revenueChange },
            { title: 'Emailed', value: stats.emailed, icon: FaEnvelope, color: 'from-purple-500 to-violet-500', percentage: `${stats.emailedPercentage}% sent` },
            { title: 'Pending', value: stats.pending, icon: FaRegClock, color: 'from-rose-500 to-pink-500', description: 'Need email' }
          ].map((stat, index) => (
            <div key={index} className={`bg-gradient-to-br ${stat.color} text-white rounded-xl shadow-sm transition-all duration-300 p-2.5 sm:p-3 min-w-0 ${index === 4 ? 'col-span-2 lg:col-span-1' : ''}`}>
              <div className="flex justify-between items-start mb-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm opacity-90 mb-1">{stat.title}</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold break-words">{stat.value}</p>
                </div>
                <div className="p-2 bg-white/20 rounded-lg">
                  <stat.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="pt-2 border-t border-white/20">
                {stat.change && <span className="text-sm opacity-90">{stat.change}</span>}
                {stat.description && <span className="text-sm opacity-90">{stat.description}</span>}
                {stat.percentage && <span className="text-sm opacity-90">{stat.percentage}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search and Filters – always visible, no skeleton needed */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700 mb-4 sm:mb-6 md:mb-8">
        <div className="p-3 sm:p-5 md:p-6 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-800">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <form onSubmit={handleSearchSubmit} className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                  <FaSearch className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-16 sm:pl-12 sm:pr-20 py-2.5 sm:py-3 text-sm border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Search name, phone, or receipt..."
                />
                <button
                  type="submit"
                  className="absolute inset-y-0 right-0 pr-3 sm:pr-4 flex items-center text-blue-600 dark:text-blue-400 font-medium text-xs sm:text-sm"
                >
                  Search
                </button>
              </div>
            </form>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-3 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              <FaFilter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm font-medium">Filters</span>
              {showFilters ? <FaChevronUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <FaChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            </button>
          </div>

          {showFilters && (
            <div className="mt-4 sm:mt-6 p-3 sm:p-5 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Month */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Month</label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">All Months</option>
                    {months.map(month => (
                      <option key={month} value={month}>{month}</option>
                    ))}
                  </select>
                </div>

                {/* Year */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Year</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">All Years</option>
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email Status</label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="all">All</option>
                    <option value="emailed">Emailed</option>
                    <option value="pending">Not Emailed</option>
                  </select>
                </div>

                {/* Date Range */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">From Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">To Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Amount Range */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Min Amount</label>
                  <input
                    type="number"
                    value={minAmount}
                    onChange={(e) => setMinAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Max Amount</label>
                  <input
                    type="number"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                    placeholder="99999"
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Payment Mode</label>
                  <select
                    multiple
                    value={selectedPaymentModes}
                    onChange={(e) => {
                      const options = e.target.options;
                      const values = [];
                      for (let i = 0; i < options.length; i++) {
                        if (options[i].selected) values.push(options[i].value);
                      }
                      setSelectedPaymentModes(values);
                    }}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white h-24"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="upi">UPI</option>
                    <option value="cheque">Cheque</option>
                    <option value="other">Other</option>
                  </select>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Hold Ctrl (Cmd) to select multiple</p>
                </div>

                {/* Verification Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Verification</label>
                  <select
                    value={isVerified}
                    onChange={(e) => setIsVerified(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="all">All</option>
                    <option value="true">Verified</option>
                    <option value="false">Not Verified</option>
                  </select>
                </div>

                {/* Clear filters button */}
                <div className="flex items-end">
                  <button
                    onClick={resetToCurrentMonth}
                    className="w-full px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all font-medium flex items-center justify-center gap-2"
                  >
                    <FaTimes className="h-4 w-4" />
                    Reset to Current Month
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Receipts Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700 mb-6 md:mb-8">
        <div className="p-3 sm:p-5 md:p-6 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-800">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-white">All Receipts</h3>
              <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm mt-1">
                {!loading && (
                  <>
                    Showing {receipts.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0} to {Math.min(currentPage * itemsPerPage, totalReceipts)} of {totalReceipts} receipts
                    {selectedMonth && ` · Month: ${selectedMonth}`}
                    {selectedYear && ` · Year: ${selectedYear}`}
                  </>
                )}
              </p>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
              <button
                onClick={handleExportCSV}
                disabled={exporting || loading}
                className="flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 border-2 border-emerald-600 text-emerald-600 dark:border-emerald-500 dark:text-emerald-400 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-all disabled:opacity-50"
              >
                {exporting ? <Spinner size="small" /> : <FaDownload className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />}
                <span className="text-xs sm:text-sm font-medium">{exporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>
              <button
                onClick={handlePrintReport}
                disabled={printing || loading}
                className="flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 border-2 border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-400 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all disabled:opacity-50"
              >
                {printing ? <Spinner size="small" /> : <FaPrint className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />}
                <span className="text-xs sm:text-sm font-medium">{printing ? 'Loading...' : 'Print Report'}</span>
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : receipts.length === 0 ? (
          <div className="p-5 sm:p-8 lg:p-12 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-5 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 rounded-full flex items-center justify-center">
              <FaFilePdf className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2">
              {searchTerm || selectedMonth || selectedYear || selectedStatus !== 'all' || startDate || endDate || minAmount || maxAmount || selectedPaymentModes.length > 0 || isVerified !== 'all'
                ? 'No matching receipts found'
                : 'No receipts generated yet'}
            </h3>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-4 sm:mb-6">
              {searchTerm || selectedMonth || selectedYear || selectedStatus !== 'all' || startDate || endDate || minAmount || maxAmount || selectedPaymentModes.length > 0 || isVerified !== 'all'
                ? 'Try adjusting your filters to see more results'
                : 'Create your first receipt to start managing payments'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center max-w-xs mx-auto sm:max-w-none">
              {(searchTerm || selectedMonth || selectedYear || selectedStatus !== 'all' || startDate || endDate || minAmount || maxAmount || selectedPaymentModes.length > 0 || isVerified !== 'all') && (
                <button
                  onClick={resetToCurrentMonth}
                  className="px-4 py-2.5 sm:px-6 sm:py-3 text-sm sm:text-base bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
                >
                  Reset to Current Month
                </button>
              )}
              <button
                onClick={() => navigate('/rooms')}
                className="px-4 py-2.5 sm:px-6 sm:py-3 text-sm sm:text-base border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                Go to Rooms & Payments
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700">
                    <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Receipt Details</th>
                    <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Tenant Information</th>
                    <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Payment</th>
                    <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Date & Status</th>
                    <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((receipt) => (
                    <tr
                      key={receipt._id}
                      className="border-b border-gray-100 dark:border-gray-700 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 transition-colors duration-150 group"
                    >
                      <td className="p-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30 flex items-center justify-center mr-3">
                            <FaFilePdf className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <p className="font-bold text-blue-600 dark:text-blue-400 text-sm">{receipt.receiptNumber}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Room {receipt.roomNumber}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white text-sm">{receipt.tenantName}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{receipt.tenantPhone}</p>
                          {receipt.tenantEmail && (
                            <p className="text-sm text-blue-600 dark:text-blue-400 truncate max-w-xs">{receipt.tenantEmail}</p>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-green-600 dark:text-green-400 text-sm">
                            ₹{receipt.amountPaid?.toLocaleString('en-IN')}
                          </p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {receipt.paymentType === 'initial' ? 'New joiner / initial payment' : receipt.paymentType === 'monthly' ? 'Monthly payment' : 'Unclassified legacy record'}
                          </p>
                          {receipt.tenantJoiningDate && (
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              Joined {new Date(receipt.tenantJoiningDate).toLocaleDateString('en-IN')}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded inline-block mt-1">
                            {receipt.forMonth}
                          </p>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-2">
                          <div className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                            <FaCalendar className="mr-2 text-gray-400 dark:text-gray-500" />
                            <span>{formatDate(receipt.createdAt)}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {receipt.sentViaEmail ? (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400">
                                <FaCheckCircle className="h-3 w-3 mr-1" />
                                Emailed
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400">
                                <FaTimesCircle className="h-3 w-3 mr-1" />
                                Not Emailed
                              </span>
                            )}
                            {receipt.verificationCount > 0 && (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400">
                                <FaQrcode className="h-3 w-3 mr-1" />
                                Verified {receipt.verificationCount}x
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2 opacity-70 hover:opacity-100 transition-opacity duration-200">
                          <button
                            onClick={() => handleEdit(receipt._id)}
                            className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-800/50 transition-colors hover:scale-110"
                            title="Edit Receipt"
                          >
                            <FaEdit className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => handleViewDetails(receipt._id)}
                            className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-800/50 transition-colors hover:scale-110"
                            title="View Details"
                          >
                            <FaEye className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => handleDownload(receipt._id, receipt.receiptNumber)}
                            className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-800/50 transition-colors hover:scale-110"
                            title="Download PDF"
                          >
                            <FaDownload className="h-4 w-4" />
                          </button>

                          {receipt.tenantEmail && (
                            <button
                              onClick={() => handleEmail(receipt._id, receipt.tenantEmail)}
                              className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-800/50 transition-colors hover:scale-110"
                              title="Email Receipt"
                            >
                              <FaEnvelope className="h-4 w-4" />
                            </button>
                          )}

                          {/* DELETE BUTTON with optimistic delete */}
                          <button
                            onClick={(e) => handleDelete(e, receipt._id)}
                            disabled={deletingId === receipt._id}
                            className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-800/50 transition-colors hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Delete Receipt"
                          >
                            {deletingId === receipt._id ? (
                              <Spinner size="small" />
                            ) : (
                              <FaTrash className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-5 md:p-6 border-t border-gray-100 dark:border-gray-700">
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">Page {currentPage} of {totalPages}</span>
                  <span className="mx-2">•</span>
                  <span>{totalReceipts} total receipts</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <FaChevronLeft className="h-4 w-4 text-gray-700 dark:text-gray-300" />
                  </button>

                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all ${currentPage === pageNum
                              ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                              : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <FaChevronRight className="h-4 w-4 text-gray-700 dark:text-gray-300" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Summary Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700">
        <div className="p-3 sm:p-5 md:p-6 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-800">
          <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-white flex items-center">
            <FaChartBar className="mr-2 h-4 w-4 sm:h-5 sm:w-5 text-blue-600 dark:text-blue-400" />
            Quick Summary
          </h3>
        </div>
        <div className="p-3 sm:p-5 md:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-6">
            <div className="p-3 sm:p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <h4 className="text-sm sm:text-base font-medium text-blue-800 dark:text-blue-400">Recent Activity</h4>
                <FaHistory className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                {stats.thisMonth} receipts created this month
              </p>
              <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 mt-1">
                {stats.emailed} emails sent (from current page)
              </p>
            </div>

            <div className="p-3 sm:p-4 bg-gradient-to-br from-emerald-50 to-green-100 dark:from-emerald-900/20 dark:to-green-800/20 rounded-xl">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <h4 className="text-sm sm:text-base font-medium text-emerald-800 dark:text-emerald-400">Revenue Insights</h4>
                <FaRupeeSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                Total: ₹{(stats.totalRevenue || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 mt-1">
                Average per receipt: ₹{Math.round((stats.totalRevenue || 0) / Math.max(stats.total || 1, 1)).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="p-3 sm:p-4 bg-gradient-to-br from-amber-50 to-orange-100 dark:from-amber-900/20 dark:to-orange-800/20 rounded-xl">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <h4 className="text-sm sm:text-base font-medium text-amber-800 dark:text-amber-400">Action Required</h4>
                <FaRegClock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {stats.pending || 0} receipts pending email (from current page)
                </p>
                <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {(stats.total || 0) - (stats.emailed || 0)} can be edited
                </p>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  onClick={() => navigate('/email')}
                  className="px-3 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs rounded-lg hover:from-amber-600 hover:to-orange-600 transition-all"
                >
                  Send Emails
                </button>
                <button
                  onClick={() => fetchDashboardStats(true)}
                  className="px-3 py-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all"
                >
                  Refresh Stats
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="text-center text-gray-500 dark:text-gray-400 text-sm">
          <p>History dashboard last updated • {new Date().toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
      </div>
    </div>
  );
};

export default History;