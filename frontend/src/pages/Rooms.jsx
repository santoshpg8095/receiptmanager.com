import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FaArrowLeft, FaBed, FaCalendarAlt, FaDownload, FaEdit, FaEnvelope, FaHistory, FaHome, FaPlus, FaSearch,
  FaTrash, FaUser, FaUsers
} from 'react-icons/fa';
import toast from 'react-hot-toast';
import api from '../api/api';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const localDateValue = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const currency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const displayDate = (date) => date ? new Date(date).toLocaleDateString('en-IN') : 'Not available';

const statusClass = (status) => {
  if (status === 'Paid' || status === 'Occupied') {
    return 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300';
  }
  if (status === 'Fully occupied') {
    return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';
  }
  if (status === 'Partially occupied') {
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
  }
  if (status === 'Overdue') {
    return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';
  }
  if (status === 'Vacant' || status === 'Completely vacant') {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
  }
  return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
};

const StatusBadge = ({ status }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}>
    {status}
  </span>
);

const SummaryCard = ({ title, value, icon, color, onClick, expanded }) => (
  <div
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    onClick={onClick}
    onKeyDown={onClick ? (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onClick();
      }
    } : undefined}
    className={`flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800 ${
      onClick ? `cursor-pointer transition hover:border-amber-300 ${expanded ? 'ring-2 ring-amber-200 dark:ring-amber-900' : ''}` : ''
    }`}
  >
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
    <div className={`rounded-lg p-3 ${color}`}>{icon}</div>
  </div>
);

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="presentation">
    <section
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-gray-700 dark:bg-gray-800 sm:p-5"
    >
      <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800 sm:-mx-5 sm:-mt-5 sm:px-5">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
        <button type="button" onClick={onClose} className="text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white">
          Close
        </button>
      </div>
      {children}
    </section>
  </div>
);

const Field = ({ label, ...props }) => (
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
    {label}
    <input
      {...props}
      onWheel={props.type === 'number' ? (event) => event.currentTarget.blur() : props.onWheel}
      className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:ring-blue-900"
    />
  </label>
);

