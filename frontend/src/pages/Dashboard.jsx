import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/api';
import { 
  FaPlus, FaReceipt, FaUsers, FaChartLine,
  FaEnvelope, FaDownload, FaEye, FaChartBar, FaHistory, 
  FaQrcode, FaPrint, FaArrowRight, FaSync, FaBed, FaHome
} from 'react-icons/fa';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Building2, BedDouble, DoorOpen, Users, IndianRupee, Plus, ArrowUpRight, CreditCard, Eye } from 'lucide-react';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Dashboard = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [stats, setStats] = useState(null);
  const [recentReceipts, setRecentReceipts] = useState([]);
  const [roomStats, setRoomStats] = useState({
    totalRooms: 0, occupiedRooms: 0, vacantRooms: 0, totalBeds: 0, occupiedBeds: 0, emptyBeds: 0
  });
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState('month');

  // ----- Fetch data with optional silent mode -----
  const fetchDashboardData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [statsRes, recentRes, roomsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/receipts?limit=5'),
        api.get('/rooms')
      ]);
      setStats(statsRes.data);
      setRecentReceipts(recentRes.data.receipts || []);
      setRoomStats(roomsRes.data.stats || {
        totalRooms: 0, occupiedRooms: 0, vacantRooms: 0, totalBeds: 0, occupiedBeds: 0, emptyBeds: 0
      });
    } catch (error) {
      console.error('❌ Dashboard fetch error:', error);
      if (!silent) {
        toast.error('Failed to load dashboard data: ' + (error.response?.data?.message || error.message));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ----- Helper: Filter data based on selected period -----
  const getFilteredData = useCallback(() => {
    if (!stats?.yearlyStats?.length) {
      return { months: [], totalAmount: 0, totalReceipts: 0 };
    }

    const yearly = stats.yearlyStats;
    const currentMonth = new Date().getMonth();
    let filteredMonths = [];

    switch (filterPeriod) {
      case 'month':
        filteredMonths = [yearly[currentMonth] || null];
        break;
      case 'quarter': {
        const start = Math.max(currentMonth - 2, 0);
        filteredMonths = yearly.slice(start, currentMonth + 1);
        break;
      }
      case 'year':
        filteredMonths = yearly;
        break;
      default:
        filteredMonths = [yearly[currentMonth] || null];
        break;
    }

    const validMonths = filteredMonths.filter(m => m != null);
    let totalAmount = 0;
    let totalReceipts = 0;
    validMonths.forEach(m => {
      totalAmount += m.totalAmount || 0;
      totalReceipts += m.receiptCount || 0;
    });

    return { months: validMonths, totalAmount, totalReceipts };
  }, [stats, filterPeriod]);

  const filteredData = getFilteredData();

  // Prepare chart data (using filtered months)
  const monthLabels = filteredData.months.map((m, idx) => m.month || `Month ${idx + 1}`);
  const monthValues = filteredData.months.map(m => m.totalAmount || 0);

  const monthlyData = {
    labels: monthLabels.length ? monthLabels : ['No Data'],
    datasets: [
      {
        label: 'Revenue (₹)',
        data: monthLabels.length ? monthValues : [0],
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(99, 102, 241)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
      },
    ],
  };

  // Payment mode chart data
  const paymentModeData = {
    labels: stats?.paymentModeStats?.map(p => {
      const mode = p._id;
      return mode === 'cash' ? 'Cash' :
             mode === 'bank_transfer' ? 'Bank Transfer' :
             mode === 'upi' ? 'UPI' :
             mode === 'cheque' ? 'Cheque' : 'Other';
    }) || [],
    datasets: [
      {
        label: 'Payment Distribution',
        data: stats?.paymentModeStats?.map(p => p.count) || [],
        backgroundColor: [
          'rgba(59, 130, 246, 0.9)',
          'rgba(16, 185, 129, 0.9)',
          'rgba(245, 158, 11, 0.9)',
          'rgba(239, 68, 68, 0.9)',
          'rgba(139, 92, 246, 0.9)',
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(16, 185, 129)',
          'rgb(245, 158, 11)',
          'rgb(239, 68, 68)',
          'rgb(139, 92, 246)',
        ],
        borderWidth: 2,
        hoverOffset: 20,
      },
    ],
  };


  // ---- Skeleton Loader (replaces old spinner) ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-4 md:p-6 lg:p-8 transition-colors duration-300 animate-pulse">
        {/* Header Skeleton */}
        <div className="mb-6 md:mb-8 lg:mb-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="h-8 w-64 bg-gray-300 dark:bg-gray-700 rounded-lg mb-3"></div>
              <div className="h-4 w-48 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-24 bg-gray-300 dark:bg-gray-700 rounded-xl"></div>
              <div className="h-6 w-32 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Quick Actions Skeleton */}
        <div className="mb-6 md:mb-8 lg:mb-10">
          <div className="h-7 w-40 bg-gray-300 dark:bg-gray-700 rounded-lg mb-4"></div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-gray-300 dark:bg-gray-700 rounded-2xl p-5 h-32"></div>
            ))}
          </div>
        </div>

        {/* Stats Overview Skeleton */}
        <div className="mb-6 md:mb-8 lg:mb-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6">
            <div className="h-7 w-48 bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
            <div className="flex gap-2">
              <div className="h-9 w-16 bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
              <div className="h-9 w-16 bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
              <div className="h-9 w-16 bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
              <div className="h-9 w-16 bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-gray-300 dark:bg-gray-700 rounded-2xl p-5 md:p-6 h-36"></div>
            ))}
          </div>
        </div>

        {/* Charts Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
          <div className="bg-gray-300 dark:bg-gray-700 rounded-2xl p-5 md:p-6 h-80"></div>
          <div className="bg-gray-300 dark:bg-gray-700 rounded-2xl p-5 md:p-6 h-80"></div>
        </div>

        {/* Recent Receipts Skeleton */}
        <div className="bg-gray-300 dark:bg-gray-700 rounded-2xl p-5 md:p-6 mb-6 md:mb-8 lg:mb-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div className="h-7 w-48 bg-gray-400 dark:bg-gray-600 rounded-lg"></div>
            <div className="h-9 w-24 bg-gray-400 dark:bg-gray-600 rounded-lg"></div>
          </div>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-8 w-8 bg-gray-400 dark:bg-gray-600 rounded-lg"></div>
                <div className="flex-1 h-4 bg-gray-400 dark:bg-gray-600 rounded"></div>
                <div className="h-4 w-20 bg-gray-400 dark:bg-gray-600 rounded"></div>
                <div className="h-4 w-16 bg-gray-400 dark:bg-gray-600 rounded"></div>
                <div className="h-4 w-12 bg-gray-400 dark:bg-gray-600 rounded"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-300 dark:bg-gray-700 rounded-2xl p-5 md:p-6 h-32"></div>
          ))}
        </div>
      </div>
    );
  }

  // ---- Actual Dashboard Content ----
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-3 md:p-5 transition-colors duration-300">
      {/* Header */}
      <div className="mb-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">
              Welcome back, {user?.name || 'User'}! 👋
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2 text-sm md:text-base">
              Here's what's happening with your PG receipts today.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchDashboardData(true)}
              className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm text-gray-700 dark:text-gray-300"
              title="Refresh data silently"
            >
              <FaSync className="h-4 w-4" />
              <span>Refresh</span>
            </button>
            <span className="text-xs md:text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full font-medium">
              {new Date().toLocaleDateString('en-IN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-4">
        <h2 className="text-base md:text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center">
          <FaPlus className="mr-2 text-blue-600 dark:text-blue-400" />
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Record Payment',
              description: 'Rooms & tenants',
              icon: FaReceipt,
              color: 'from-blue-500 to-blue-600',
              link: '/rooms',
            },
            {
              title: 'View History',
              description: 'All receipts',
              icon: FaHistory,
              color: 'from-emerald-500 to-green-500',
              link: '/history',
            },
            {
              title: 'Send Email',
              description: 'Share receipts',
              icon: FaEnvelope,
              color: 'from-purple-500 to-violet-500',
              link: '/email',
            },
            {
              title: 'Try Demo',
              description: 'Test features',
              icon: FaChartLine,
              color: 'from-amber-500 to-orange-500',
              onClick: async () => {
                try {
                  const currentMonth = new Date().toLocaleString('default', { month: 'long' });
                  const currentYear = new Date().getFullYear();
                  const testData = {
                    tenantName: 'Test Tenant',
                    tenantEmail: 'test@example.com',
                    tenantPhone: '9876543210',
                    roomNumber: '102',
                    month: currentMonth,
                    year: currentYear,
                    amount: 6000,
                    paymentMode: 'upi',
                    receivedFrom: 'Test Tenant',
                    forMonth: `${currentMonth} ${currentYear}`,
                    amountPaid: 6000,
                    totalAmount: 6000
                  };
                  await api.post('/receipts', testData);
                  toast.success('Test receipt created successfully!');
                  fetchDashboardData(true);
                } catch (error) {
                  toast.error('Failed to create test receipt');
                }
              },
            }
          ].map((action, index) => (
            action.link ? (
              <Link
                key={index}
                to={action.link}
                className={`bg-gradient-to-br ${action.color} text-white rounded-xl p-3 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center justify-center text-center`}
              >
                <div className="p-2 bg-white/20 rounded-lg mb-2">
                  <action.icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-sm md:text-base mb-0.5">{action.title}</h3>
                <p className="text-xs opacity-90">{action.description}</p>
              </Link>
            ) : (
              <button
                key={index}
                onClick={action.onClick}
                className={`bg-gradient-to-br ${action.color} text-white rounded-xl p-3 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center justify-center text-center`}
              >
                <div className="p-2 bg-white/20 rounded-lg mb-2">
                  <action.icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-sm md:text-base mb-0.5">{action.title}</h3>
                <p className="text-xs opacity-90">{action.description}</p>
              </button>
            )
          ))}
        </div>
      </div>

      {/* Stats Overview with Timeframe Selector */}
      <div className="mb-6 md:mb-8 lg:mb-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white flex items-center">
            <FaChartBar className="mr-2 text-blue-600 dark:text-blue-400" />
            Performance Overview
          </h2>
          
          <div className="flex items-center gap-2 mt-3 sm:mt-0 bg-white dark:bg-gray-800 rounded-xl p-1 border border-gray-200 dark:border-gray-700 shadow-sm">
            {['week', 'month', 'quarter', 'year'].map((timeframe) => (
              <button
                key={timeframe}
                onClick={() => setFilterPeriod(timeframe)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  filterPeriod === timeframe
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Cards - filtered data */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {[
            {
              title: 'Total Rooms',
              value: roomStats.totalRooms,
              icon: FaHome,
              iconBg: 'from-blue-500 to-indigo-500',
              cardBg: 'bg-gradient-to-br from-white to-blue-50 dark:from-gray-800 dark:to-blue-900/20',
              period: 'all rooms'
            },
            {
              title: 'Occupied Rooms',
              value: roomStats.occupiedRooms,
              icon: FaUsers,
              iconBg: 'from-emerald-500 to-green-500',
              cardBg: 'bg-gradient-to-br from-white to-emerald-50 dark:from-gray-800 dark:to-emerald-900/20',
              period: 'currently occupied'
            },
            {
              title: 'Vacant Rooms',
              value: roomStats.vacantRooms,
              icon: FaHome,
              iconBg: 'from-purple-500 to-violet-500',
              cardBg: 'bg-gradient-to-br from-white to-purple-50 dark:from-gray-800 dark:to-purple-900/20',
              period: 'no occupants'
            },
            {
              title: 'Empty Beds',
              value: roomStats.emptyBeds,
              icon: FaBed,
              iconBg: 'from-amber-500 to-orange-500',
              cardBg: 'bg-gradient-to-br from-white to-amber-50 dark:from-gray-800 dark:to-amber-900/20',
              period: 'available now'
            }
          ].map((card, index) => (
            <div key={index} className={`${card.cardBg} rounded-xl shadow-sm transition-all duration-300 p-3 md:p-4 border border-gray-100 dark:border-gray-700`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{card.title}</p>
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
                </div>
                <div className={`p-2 rounded-lg bg-gradient-to-br ${card.iconBg} shadow-sm`}>
                  <card.icon className="h-4 w-4 text-white" />
                </div>
              </div>
              <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  {card.change !== undefined ? (
                    <div className="flex items-center">
                      <div className={`p-1 rounded-md ${
                        card.change >= 0 
                          ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                      }`}>
                        <FaChartLine className="h-3 w-3" />
                      </div>
                      <span className={`text-sm font-semibold ml-2 ${
                        card.change >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {card.change >= 0 ? '+' : ''}{card.change}%
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <div className="p-1 rounded-md bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        <card.icon className="h-3 w-3" />
                      </div>
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300 ml-2">Occupancy</span>
                    </div>
                  )}
                  <span className="text-xs text-gray-500 dark:text-gray-400">{card.period}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 mb-6 md:mb-8 lg:mb-10">
        {/* Revenue Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-100 dark:border-gray-700">
          <div className="p-3 border-b border-gray-100 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center">
                  <FaChartLine className="mr-2 text-blue-600 dark:text-blue-400" />
                  Revenue Trend
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                  {filterPeriod === 'month' ? 'This month' : filterPeriod === 'quarter' ? 'Last 3 months' : filterPeriod === 'year' ? 'This year' : 'Selected period'}
                </p>
              </div>
            </div>
          </div>
          <div className="p-3">
            <div className="h-44 md:h-48">
              {filteredData.months.length > 0 ? (
                <Line 
                  data={monthlyData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        backgroundColor: theme === 'dark' ? 'rgba(31, 41, 55, 0.9)' : 'rgba(17, 24, 39, 0.9)',
                        titleColor: '#f3f4f6',
                        bodyColor: '#f3f4f6',
                        padding: 10,
                        cornerRadius: 6,
                        callbacks: {
                          label: (context) => `₹${context.parsed.y.toLocaleString('en-IN')}`
                        }
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        grid: { color: theme === 'dark' ? 'rgba(75, 85, 99, 0.3)' : 'rgba(229, 231, 235, 0.5)' },
                        ticks: {
                          callback: (value) => `₹${value.toLocaleString('en-IN')}`,
                          font: { size: 10 },
                          color: theme === 'dark' ? '#9ca3af' : '#374151'
                        }
                      },
                      x: {
                        grid: { color: theme === 'dark' ? 'rgba(75, 85, 99, 0.3)' : 'rgba(229, 231, 235, 0.3)' },
                        ticks: { font: { size: 10 }, color: theme === 'dark' ? '#9ca3af' : '#374151' }
                      }
                    }
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center text-gray-500 dark:text-gray-400">
                    <p>No data for this period</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Payment Mode Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-100 dark:border-gray-700">
          <div className="p-3 border-b border-gray-100 dark:border-gray-700">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center">
                  <FaQrcode className="mr-2 text-purple-600 dark:text-purple-400" />
                  Payment Methods
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Distribution across payment modes</p>
              </div>
              <span className="text-xs md:text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full">
                {stats?.paymentModeStats?.reduce((sum, p) => sum + p.count, 0) || 0} transactions
              </span>
            </div>
          </div>
          <div className="p-3">
            <div className="h-44 md:h-48">
              {stats?.paymentModeStats?.length > 0 ? (
                <Doughnut 
                  data={paymentModeData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'right',
                        labels: {
                          font: { size: 11, family: "'Inter', sans-serif" },
                          usePointStyle: true,
                          padding: 8,
                          color: theme === 'dark' ? '#f3f4f6' : '#374151',
                        }
                      },
                      tooltip: {
                        backgroundColor: theme === 'dark' ? 'rgba(31, 41, 55, 0.9)' : 'rgba(17, 24, 39, 0.9)',
                        titleColor: '#f3f4f6',
                        bodyColor: '#f3f4f6',
                        padding: 10,
                        cornerRadius: 6,
                        callbacks: {
                          label: (context) => `${context.label}: ${context.parsed} receipts`
                        }
                      }
                    },
                    cutout: '60%',
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center text-gray-500 dark:text-gray-400">
                    <FaQrcode className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>No payment data available</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Receipts */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700 mb-6 md:mb-8 lg:mb-10">
        <div className="p-5 md:p-6 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white flex items-center">
                <FaReceipt className="mr-2 text-green-600 dark:text-green-400" />
                Recent Receipts
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Latest receipts generated</p>
            </div>
            <Link
              to="/history"
              className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-4 py-2 rounded-lg transition-all"
            >
              View All
              <FaArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50">
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Receipt No</th>
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Tenant</th>
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Room</th>
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Amount</th>
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Date</th>
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Status</th>
                <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentReceipts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                        <FaReceipt className="h-8 w-8 text-gray-400 dark:text-gray-500" />
                      </div>
                      <h4 className="text-gray-700 dark:text-gray-300 font-medium mb-2">No receipts yet</h4>
                      <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">Create your first receipt to get started</p>
                      <Link
                        to="/rooms"
                        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all"
                      >
                        Manage Rooms & Record Payment
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                recentReceipts.map((receipt, index) => (
                  <tr 
                    key={receipt._id} 
                    className="border-b border-gray-100 dark:border-gray-700 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 transition-colors duration-150"
                  >
                    <td className="p-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/50 dark:to-blue-800/50 flex items-center justify-center mr-3">
                          <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">#{index + 1}</span>
                        </div>
                        <div>
                          <p className="font-bold text-blue-600 dark:text-blue-400 text-sm">{receipt.receiptNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{receipt.tenantName}</p>
                        <p className="text-gray-500 dark:text-gray-400 text-xs">{receipt.tenantPhone}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300">
                        Room {receipt.roomNumber}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-green-600 dark:text-green-400 text-sm">
                        ₹{receipt.amountPaid?.toLocaleString('en-IN') || '0'}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {new Date(receipt.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        receipt.sentViaEmail 
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                          : 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300'
                      }`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${
                          receipt.sentViaEmail ? 'bg-green-500' : 'bg-amber-500'
                        }`}></div>
                        {receipt.sentViaEmail ? 'Emailed' : 'Pending'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2 opacity-70 hover:opacity-100 transition-opacity duration-200">
                        <Link
                          to={`/receipts/${receipt._id}`}
                          className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all hover:scale-110"
                          title="View"
                        >
                          <FaEye className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={async () => {
                            try {
                              const response = await api.get(`/receipts/${receipt._id}/download`, {
                                responseType: 'blob',
                              });
                              const url = window.URL.createObjectURL(new Blob([response.data]));
                              const link = document.createElement('a');
                              link.href = url;
                              link.setAttribute('download', `receipt-${receipt.receiptNumber}.pdf`);
                              document.body.appendChild(link);
                              link.click();
                              link.remove();
                              toast.success('Receipt downloaded successfully');
                            } catch (error) {
                              toast.error('Failed to download receipt');
                            }
                          }}
                          className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 transition-all hover:scale-110"
                          title="Download"
                        >
                          <FaDownload className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-all hover:scale-110"
                          title="Print"
                        >
                          <FaPrint className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="text-center text-gray-500 dark:text-gray-400 text-sm">
          <p>Dashboard last updated • {new Date().toLocaleString('en-IN', {
            hour: '2-digit',
            minute: '2-digit'
          })}</p>
          <p className="mt-1">Need help? Visit our <a href="/help" className="text-blue-600 dark:text-blue-400 hover:underline">help center</a></p>
        </div>
      </div>
    </div>
  );
};

const SaasDashboard = () => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [roomRes, receiptRes, statsRes] = await Promise.all([
        api.get('/rooms'),
        api.get('/receipts?limit=6'),
        api.get('/dashboard/stats'),
      ]);
      setRooms(roomRes.data);
      setReceipts(receiptRes.data.receipts || []);
      setStats(statsRes.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const roomStats = rooms?.stats || {};
  const monthlyCollection = Number(stats?.monthlyRevenue || stats?.totalAmount || 0);
  const pending = receipts.reduce((total, receipt) => total + Math.max(Number(receipt.balance || 0), 0), 0);
  const kpis = [
    { title: 'Total rooms', value: roomStats.totalRooms || 0, icon: Building2, tone: '#673DE6' },
    { title: 'Total beds', value: roomStats.totalBeds || 0, icon: BedDouble, tone: '#00B090' },
    { title: 'Occupied beds', value: roomStats.occupiedBeds || 0, icon: Users, tone: '#3182CE' },
    { title: 'Available beds', value: roomStats.emptyBeds || 0, icon: DoorOpen, tone: '#FFB800' },
    { title: 'Monthly collection', value: `₹${monthlyCollection.toLocaleString('en-IN')}`, icon: IndianRupee, tone: '#673DE6' },
    { title: 'Pending rent', value: `₹${pending.toLocaleString('en-IN')}`, icon: CreditCard, tone: '#FC5185' },
  ];
  const occupancy = roomStats.totalBeds ? Math.round(((roomStats.occupiedBeds || 0) / roomStats.totalBeds) * 100) : 0;

  if (loading) return (
    <div className="kpi-grid">
      {[1,2,3,4].map((item) => <div key={item} className="kpi-card skeleton" style={{ height: 132 }} />)}
    </div>
  );

  return (
    <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: .08 } } }}>
      <motion.section className="welcome-hero" variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: .4, ease: [0.16, 1, 0.3, 1] } } }}>
        <div>
          <div style={{ color: '#CFC4FF', fontSize: 13, fontWeight: 700, marginBottom: 8 }}>PROPERTY OVERVIEW</div>
          <h1 style={{ margin: 0, fontSize: 'clamp(26px, 4vw, 38px)' }}>Welcome back, {user?.name || 'Owner'}</h1>
          <p style={{ margin: '8px 0 0', color: '#DAD5E8' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/rooms" className="icon-button" style={{ width: 'auto', gap: 8, padding: '0 14px', background: '#fff', color: '#1F1346', textDecoration: 'none' }}><Plus size={18} /> Record payment</Link>
          <Link to="/history" className="icon-button" style={{ width: 'auto', gap: 8, padding: '0 14px', background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'rgba(255,255,255,.18)', textDecoration: 'none' }}>View reports <ArrowUpRight size={18} /></Link>
        </div>
      </motion.section>

      <motion.div className="kpi-grid" style={{ marginTop: 16 }}>
        {kpis.map(({ title, value, icon: Icon, tone }, index) => (
          <motion.article key={title} className="kpi-card" variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: .4, ease: [0.16, 1, 0.3, 1] } } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>{title}</p><strong style={{ display: 'block', marginTop: 12, fontSize: 24 }}>{value}</strong></div>
              <div className="kpi-icon" style={{ background: `${tone}16`, color: tone }}><Icon size={21} strokeWidth={1.75} /></div>
            </div>
            {index === 1 && <div style={{ marginTop: 18, height: 5, borderRadius: 999, background: 'var(--border-color)', overflow: 'hidden' }}><div style={{ width: `${occupancy}%`, height: '100%', background: tone }} /></div>}
          </motion.article>
        ))}
      </motion.div>

      <div className="dashboard-grid" style={{ marginTop: 16 }}>
        <motion.section className="kpi-card" variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}><div><h2 style={{ margin: 0, fontSize: 18 }}>Recent payments</h2><p style={{ margin: '5px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>Latest recorded receipts</p></div><Link to="/history" style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>View all</Link></div>
          {receipts.length === 0 ? <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>No receipts yet</div> : <div>
            {receipts.slice(0, 5).map((receipt) => (
              <div key={receipt._id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', alignItems: 'center', gap: 12, minHeight: 58, borderTop: '1px solid var(--border-color)' }}>
                <div style={{ minWidth: 0 }}><strong style={{ fontSize: 14 }}>{receipt.tenantName}</strong><div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Room {receipt.roomNumber} • {receipt.receiptNumber}</div></div>
                <strong style={{ color: 'var(--success)', fontSize: 14 }}>₹{Number(receipt.amountPaid || 0).toLocaleString('en-IN')}</strong>
                <Link to={`/receipts/${receipt._id}`} className="icon-button" style={{ width: 36, height: 36 }} aria-label="View receipt"><Eye size={16} /></Link>
              </div>
            ))}
          </div>}
        </motion.section>

        <motion.section className="kpi-card" variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>Occupancy overview</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', fontSize: 13 }}>Bed utilization</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{ width: 112, height: 112, borderRadius: '50%', display: 'grid', placeItems: 'center', background: `conic-gradient(var(--accent) ${occupancy * 3.6}deg, var(--border-color) 0deg)` }}><div style={{ width: 82, height: 82, borderRadius: '50%', background: 'var(--surface)', display: 'grid', placeItems: 'center', fontSize: 22, fontWeight: 800 }}>{occupancy}%</div></div>
            <div><div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Occupied <strong style={{ float: 'right', color: 'var(--text-primary)', marginLeft: 16 }}>{roomStats.occupiedBeds || 0}</strong></div><div style={{ marginTop: 12, fontSize: 13, color: 'var(--text-secondary)' }}>Available <strong style={{ float: 'right', color: 'var(--text-primary)', marginLeft: 16 }}>{roomStats.emptyBeds || 0}</strong></div></div>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
};

export default SaasDashboard;