const Rooms = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [availableBeds, setAvailableBeds] = useState([]);
  const [emptyBedsOpen, setEmptyBedsOpen] = useState(false);
  const [stats, setStats] = useState({
    totalRooms: 0, occupiedRooms: 0, vacantRooms: 0, totalBeds: 0, occupiedBeds: 0, emptyBeds: 0
  });
  const [loading, setLoading] = useState(true);
  const [roomsError, setRoomsError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [transactions, setTransactions] = useState([]);
  const [transactionsError, setTransactionsError] = useState('');
  const [transactionSummary, setTransactionSummary] = useState({ totalPaid: 0, outstandingBalance: 0 });
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [roomTab, setRoomTab] = useState('current');
  const [roomHistory, setRoomHistory] = useState([]);
  const [roomHistoryError, setRoomHistoryError] = useState('');
  const [loadingRoomHistory, setLoadingRoomHistory] = useState(false);
  const [tenantDetails, setTenantDetails] = useState(null);
  const [identityDocumentView, setIdentityDocumentView] = useState(null);
  const [identityDocument, setIdentityDocument] = useState(null);
  const [identityPreview, setIdentityPreview] = useState('');
  const [bedAssignment, setBedAssignment] = useState({ tenantId: '', bedNumber: '' });
  const [vacatingDate, setVacatingDate] = useState(localDateValue());
  const [historyRecordToDelete, setHistoryRecordToDelete] = useState(null);
  const [modal, setModal] = useState('');
  const [saving, setSaving] = useState(false);
  const [roomForm, setRoomForm] = useState({ roomNumber: '', capacity: '1', monthlyRent: '' });
  const [tenantForm, setTenantForm] = useState({
    name: '', phone: '', email: '', joiningDate: localDateValue(), monthlyRent: '', securityDeposit: '', dueDay: '1', bedNumber: ''
  });
  const [paymentForm, setPaymentForm] = useState({
    amountPaid: '', month: months[new Date().getMonth()], year: String(new Date().getFullYear()),
    amount: '', securityDeposit: '', electricityCharges: '', waterCharges: '', otherCharges: '',
    previousBalance: '', monthlyPaymentDate: localDateValue(), paidDate: localDateValue(),
    paymentMode: 'cash', transactionId: '', notes: '', paymentType: 'monthly'
  });

  const loadRooms = useCallback(async () => {
    try {
      const response = await api.get('/rooms');
      setRooms(response.data.rooms || []);
      setAvailableBeds(response.data.availableBeds || []);
      setStats(response.data.stats || {
        totalRooms: 0, occupiedRooms: 0, vacantRooms: 0, totalBeds: 0, occupiedBeds: 0, emptyBeds: 0
      });
      setRoomsError('');
    } catch (error) {
      setRoomsError(error.response?.data?.message || 'Failed to load rooms');
      toast.error(error.response?.data?.message || 'Failed to load rooms');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const selectedRoom = rooms.find((room) => room.roomNumber === searchParams.get('room'));
  const selectedTenant = selectedRoom?.tenants.find((tenant) => tenant._id === searchParams.get('tenant'));
  const latestTenantOccupancy = tenantDetails?.occupancyHistory?.[tenantDetails.occupancyHistory.length - 1];
  const paymentTotal = ['amount', 'securityDeposit', 'electricityCharges', 'waterCharges', 'otherCharges']
    .reduce((total, field) => total + Number(paymentForm[field] || 0), 0);
  const paymentBalance = paymentTotal + Number(paymentForm.previousBalance || 0) - Number(paymentForm.amountPaid || 0);

  useEffect(() => {
    if (!identityDocument) {
      setIdentityPreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(identityDocument);
    setIdentityPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [identityDocument]);

  useEffect(() => () => {
    if (identityDocumentView?.url) URL.revokeObjectURL(identityDocumentView.url);
  }, [identityDocumentView]);

  const setRoomSelection = (roomNumber, tenantId) => {
    const next = new URLSearchParams();
    if (roomNumber) next.set('room', roomNumber);
    if (tenantId) next.set('tenant', tenantId);
    setSearchParams(next);
  };

  const loadTransactions = useCallback(async (tenant, room, month = selectedMonth, year = selectedYear) => {
    if (!tenant || !room) return;
    setLoadingTransactions(true);
    setTransactionsError('');
    try {
      const params = new URLSearchParams({
        roomNumber: room.roomNumber,
        tenantName: tenant.name,
        tenantPhone: tenant.phone
      });
      if (!tenant.legacy) params.set('tenantId', tenant._id);
      if (month) params.set('month', month);
      if (year) params.set('year', year);
      const response = await api.get(`/rooms/tenant-transactions?${params.toString()}`);
      setTransactions(response.data.receipts || []);
      setTransactionSummary({
        totalPaid: response.data.totalPaid || 0,
        outstandingBalance: response.data.outstandingBalance || 0
      });
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to load tenant transactions';
      setTransactionsError(message);
      toast.error(message);
      setTransactions([]);
    } finally {
      setLoadingTransactions(false);
    }
  }, [selectedMonth, selectedYear]);

  const loadRoomHistory = useCallback(async (room) => {
    if (!room?._id) return;
    setLoadingRoomHistory(true);
    setRoomHistoryError('');
    try {
      const response = await api.get(`/rooms/${room._id}/history`);
      setRoomHistory(response.data.history || []);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to load room history';
      setRoomHistoryError(message);
      toast.error(message);
    } finally {
      setLoadingRoomHistory(false);
    }
  }, []);

  useEffect(() => {
    if (selectedRoom && roomTab === 'history') loadRoomHistory(selectedRoom);
  }, [selectedRoom, roomTab, loadRoomHistory]);

  useEffect(() => {
    if (selectedTenant && selectedRoom) {
      loadTransactions(selectedTenant, selectedRoom);
    } else {
      setTransactions([]);
      setTransactionsError('');
      setTransactionSummary({ totalPaid: 0, outstandingBalance: 0 });
    }
  }, [selectedTenant, selectedRoom, selectedMonth, selectedYear, loadTransactions]);

  const visibleRooms = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchesStatus = filter === 'All' || room.status === filter;
      const matchesSearch = !term || room.roomNumber.toLowerCase().includes(term) ||
        room.tenants.some((tenant) => tenant.name.toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [rooms, search, filter]);

  const refreshSelectedTransactions = async () => {
    await loadRooms();
    if (selectedTenant && selectedRoom) {
      await loadTransactions(selectedTenant, selectedRoom);
    }
  };

  const handleCreateRoom = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/rooms', {
        ...roomForm,
        capacity: Number(roomForm.capacity),
        monthlyRent: Number(roomForm.monthlyRent || 0)
      });
      toast.success('Room added');
      const roomNumber = roomForm.roomNumber.trim();
      setModal('');
      setRoomForm({ roomNumber: '', capacity: '1', monthlyRent: '' });
      await loadRooms();
      setRoomSelection(roomNumber);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add room');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRoomSetup = async (event) => {
    event.preventDefault();
    if (!selectedRoom) return;
    setSaving(true);
    try {
      await api.post('/rooms', {
        ...roomForm,
        roomNumber: selectedRoom.roomNumber,
        capacity: Number(roomForm.capacity),
        monthlyRent: Number(roomForm.monthlyRent || 0)
      });
      toast.success('Room details saved');
      setModal('');
      await loadRooms();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save room details');
    } finally {
      setSaving(false);
    }
  };

  const startEditRoom = (room) => {
    setRoomForm({
      roomNumber: room.roomNumber,
      capacity: String(room.capacity ?? 1),
      monthlyRent: String(room.monthlyRent ?? '')
    });
    setModal('edit-room');
  };

  const handleEditRoom = async (event) => {
    event.preventDefault();
    if (!selectedRoom?._id) return;
    setSaving(true);
    try {
      await api.put(`/rooms/${selectedRoom._id}`, {
        roomNumber: roomForm.roomNumber.trim(),
        capacity: Number(roomForm.capacity),
        monthlyRent: Number(roomForm.monthlyRent || 0)
      });
      toast.success('Room updated');
      setModal('');
      await loadRooms();
      setRoomSelection(roomForm.roomNumber.trim());
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update room');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTenant = async (event) => {
    event.preventDefault();
    if (!selectedRoom?._id) return;
    setSaving(true);
    try {
      const tenantData = new FormData();
      Object.entries({
        ...tenantForm,
        monthlyRent: Number(tenantForm.monthlyRent || selectedRoom.monthlyRent || 0),
        securityDeposit: Number(tenantForm.securityDeposit || 0),
        dueDay: Number(tenantForm.dueDay || 1)
      }).forEach(([key, value]) => tenantData.append(key, value));
      if (identityDocument) tenantData.append('identityDocument', identityDocument);

      const response = await api.post(`/rooms/${selectedRoom._id}/tenants`, tenantData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Tenant added to room');
      setModal('');
      setTenantForm({
        name: '', phone: '', email: '', joiningDate: localDateValue(), monthlyRent: '',
        securityDeposit: '', dueDay: '1', bedNumber: ''
      });
      setIdentityDocument(null);
      await loadRooms();
      setRoomSelection(selectedRoom.roomNumber, response.data._id);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add tenant');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignBed = async (event) => {
    event.preventDefault();
    if (!bedAssignment.tenantId || !bedAssignment.bedNumber) return;
    setSaving(true);
    try {
      await api.post(`/rooms/tenants/${bedAssignment.tenantId}/bed`, {
        bedNumber: bedAssignment.bedNumber
      });
      toast.success('Bed assignment saved');
      setModal('');
      setBedAssignment({ tenantId: '', bedNumber: '' });
      await loadRooms();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not assign bed');
    } finally {
      setSaving(false);
    }
  };

  const handleVacateTenant = async (event) => {
    event.preventDefault();
    if (!selectedTenant?._id || selectedTenant.legacy) return;
    setSaving(true);
    try {
      await api.post(`/rooms/tenants/${selectedTenant._id}/vacate`, { vacatingDate });
      toast.success('Tenant vacated; their payment history was preserved');
      setModal('');
      await loadRooms();
      if (selectedRoom?._id) await loadRoomHistory(selectedRoom);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not vacate tenant');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistoryRecord = async () => {
    if (!historyRecordToDelete) return;
    setSaving(true);
    try {
      await api.delete(`/rooms/tenants/${historyRecordToDelete.tenantId}/history/${historyRecordToDelete._id}`);
      toast.success('Room history record deleted; tenant and payment records were preserved');
      setModal('');
      setHistoryRecordToDelete(null);
      if (selectedRoom) await loadRoomHistory(selectedRoom);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete history record');
    } finally {
      setSaving(false);
    }
  };

  const handleViewTenantDetails = async (tenantId) => {
    try {
      const response = await api.get(`/rooms/tenants/${tenantId}`);
      setTenantDetails(response.data.tenant);
      setModal('tenant-details');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not load tenant details');
    }
  };

  const openIdentityDocument = async (tenantId) => {
    try {
      const response = await api.get(`/rooms/tenants/${tenantId}/identity-document`, {
        responseType: 'blob'
      });
      setIdentityDocumentView({
        url: URL.createObjectURL(response.data),
        type: response.data.type
      });
      setModal('identity-document');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not open identity document');
    }
  };

  const handleRecordPayment = async (event) => {
    event.preventDefault();
    if (!selectedTenant || !selectedRoom) return;
    const amountPaid = Number(paymentForm.amountPaid);
    if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
      toast.error('Enter a payment amount greater than zero');
      return;
    }

    setSaving(true);
    if (paymentForm.paymentType === 'initial' && selectedTenant.legacy) {
      toast.error('Initial payments require a linked tenant profile');
      return;
    }

    const numericFields = ['amount', 'securityDeposit', 'electricityCharges', 'waterCharges', 'otherCharges', 'previousBalance'];
    if (numericFields.some((field) => !Number.isFinite(Number(paymentForm[field])) || Number(paymentForm[field]) < 0)) {
      toast.error('Enter valid non-negative amounts for all charges');
      return;
    }

    try {
      await api.post('/receipts', {
        tenantId: selectedTenant.legacy ? undefined : selectedTenant._id,
        tenantName: selectedTenant.name,
        tenantEmail: selectedTenant.email,
        tenantPhone: selectedTenant.phone,
        roomNumber: selectedRoom.roomNumber,
        month: paymentForm.month,
        year: Number(paymentForm.year),
        paymentType: paymentForm.paymentType,
        amount: Number(paymentForm.amount),
        amountPaid,
        previousBalance: Number(paymentForm.previousBalance),
        securityDeposit: Number(paymentForm.securityDeposit),
        electricityCharges: Number(paymentForm.electricityCharges),
        waterCharges: Number(paymentForm.waterCharges),
        otherCharges: Number(paymentForm.otherCharges),
        paymentMode: paymentForm.paymentMode,
        transactionId: paymentForm.transactionId,
        receivedFrom: selectedTenant.name,
        forMonth: `${paymentForm.month} ${paymentForm.year}`,
        monthlyPaymentDate: paymentForm.monthlyPaymentDate,
        paidDate: paymentForm.paidDate,
        notes: paymentForm.notes
      });
      toast.success('Payment recorded');
      setModal('');
      setPaymentForm({
        amountPaid: '', month: months[new Date().getMonth()], year: String(new Date().getFullYear()),
        amount: '', securityDeposit: '', electricityCharges: '', waterCharges: '', otherCharges: '',
        previousBalance: '', monthlyPaymentDate: localDateValue(), paidDate: localDateValue(),
        paymentMode: 'cash', transactionId: '', notes: '', paymentType: 'monthly'
      });
      await refreshSelectedTransactions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not record payment');
    } finally {
      setSaving(false);
    }
  };

  const exportStatement = () => {
    if (!transactions.length) {
      toast.error('There are no transactions to export');
      return;
    }
    const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Payment date', 'Billing period', 'Payment type', 'Tenant joining date', 'Amount paid', 'Payment method', 'Reference', 'Status', 'Notes'],
      ...transactions.map((receipt) => [
        displayDate(receipt.paidDate),
        receipt.forMonth,
        receipt.paymentType === 'initial' ? 'Initial payment' : receipt.paymentType === 'monthly' ? 'Monthly payment' : 'Unclassified legacy record',
        receipt.tenantJoiningDate ? displayDate(receipt.tenantJoiningDate) : '',
        receipt.amountPaid,
        receipt.paymentMode,
        receipt.transactionId,
        receipt.paymentStatus,
        receipt.notes
      ])
    ];
    const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `tenant-statement-${selectedTenant.name.replace(/[^a-z0-9-]/gi, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const startRoomSetup = () => {
    setRoomForm({
      roomNumber: selectedRoom.roomNumber,
      capacity: '1',
      monthlyRent: ''
    });
    setModal('setup-room');
  };

  const startPayment = () => {
    const now = new Date();
    const dueDay = selectedTenant.dueDay || 1;
    const dueDate = localDateValue(new Date(
      now.getFullYear(),
      now.getMonth(),
      Math.min(dueDay, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())
    ));
    setPaymentForm((previous) => ({
      ...previous,
      amount: String(selectedTenant.monthlyRent || ''),
      securityDeposit: '0',
      electricityCharges: '0',
      waterCharges: '0',
      otherCharges: '0',
      previousBalance: String(selectedTenant.outstandingBalance || 0),
      amountPaid: String(selectedTenant.monthlyRent || ''),
      monthlyPaymentDate: dueDate,
      month: months[new Date().getMonth()],
      year: String(new Date().getFullYear()),
      paidDate: localDateValue(),
      paymentType: 'monthly'
    }));
    setModal('payment');
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 dark:border-gray-700" />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50 p-3 transition-colors dark:bg-gray-900 sm:p-5 lg:p-6">
      {!selectedRoom && (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">Rooms</h1>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Manage room occupancy and tenant payments.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRoomForm({ roomNumber: '', capacity: '1', monthlyRent: '' });
                setModal('room');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <FaPlus /> Add room
            </button>
          </div>

          {roomsError && (
            <div role="alert" className="mb-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
              <span>{roomsError}</span>
              <button type="button" onClick={() => loadRooms()} className="font-semibold underline">Retry</button>
            </div>
          )}

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <SummaryCard title="Total rooms" value={stats.totalRooms} icon={<FaHome className="text-xl text-blue-600" />} color="bg-blue-50 dark:bg-blue-900/30" />
            <SummaryCard title="Occupied rooms" value={stats.occupiedRooms} icon={<FaUsers className="text-xl text-green-600" />} color="bg-green-50 dark:bg-green-900/30" />
            <SummaryCard title="Vacant rooms" value={stats.vacantRooms} icon={<FaBed className="text-xl text-purple-600" />} color="bg-purple-50 dark:bg-purple-900/30" />
            <SummaryCard title="Total beds" value={stats.totalBeds} icon={<FaBed className="text-xl text-blue-600" />} color="bg-blue-50 dark:bg-blue-900/30" />
            <SummaryCard title="Occupied beds" value={stats.occupiedBeds} icon={<FaUsers className="text-xl text-green-600" />} color="bg-green-50 dark:bg-green-900/30" />
            <SummaryCard
              title="Empty beds"
              value={stats.emptyBeds}
              icon={<FaBed className="text-xl text-amber-600" />}
              color="bg-amber-50 dark:bg-amber-900/30"
              onClick={() => setEmptyBedsOpen((open) => !open)}
              expanded={emptyBedsOpen}
            />
          </div>

          {emptyBedsOpen && (
            <section className="mb-5 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
              <div className="mb-2 flex items-center gap-2">
                <FaBed className="text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Available beds</h2>
              </div>
              {availableBeds.length ? (
                <ul className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                  {availableBeds.map((bed) => (
                    <li key={`${bed.roomId}-${bed.bedNumber}`} className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-900/30 dark:text-green-200">
                      Room {bed.roomNumber} · Bed {bed.bedNumber}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {rooms.some((room) => room.unassignedOccupants > 0)
                    ? 'Some active tenants have no recorded bed assignment. Map those beds before treating unassigned beds as available.'
                    : 'No beds are currently available.'}
                </p>
              )}
            </section>
          )}

          <div className="mb-5 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800 sm:flex-row">
            <label className="relative flex-1">
              <FaSearch className="absolute left-3 top-3.5 text-gray-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search room number or tenant"
                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </label>
            <div className="flex flex-wrap gap-2" aria-label="Filter rooms">
              {['All', 'Fully occupied', 'Partially occupied', 'Completely vacant'].map((option) => (
                <button
                  type="button"
                  key={option}
                  onClick={() => setFilter(option)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium sm:flex-none ${
                    filter === option
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {visibleRooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white px-5 py-14 text-center dark:border-gray-700 dark:bg-gray-800">
              <FaHome className="mx-auto text-3xl text-gray-400" />
              <h2 className="mt-3 font-semibold text-gray-900 dark:text-white">
                {rooms.length ? 'No rooms match your filters' : 'No rooms yet'}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {rooms.length ? 'Try another room number or filter.' : 'Add a room to start managing occupancy.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleRooms.map((room) => (
                <div
                  key={room.roomNumber}
                  className="rounded-xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:border-blue-700"
                >
                  <button type="button" onClick={() => setRoomSelection(room.roomNumber)} className="w-full text-left">
                    <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300"><FaHome /></div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Room</p>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{room.roomNumber}</h2>
                      </div>
                    </div>
                    <StatusBadge status={room.status} />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 dark:border-gray-700">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Beds occupied</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                        {room.capacity === null ? 'Not configured' : `${room.occupiedBeds} / ${room.capacity}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Empty beds</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                        {room.capacity === null ? 'Not configured' : room.emptyBeds}
                      </p>
                    </div>
                  </div>
                  {room.tenants.some((tenant) => tenant.isActive && !tenant.legacy) && (
                    <p className="mt-3 truncate text-sm text-gray-500 dark:text-gray-400">
                      {room.tenants.filter((tenant) => tenant.isActive && !tenant.legacy).map((tenant) => tenant.name).join(', ')}
                    </p>
                  )}
                  </button>
                  {room._id && (
                    <button
                      type="button"
                      onClick={() => startEditRoom(room)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      <FaEdit /> Edit room
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {selectedRoom && !selectedTenant && (
        <section>
          <button type="button" onClick={() => setRoomSelection()} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
            <FaArrowLeft /> Back to rooms
          </button>
          <div className="mb-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Room {selectedRoom.roomNumber}</h1>
                  <StatusBadge status={selectedRoom.status} />
                </div>
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  {selectedRoom.occupantCount} current occupant{selectedRoom.occupantCount === 1 ? '' : 's'}
                  {selectedRoom.capacity !== null ? ` · ${selectedRoom.occupiedBeds} of ${selectedRoom.capacity} beds occupied` : ' · Capacity not set'}
                </p>
              </div>
              {selectedRoom._id ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEditRoom(selectedRoom)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  >
                    <FaEdit /> Edit room
                  </button>
                  <button
                    type="button"
                    disabled={selectedRoom.capacity === null || selectedRoom.occupantCount >= selectedRoom.capacity || !selectedRoom.availableBedNumbers?.length}
                    onClick={() => {
                      setTenantForm({
                        name: '', phone: '', email: '', joiningDate: localDateValue(),
                        monthlyRent: String(selectedRoom.monthlyRent || ''), securityDeposit: '', dueDay: '1',
                        bedNumber: selectedRoom.availableBedNumbers?.[0] || ''
                      });
                      setIdentityDocument(null);
                      setModal('tenant');
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    title={selectedRoom.unassignedOccupants ? 'Assign existing active tenants to beds first' : ''}
                  >
                    <FaPlus /> Add tenant
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startRoomSetup}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <FaPlus /> Set up room
                </button>
              )}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-gray-100 pt-4 dark:border-gray-700 sm:grid-cols-3">
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Total beds</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{selectedRoom.capacity ?? 'Not set'}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Empty beds</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{selectedRoom.capacity === null ? 'Not set' : selectedRoom.emptyBeds}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Room rent</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{selectedRoom.monthlyRent === null ? 'Not set' : currency(selectedRoom.monthlyRent)}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Outstanding</p><p className="mt-1 font-semibold text-red-600 dark:text-red-400">{currency(selectedRoom.outstandingBalance)}</p></div>
            </div>
            {selectedRoom.beds?.length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
                <h2 className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Bed availability</h2>
                <ul className="flex flex-wrap gap-2">
                  {selectedRoom.beds.map((bed) => (
                    <li key={bed.bedNumber} className={`rounded-lg px-3 py-2 text-sm ${
                      bed.status === 'Occupied'
                        ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200'
                        : bed.status === 'Available'
                          ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-200'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200'
                    }`}>
                      Bed {bed.bedNumber} · {bed.status}{bed.tenantName ? ` · ${bed.tenantName}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mb-4 flex gap-2 border-b border-gray-200 dark:border-gray-700">
            {[
              { id: 'current', label: `Current occupants (${selectedRoom.occupantCount})` },
              { id: 'history', label: 'Room history' }
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setRoomTab(tab.id)}
                className={`border-b-2 px-3 py-2 text-sm font-semibold ${
                  roomTab === tab.id
                    ? 'border-blue-600 text-blue-700 dark:text-blue-300'
                    : 'border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {roomTab === 'current' ? (
            <div className="space-y-3">
              {selectedRoom.tenants.filter((tenant) => tenant.isActive && !tenant.legacy).map((tenant) => (
                <div key={tenant._id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-5">
                  {tenant.profilePhoto
                    ? <img src={tenant.profilePhoto} alt="" className="h-11 w-11 rounded-full object-cover" />
                    : <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"><FaUser /></div>}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900 dark:text-white">{tenant.name}</p>
                    <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                      Bed {tenant.bedNumber || 'Unassigned'} · Joined {displayDate(tenant.joiningDate)}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{tenant.phone || 'Phone not available'} · {currency(tenant.monthlyRent)}/month</p>
                  </div>
                  <StatusBadge status={tenant.paymentStatus} />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setRoomSelection(selectedRoom.roomNumber, tenant._id)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium dark:border-gray-600">View tenant</button>
                    {!tenant.bedNumber && selectedRoom.capacity && (
                      <button
                        type="button"
                        onClick={() => {
                          setBedAssignment({ tenantId: tenant._id, bedNumber: '' });
                          setModal('assign-bed');
                        }}
                        className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-700 dark:border-amber-700 dark:text-amber-300"
                      >
                        Assign bed
                      </button>
                    )}
                    <button type="button" onClick={() => {
                      setVacatingDate(localDateValue());
                      setModal('vacate');
                      setRoomSelection(selectedRoom.roomNumber, tenant._id);
                    }} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-800 dark:text-red-300">
                      Vacate
                    </button>
                  </div>
                </div>
              ))}
              {selectedRoom.occupantCount === 0 && (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
                  <FaUsers className="mx-auto text-2xl text-gray-400" />
                  <p className="mt-2 font-medium text-gray-800 dark:text-gray-200">No active tenants assigned to this room</p>
                </div>
              )}
              {selectedRoom.tenants.some((tenant) => tenant.legacy) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-900/20 dark:text-amber-200">
                  <p className="font-semibold">Unverified legacy receipt contacts</p>
                  <p className="mt-1">These contacts come from older receipts and are not counted as current occupants.</p>
                  {selectedRoom.tenants.filter((tenant) => tenant.legacy).map((tenant) => (
                    <button key={tenant._id} type="button" onClick={() => setRoomSelection(selectedRoom.roomNumber, tenant._id)} className="mt-2 mr-3 underline">
                      {tenant.name} · payment records
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {loadingRoomHistory ? (
                <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500 dark:bg-gray-800">Loading room history…</div>
              ) : roomHistoryError ? (
                <div role="alert" className="rounded-xl bg-white p-8 text-center text-sm text-red-600 dark:bg-gray-800 dark:text-red-400">
                  {roomHistoryError}
                  <button type="button" onClick={() => loadRoomHistory(selectedRoom)} className="ml-2 underline">Retry</button>
                </div>
              ) : roomHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
                  <FaHistory className="mx-auto text-2xl text-gray-400" />
                  <p className="mt-2 font-medium text-gray-800 dark:text-gray-200">No recorded previous occupants</p>
                </div>
              ) : roomHistory.map((record) => (
                <article key={record._id} className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
                  <div className="min-w-0 break-words">
                    <p className="font-semibold text-gray-900 dark:text-white">{record.tenantName}</p>
                    <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400 sm:flex sm:flex-wrap sm:gap-x-4">
                      <div><dt className="inline font-medium">Bed: </dt><dd className="inline">{record.bedNumber || 'Unassigned'}</dd></div>
                      <div><dt className="inline font-medium">Joined: </dt><dd className="inline">{displayDate(record.joiningDate)}</dd></div>
                      <div><dt className="inline font-medium">Vacated: </dt><dd className="inline">{displayDate(record.vacatingDate)}</dd></div>
                    </dl>
                    <p className="mt-1 break-words text-xs text-gray-500 dark:text-gray-400">
                      {record.occupancyDurationDays === null ? 'Duration unavailable' : `${record.occupancyDurationDays} days`} · Payment and identity records retained
                    </p>
                  </div>
                  <div className="flex gap-2 sm:justify-end">
                    <button type="button" onClick={() => setRoomSelection(selectedRoom.roomNumber, record.tenantId)} className="min-h-10 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 sm:flex-none">
                      View tenant details
                    </button>
                    {record._id && !String(record._id).startsWith('legacy:') && (
                      <button type="button" onClick={() => {
                        setHistoryRecordToDelete(record);
                        setModal('delete-history');
                      }} aria-label={`Delete ${record.tenantName} room history`} className="min-h-10 rounded-lg border border-red-300 px-3 py-2 text-red-700 dark:border-red-800 dark:text-red-300">
                        <FaTrash />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedTenant && selectedRoom && (
        <section>
          <button type="button" onClick={() => setRoomSelection(selectedRoom.roomNumber)} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
            <FaArrowLeft /> Back to room {selectedRoom.roomNumber}
          </button>
          <div className="mb-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {selectedTenant.profilePhoto ? (
                <img src={selectedTenant.profilePhoto} alt="" className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-2xl text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"><FaUser /></div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedTenant.name}</h1>
                  <StatusBadge status={selectedTenant.legacy ? 'Legacy receipt contact' : selectedTenant.isActive ? 'Current tenant' : 'Former tenant'} />
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Room {selectedRoom.roomNumber} · Bed {selectedTenant.bedNumber || 'Unassigned'} · Joined {displayDate(selectedTenant.joiningDate)}
                  {!selectedTenant.isActive && selectedTenant.vacatedAt ? ` · Vacated ${displayDate(selectedTenant.vacatedAt)}` : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
                  {selectedTenant.phone && <span className="inline-flex items-center gap-2"><FaUser className="text-gray-400" />{selectedTenant.phone}</span>}
                  {selectedTenant.email && <span className="inline-flex items-center gap-2"><FaEnvelope className="text-gray-400" />{selectedTenant.email}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {!selectedTenant.legacy && (
                  <button type="button" onClick={() => handleViewTenantDetails(selectedTenant._id)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium dark:border-gray-600">
                    View details
                  </button>
                )}
                {selectedTenant.identityDocument && (
                  <button type="button" onClick={() => openIdentityDocument(selectedTenant._id)} className="rounded-lg border border-blue-300 px-3 py-2 text-sm font-medium text-blue-700 dark:border-blue-800 dark:text-blue-300">
                    View identity document
                  </button>
                )}
                {selectedTenant.isActive && !selectedTenant.legacy && (
                  <>
                    <button type="button" onClick={startPayment} className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700">
                      <FaPlus /> Record payment
                    </button>
                    <button type="button" onClick={() => {
                      setVacatingDate(localDateValue());
                      setModal('vacate');
                    }} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-800 dark:text-red-300">
                      Vacate tenant
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5 dark:border-gray-700 lg:grid-cols-4">
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Monthly rent</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{currency(selectedTenant.monthlyRent)}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Security deposit</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{currency(selectedTenant.securityDeposit)}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Total paid</p><p className="mt-1 font-semibold text-green-600 dark:text-green-400">{currency(transactionSummary.totalPaid)}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Outstanding balance</p><p className="mt-1 font-semibold text-red-600 dark:text-red-400">{currency(transactionSummary.outstandingBalance)}</p></div>
            </div>
          </div>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Transaction history</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Only payments for {selectedTenant.name} in room {selectedRoom.roomNumber}.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Filter by month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-white">
                <option value="">All months</option>
                {months.map((month) => <option key={month} value={month}>{month}</option>)}
              </select>
              <select aria-label="Filter by year" value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-white">
                <option value="">All years</option>
                {Array.from({ length: 7 }, (_, index) => new Date().getFullYear() - index).map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
              <button type="button" onClick={exportStatement} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700">
                <FaDownload /> Export
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            {loadingTransactions ? (
              <div className="flex items-center justify-center gap-3 p-10 text-sm text-gray-500 dark:text-gray-400">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" /> Loading transactions…
              </div>
            ) : transactionsError ? (
              <div role="alert" className="p-8 text-center text-sm text-red-600 dark:text-red-400">
                <p>{transactionsError}</p>
                <button type="button" onClick={() => loadTransactions(selectedTenant, selectedRoom)} className="mt-2 font-semibold underline">Try again</button>
              </div>
            ) : transactions.length === 0 ? (
              <div className="p-10 text-center">
                <FaCalendarAlt className="mx-auto text-2xl text-gray-400" />
                <p className="mt-2 font-medium text-gray-800 dark:text-gray-200">No payments found</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Try a different period or record a payment.</p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                      <tr>
                        <th className="px-5 py-3">Payment date</th><th className="px-5 py-3">Billing period</th>
                        <th className="px-5 py-3">Payment type</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method / reference</th>
                        <th className="px-5 py-3">Status</th><th className="px-5 py-3">Notes</th>
                        <th className="px-5 py-3">Tenant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                      {transactions.map((receipt) => (
                        <tr key={receipt._id} className="text-gray-700 dark:text-gray-200">
                          <td className="whitespace-nowrap px-5 py-4">{displayDate(receipt.paidDate)}</td>
                          <td className="px-5 py-4">{receipt.forMonth || `${receipt.month} ${receipt.year}`}</td>
                          <td className="px-5 py-4">{receipt.paymentType === 'initial' ? 'Initial payment' : receipt.paymentType === 'monthly' ? 'Monthly payment' : 'Unclassified legacy record'}</td>
                          <td className="whitespace-nowrap px-5 py-4 font-semibold">{currency(receipt.amountPaid)}</td>
                          <td className="px-5 py-4 capitalize">{(receipt.paymentMode || 'other').replace('_', ' ')}<span className="block text-xs text-gray-500">{receipt.transactionId || 'No reference'}</span></td>
                          <td className="px-5 py-4"><StatusBadge status={receipt.paymentStatus} /></td>
                          <td className="max-w-48 truncate px-5 py-4">{receipt.notes || '—'}</td>
                          <td className="px-5 py-4">
                            {!selectedTenant.legacy && <button type="button" onClick={() => handleViewTenantDetails(selectedTenant._id)} className="whitespace-nowrap font-medium text-blue-600 underline dark:text-blue-400">View tenant details</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="divide-y divide-gray-100 dark:divide-gray-700 md:hidden">
                  {transactions.map((receipt) => (
                    <li key={receipt._id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{receipt.forMonth || `${receipt.month} ${receipt.year}`}</p>
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{receipt.paymentType === 'initial' ? 'Initial payment' : receipt.paymentType === 'monthly' ? 'Monthly payment' : 'Unclassified legacy record'}</p>
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{displayDate(receipt.paidDate)} · {(receipt.paymentMode || 'other').replace('_', ' ')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900 dark:text-white">{currency(receipt.amountPaid)}</p>
                          <StatusBadge status={receipt.paymentStatus} />
                        </div>
                      </div>
                      <p className="mt-2 break-all text-xs text-gray-500 dark:text-gray-400">Ref: {receipt.transactionId || '—'}</p>
                      {receipt.notes && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{receipt.notes}</p>}
                      {!selectedTenant.legacy && <button type="button" onClick={() => handleViewTenantDetails(selectedTenant._id)} className="mt-2 text-sm font-medium text-blue-600 underline dark:text-blue-400">View tenant details</button>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      )}

      {modal === 'room' && (
        <Modal title="Add room" onClose={() => setModal('')}>
          <form onSubmit={handleCreateRoom} className="space-y-4">
            <Field label="Room number" value={roomForm.roomNumber} onChange={(event) => setRoomForm({ ...roomForm, roomNumber: event.target.value })} required maxLength={40} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Capacity" type="number" min="1" step="1" value={roomForm.capacity} onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })} required />
              <Field label="Monthly room rent (₹)" type="number" min="0" step="0.01" value={roomForm.monthlyRent} onChange={(event) => setRoomForm({ ...roomForm, monthlyRent: event.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Add room'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'edit-room' && selectedRoom && (
        <Modal title={`Edit room ${selectedRoom.roomNumber}`} onClose={() => setModal('')}>
          <form onSubmit={handleEditRoom} className="space-y-4">
            <Field label="Room number" value={roomForm.roomNumber} onChange={(event) => setRoomForm({ ...roomForm, roomNumber: event.target.value })} required maxLength={40} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Capacity / beds" type="number" min="1" max="1000" step="1" value={roomForm.capacity} onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })} required />
              <Field label="Monthly room rent (₹)" type="number" min="0" step="0.01" value={roomForm.monthlyRent} onChange={(event) => setRoomForm({ ...roomForm, monthlyRent: event.target.value })} />
            </div>
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
              Capacity cannot be lower than any active occupant or historical bed assignment.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'setup-room' && selectedRoom && (
        <Modal title={`Set up room ${selectedRoom.roomNumber}`} onClose={() => setModal('')}>
          <form onSubmit={handleSaveRoomSetup} className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">This room was found in existing receipt history. Add its capacity and room rent to manage it as a room.</p>
            <Field label="Capacity" type="number" min="1" step="1" value={roomForm.capacity} onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })} required />
            <Field label="Monthly room rent (₹)" type="number" min="0" step="0.01" value={roomForm.monthlyRent} onChange={(event) => setRoomForm({ ...roomForm, monthlyRent: event.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Save room'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'tenant' && selectedRoom && (
        <Modal title={`Add tenant to room ${selectedRoom.roomNumber}`} onClose={() => {
          setModal('');
          setIdentityDocument(null);
        }}>
          <form onSubmit={handleCreateTenant} className="space-y-4">
            <Field label="Full name" value={tenantForm.name} onChange={(event) => setTenantForm({ ...tenantForm, name: event.target.value })} required maxLength={120} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Phone" type="tel" value={tenantForm.phone} onChange={(event) => setTenantForm({ ...tenantForm, phone: event.target.value })} required maxLength={30} />
              <Field label="Email" type="email" value={tenantForm.email} onChange={(event) => setTenantForm({ ...tenantForm, email: event.target.value })} />
              <Field label="Joining date" type="date" value={tenantForm.joiningDate} onChange={(event) => setTenantForm({ ...tenantForm, joiningDate: event.target.value })} required />
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bed
                <select value={tenantForm.bedNumber} onChange={(event) => setTenantForm({ ...tenantForm, bedNumber: event.target.value })} required className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <option value="">Select an available bed</option>
                  {(selectedRoom.availableBedNumbers || []).map((bedNumber) => <option key={bedNumber} value={bedNumber}>Bed {bedNumber}</option>)}
                </select>
              </label>
              <Field label="Monthly rent (₹)" type="number" min="0" step="0.01" value={tenantForm.monthlyRent} onChange={(event) => setTenantForm({ ...tenantForm, monthlyRent: event.target.value })} />
              <Field label="Security deposit (₹)" type="number" min="0" step="0.01" value={tenantForm.securityDeposit} onChange={(event) => setTenantForm({ ...tenantForm, securityDeposit: event.target.value })} />
              <Field label="Rent due day" type="number" min="1" max="31" value={tenantForm.dueDay} onChange={(event) => setTenantForm({ ...tenantForm, dueDay: event.target.value })} />
            </div>
            <div className="space-y-2 rounded-lg border border-gray-200 p-3 dark:border-gray-600">
              <div>
                <p className="font-medium text-gray-800 dark:text-gray-200">Identity document <span className="font-normal text-gray-500">(optional)</span></p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Private PDF or image, up to 8 MB. Camera capture is available on supported devices.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm text-gray-700 dark:text-gray-300">Capture with camera
                  <input aria-label="Capture identity document" type="file" accept="image/*" capture="environment" onChange={(event) => setIdentityDocument(event.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
                </label>
                <label className="block text-sm text-gray-700 dark:text-gray-300">Choose a file
                  <input aria-label="Upload identity document" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => setIdentityDocument(event.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
                </label>
              </div>
              {identityDocument && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="break-all text-gray-700 dark:text-gray-300">{identityDocument.name}</span>
                  <button type="button" onClick={() => setIdentityDocument(null)} className="font-medium text-red-600 underline dark:text-red-400">Remove</button>
                </div>
              )}
              {identityDocument && identityPreview && (
                identityDocument.type.startsWith('image/')
                  ? <img src={identityPreview} alt="Selected identity document preview" className="max-h-48 rounded-lg border border-gray-200 object-contain dark:border-gray-600" />
                  : <a href={identityPreview} target="_blank" rel="noreferrer" className="inline-block text-sm text-blue-600 underline dark:text-blue-400">Preview selected PDF</a>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Add tenant'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'payment' && selectedTenant && selectedRoom && (
        <Modal title={`Record payment · ${selectedTenant.name}`} onClose={() => setModal('')}>
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-3 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300 sm:grid-cols-4">
              <span><strong>Tenant</strong><br />{selectedTenant.name}</span>
              <span><strong>Room / bed</strong><br />{selectedRoom.roomNumber} / {selectedTenant.bedNumber || 'Unassigned'}</span>
              <span><strong>Joined</strong><br />{displayDate(selectedTenant.joiningDate)}</span>
              <span><strong>Balance</strong><br />{currency(selectedTenant.outstandingBalance)}</span>
            </div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Payment type
              <select
                value={paymentForm.paymentType}
                onChange={(event) => {
                  const paymentType = event.target.value;
                  setPaymentForm((previous) => ({
                    ...previous,
                    paymentType,
                    securityDeposit: paymentType === 'initial' ? String(selectedTenant.securityDeposit || 0) : '0',
                    amountPaid: String(Number(previous.amount || selectedTenant.monthlyRent || 0) +
                      (paymentType === 'initial' ? Number(selectedTenant.securityDeposit || 0) : 0) +
                      Number(previous.electricityCharges || 0) + Number(previous.waterCharges || 0) + Number(previous.otherCharges || 0))
                  }));
                }}
                className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="monthly">Monthly payment</option>
                {!selectedTenant.legacy && <option value="initial">New joiner / initial payment</option>}
              </select>
            </label>
            {paymentForm.paymentType === 'initial' && (
              <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
                Tenant joining date: {displayDate(selectedTenant.joiningDate)}. The initial receipt includes the configured security deposit.
              </p>
            )}
            <section className="rounded-lg border border-gray-200 p-3 dark:border-gray-600">
              <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-gray-200">Charges and payment</h3>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Rent amount (₹)" type="number" min="0" step="0.01" value={paymentForm.amount} onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })} required />
                <Field label="Security deposit (₹)" type="number" min="0" step="0.01" value={paymentForm.securityDeposit} onChange={(event) => setPaymentForm({ ...paymentForm, securityDeposit: event.target.value })} />
                <Field label="Electricity charges (₹)" type="number" min="0" step="0.01" value={paymentForm.electricityCharges} onChange={(event) => setPaymentForm({ ...paymentForm, electricityCharges: event.target.value })} />
                <Field label="Water charges (₹)" type="number" min="0" step="0.01" value={paymentForm.waterCharges} onChange={(event) => setPaymentForm({ ...paymentForm, waterCharges: event.target.value })} />
                <Field label="Other charges (₹)" type="number" min="0" step="0.01" value={paymentForm.otherCharges} onChange={(event) => setPaymentForm({ ...paymentForm, otherCharges: event.target.value })} />
                <Field label="Previous balance (₹)" type="number" min="0" step="0.01" value={paymentForm.previousBalance} onChange={(event) => setPaymentForm({ ...paymentForm, previousBalance: event.target.value })} />
                <Field label="Amount received (₹)" type="number" min="0.01" step="0.01" value={paymentForm.amountPaid} onChange={(event) => setPaymentForm({ ...paymentForm, amountPaid: event.target.value })} required />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-gray-100 pt-3 text-sm dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">Charges total: <strong>{currency(paymentTotal)}</strong></span>
                <span className={paymentBalance > 0 ? 'font-semibold text-red-600 dark:text-red-400' : 'font-semibold text-green-600 dark:text-green-400'}>
                  Balance after payment: {currency(Math.max(0, paymentBalance))}
                </span>
              </div>
            </section>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Billing month
                <select value={paymentForm.month} onChange={(event) => setPaymentForm({ ...paymentForm, month: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  {months.map((month) => <option key={month}>{month}</option>)}
                </select>
              </label>
              <Field label="Year" type="number" min="2000" max="2100" value={paymentForm.year} onChange={(event) => setPaymentForm({ ...paymentForm, year: event.target.value })} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Rent due date" type="date" value={paymentForm.monthlyPaymentDate} onChange={(event) => setPaymentForm({ ...paymentForm, monthlyPaymentDate: event.target.value })} required />
              <Field label="Payment date" type="date" value={paymentForm.paidDate} onChange={(event) => setPaymentForm({ ...paymentForm, paidDate: event.target.value })} required />
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payment method
                <select value={paymentForm.paymentMode} onChange={(event) => setPaymentForm({ ...paymentForm, paymentMode: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option>
                  <option value="upi">UPI</option><option value="cheque">Cheque</option><option value="other">Other</option>
                </select>
              </label>
            </div>
            <Field label="Transaction/reference number" value={paymentForm.transactionId} onChange={(event) => setPaymentForm({ ...paymentForm, transactionId: event.target.value })} maxLength={100} />
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes
              <textarea value={paymentForm.notes} onChange={(event) => setPaymentForm({ ...paymentForm, notes: event.target.value })} rows="2" maxLength="1000" className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Create receipt & record payment'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'assign-bed' && selectedRoom && (
        <Modal title="Map existing tenant to a bed" onClose={() => setModal('')}>
          <form onSubmit={handleAssignBed} className="space-y-4">
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
              Older records did not store bed numbers. Confirm the tenant's actual physical bed before assigning it; unknown beds are not listed as available.
            </p>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bed number
              <select value={bedAssignment.bedNumber} onChange={(event) => setBedAssignment({ ...bedAssignment, bedNumber: event.target.value })} required className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                <option value="">Select the verified bed</option>
                {selectedRoom.beds.filter((bed) => bed.status !== 'Occupied').map((bed) => (
                  <option key={bed.bedNumber} value={bed.bedNumber}>Bed {bed.bedNumber} {bed.status === 'Needs mapping' ? '(verify in room)' : '(available)'}</option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Save bed assignment'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'vacate' && selectedTenant && selectedRoom && (
        <Modal title="Vacate tenant" onClose={() => setModal('')}>
          <form onSubmit={handleVacateTenant} className="space-y-4">
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
              Vacating {selectedTenant.name} from room {selectedRoom.roomNumber}, bed {selectedTenant.bedNumber || 'unassigned'} will release the assignment. Tenant, identity and payment history will remain.
              {selectedTenant.outstandingBalance > 0 ? ` Current outstanding balance: ${currency(selectedTenant.outstandingBalance)}.` : ''}
            </p>
            <Field label="Vacating date" type="date" value={vacatingDate} onChange={(event) => setVacatingDate(event.target.value)} required />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal('')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Confirm vacate'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'delete-history' && historyRecordToDelete && (
        <Modal title="Delete room history record" onClose={() => {
          setModal('');
          setHistoryRecordToDelete(null);
        }}>
          <div className="space-y-4">
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/30 dark:text-red-200">
              Delete the room/bed occupancy record for {historyRecordToDelete.tenantName}, bed {historyRecordToDelete.bedNumber || 'unassigned'}?
              The tenant profile, identity document, receipts and payment history will not be deleted. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => {
                setModal('');
                setHistoryRecordToDelete(null);
              }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Cancel</button>
              <button type="button" onClick={handleDeleteHistoryRecord} disabled={saving} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Deleting…' : 'Delete history record'}</button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'tenant-details' && tenantDetails && (
        <Modal title="Tenant details" onClose={() => {
          setModal('');
          setTenantDetails(null);
        }}>
          <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{tenantDetails.name}</h3>
            <p>{tenantDetails.phone} {tenantDetails.email ? `· ${tenantDetails.email}` : ''}</p>
            <p>Room {tenantDetails.room?.roomNumber || selectedRoom?.roomNumber} · Bed {tenantDetails.bedNumber || latestTenantOccupancy?.bedNumber || 'Unassigned'}</p>
            <p>Joined {displayDate(tenantDetails.joiningDate)} · {tenantDetails.isActive ? 'Currently active' : `Vacated ${displayDate(tenantDetails.vacatedAt)}`}</p>
            <p>Monthly rent {currency(tenantDetails.monthlyRent)} · Security deposit {currency(tenantDetails.securityDeposit)}</p>
            {tenantDetails.identityDocument && (
              <button type="button" onClick={() => openIdentityDocument(tenantDetails._id)} className="text-blue-600 underline dark:text-blue-400">Open identity document ({tenantDetails.identityDocument.originalName})</button>
            )}
            <div className="border-t border-gray-200 pt-3 dark:border-gray-700">
              <h4 className="mb-2 font-semibold">Occupancy history</h4>
              {tenantDetails.occupancyHistory?.length ? (
                <ul className="space-y-2">
                  {tenantDetails.occupancyHistory.map((entry) => (
                    <li key={entry._id} className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700">
                      Room {entry.roomNumber} · Bed {entry.bedNumber || 'Unassigned'} · Joined {displayDate(entry.joiningDate)} · Vacated {displayDate(entry.vacatingDate)}
                    </li>
                  ))}
                </ul>
              ) : <p>No recorded occupancy history yet.</p>}
            </div>
          </div>
        </Modal>
      )}

      {modal === 'identity-document' && identityDocumentView && (
        <Modal title="Tenant identity document" onClose={() => {
          setModal('');
          setIdentityDocumentView(null);
        }}>
          {identityDocumentView.type.startsWith('image/')
            ? <img src={identityDocumentView.url} alt="Tenant identity document" className="max-h-[70vh] w-full rounded-lg object-contain" />
            : <iframe title="Tenant identity document PDF" src={identityDocumentView.url} className="h-[70vh] w-full rounded-lg border border-gray-200 dark:border-gray-600" />}
        </Modal>
      )}
    </div>
  );
};

export default Rooms;
