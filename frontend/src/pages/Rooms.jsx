import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FaArrowLeft, FaBed, FaCalendarAlt, FaDownload, FaEnvelope, FaHome, FaPlus, FaSearch,
  FaUser, FaUsers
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
  if (status === 'Overdue') {
    return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';
  }
  if (status === 'Vacant') {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
  }
  return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
};

const StatusBadge = ({ status }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}>
    {status}
  </span>
);

const SummaryCard = ({ title, value, icon, color }) => (
  <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-5">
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
      className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl dark:bg-gray-800 sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between">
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
      className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:ring-blue-900"
    />
  </label>
);

const Rooms = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [stats, setStats] = useState({ totalRooms: 0, occupiedRooms: 0, vacantRooms: 0, occupancyPercentage: 0 });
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
  const [modal, setModal] = useState('');
  const [saving, setSaving] = useState(false);
  const [roomForm, setRoomForm] = useState({ roomNumber: '', capacity: '1', monthlyRent: '' });
  const [tenantForm, setTenantForm] = useState({
    name: '', phone: '', email: '', joiningDate: localDateValue(), monthlyRent: '', securityDeposit: '', dueDay: '1'
  });
  const [paymentForm, setPaymentForm] = useState({
    amountPaid: '', month: months[new Date().getMonth()], year: String(new Date().getFullYear()),
    paidDate: localDateValue(), paymentMode: 'cash', transactionId: '', notes: ''
  });

  const loadRooms = useCallback(async () => {
    try {
      const response = await api.get('/rooms');
      setRooms(response.data.rooms || []);
      setStats(response.data.stats || { totalRooms: 0, occupiedRooms: 0, vacantRooms: 0, occupancyPercentage: 0 });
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

  const handleCreateTenant = async (event) => {
    event.preventDefault();
    if (!selectedRoom?._id) return;
    setSaving(true);
    try {
      await api.post(`/rooms/${selectedRoom._id}/tenants`, {
        ...tenantForm,
        monthlyRent: Number(tenantForm.monthlyRent || selectedRoom.monthlyRent || 0),
        securityDeposit: Number(tenantForm.securityDeposit || 0),
        dueDay: Number(tenantForm.dueDay || 1)
      });
      toast.success('Tenant added to room');
      setModal('');
      setTenantForm({
        name: '', phone: '', email: '', joiningDate: localDateValue(), monthlyRent: '',
        securityDeposit: '', dueDay: '1'
      });
      await loadRooms();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add tenant');
    } finally {
      setSaving(false);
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
    const monthIndex = months.indexOf(paymentForm.month);
    const dueDay = selectedTenant.dueDay || 1;
    const lastDay = new Date(Number(paymentForm.year), monthIndex + 1, 0).getDate();
    const dueDate = localDateValue(new Date(Number(paymentForm.year), monthIndex, Math.min(dueDay, lastDay)));
    try {
      await api.post('/receipts', {
        tenantId: selectedTenant.legacy ? undefined : selectedTenant._id,
        tenantName: selectedTenant.name,
        tenantEmail: selectedTenant.email,
        tenantPhone: selectedTenant.phone,
        roomNumber: selectedRoom.roomNumber,
        month: paymentForm.month,
        year: Number(paymentForm.year),
        amount: Number(selectedTenant.monthlyRent || amountPaid),
        amountPaid,
        previousBalance: Number(selectedTenant.outstandingBalance || 0),
        securityDeposit: 0,
        electricityCharges: 0,
        waterCharges: 0,
        otherCharges: 0,
        paymentMode: paymentForm.paymentMode,
        transactionId: paymentForm.transactionId,
        receivedFrom: selectedTenant.name,
        forMonth: `${paymentForm.month} ${paymentForm.year}`,
        monthlyPaymentDate: dueDate,
        paidDate: paymentForm.paidDate,
        notes: paymentForm.notes
      });
      toast.success('Payment recorded');
      setModal('');
      setPaymentForm({
        amountPaid: '', month: months[new Date().getMonth()], year: String(new Date().getFullYear()),
        paidDate: localDateValue(), paymentMode: 'cash', transactionId: '', notes: ''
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
      ['Payment date', 'Billing period', 'Amount paid', 'Payment method', 'Reference', 'Status', 'Notes'],
      ...transactions.map((receipt) => [
        displayDate(receipt.paidDate),
        receipt.forMonth,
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
    setPaymentForm((previous) => ({
      ...previous,
      amountPaid: String(selectedTenant.monthlyRent || ''),
      month: months[new Date().getMonth()],
      year: String(new Date().getFullYear()),
      paidDate: localDateValue()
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

          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard title="Total rooms" value={stats.totalRooms} icon={<FaHome className="text-xl text-blue-600" />} color="bg-blue-50 dark:bg-blue-900/30" />
            <SummaryCard title="Occupied" value={stats.occupiedRooms} icon={<FaUsers className="text-xl text-green-600" />} color="bg-green-50 dark:bg-green-900/30" />
            <SummaryCard title="Vacant" value={stats.vacantRooms} icon={<FaBed className="text-xl text-purple-600" />} color="bg-purple-50 dark:bg-purple-900/30" />
            <SummaryCard title="Occupancy" value={`${stats.occupancyPercentage}%`} icon={<FaHome className="text-xl text-amber-600" />} color="bg-amber-50 dark:bg-amber-900/30" />
          </div>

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
            <div className="flex gap-2" aria-label="Filter rooms">
              {['All', 'Occupied', 'Vacant'].map((option) => (
                <button
                  type="button"
                  key={option}
                  onClick={() => setFilter(option)}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium sm:flex-none ${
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
                <button
                  type="button"
                  key={room.roomNumber}
                  onClick={() => setRoomSelection(room.roomNumber)}
                  className="rounded-xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:border-blue-700"
                >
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
                      <p className="text-xs text-gray-500 dark:text-gray-400">Tenants</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                        {room.occupantCount}{room.capacity ? ` / ${room.capacity}` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Monthly rent</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                        {room.monthlyRent === null ? 'Not set' : currency(room.monthlyRent)}
                      </p>
                    </div>
                  </div>
                  {room.tenants.length > 0 && (
                    <p className="mt-3 truncate text-sm text-gray-500 dark:text-gray-400">
                      {room.tenants.map((tenant) => tenant.name).join(', ')}
                    </p>
                  )}
                </button>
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
                  {selectedRoom.capacity ? ` · Capacity ${selectedRoom.capacity}` : ' · Capacity not set'}
                </p>
              </div>
              {selectedRoom._id ? (
                <button
                  type="button"
                  disabled={selectedRoom.occupantCount >= selectedRoom.capacity}
                  onClick={() => {
                    setTenantForm({
                      name: '', phone: '', email: '', joiningDate: localDateValue(),
                      monthlyRent: String(selectedRoom.monthlyRent || ''), securityDeposit: '', dueDay: '1'
                    });
                    setModal('tenant');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FaPlus /> Add tenant
                </button>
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
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Capacity</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{selectedRoom.capacity || 'Not set'}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Room rent</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{selectedRoom.monthlyRent === null ? 'Not set' : currency(selectedRoom.monthlyRent)}</p></div>
              <div><p className="text-xs text-gray-500 dark:text-gray-400">Outstanding</p><p className="mt-1 font-semibold text-red-600 dark:text-red-400">{currency(selectedRoom.outstandingBalance)}</p></div>
            </div>
          </div>

          <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">Tenants</h2>
          {selectedRoom.tenants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
              <FaUsers className="mx-auto text-2xl text-gray-400" />
              <p className="mt-2 font-medium text-gray-800 dark:text-gray-200">No tenants assigned to this room</p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedRoom.tenants.map((tenant) => (
                <button
                  type="button"
                  key={tenant._id}
                  onClick={() => setRoomSelection(selectedRoom.roomNumber, tenant._id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm hover:border-blue-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-blue-700 sm:gap-4 sm:p-5"
                >
                  {tenant.profilePhoto ? (
                    <img src={tenant.profilePhoto} alt="" className="h-11 w-11 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"><FaUser /></div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900 dark:text-white">{tenant.name}</p>
                    <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                      {tenant.phone || 'Phone not available'} · Joined {displayDate(tenant.joiningDate)}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{currency(tenant.monthlyRent)}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Monthly rent</p>
                  </div>
                  <StatusBadge status={tenant.paymentStatus} />
                </button>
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
                  <StatusBadge status={selectedTenant.paymentStatus} />
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Room {selectedRoom.roomNumber} · Joined {displayDate(selectedTenant.joiningDate)}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
                  {selectedTenant.phone && <span className="inline-flex items-center gap-2"><FaUser className="text-gray-400" />{selectedTenant.phone}</span>}
                  {selectedTenant.email && <span className="inline-flex items-center gap-2"><FaEnvelope className="text-gray-400" />{selectedTenant.email}</span>}
                </div>
              </div>
              <button type="button" onClick={startPayment} className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700">
                <FaPlus /> Record payment
              </button>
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
                        <th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method / reference</th>
                        <th className="px-5 py-3">Status</th><th className="px-5 py-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                      {transactions.map((receipt) => (
                        <tr key={receipt._id} className="text-gray-700 dark:text-gray-200">
                          <td className="whitespace-nowrap px-5 py-4">{displayDate(receipt.paidDate)}</td>
                          <td className="px-5 py-4">{receipt.forMonth || `${receipt.month} ${receipt.year}`}</td>
                          <td className="whitespace-nowrap px-5 py-4 font-semibold">{currency(receipt.amountPaid)}</td>
                          <td className="px-5 py-4 capitalize">{(receipt.paymentMode || 'other').replace('_', ' ')}<span className="block text-xs text-gray-500">{receipt.transactionId || 'No reference'}</span></td>
                          <td className="px-5 py-4"><StatusBadge status={receipt.paymentStatus} /></td>
                          <td className="max-w-48 truncate px-5 py-4">{receipt.notes || '—'}</td>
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
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{displayDate(receipt.paidDate)} · {(receipt.paymentMode || 'other').replace('_', ' ')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900 dark:text-white">{currency(receipt.amountPaid)}</p>
                          <StatusBadge status={receipt.paymentStatus} />
                        </div>
                      </div>
                      <p className="mt-2 break-all text-xs text-gray-500 dark:text-gray-400">Ref: {receipt.transactionId || '—'}</p>
                      {receipt.notes && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{receipt.notes}</p>}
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
        <Modal title={`Add tenant to room ${selectedRoom.roomNumber}`} onClose={() => setModal('')}>
          <form onSubmit={handleCreateTenant} className="space-y-4">
            <Field label="Full name" value={tenantForm.name} onChange={(event) => setTenantForm({ ...tenantForm, name: event.target.value })} required maxLength={120} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Phone" type="tel" value={tenantForm.phone} onChange={(event) => setTenantForm({ ...tenantForm, phone: event.target.value })} required maxLength={30} />
              <Field label="Email" type="email" value={tenantForm.email} onChange={(event) => setTenantForm({ ...tenantForm, email: event.target.value })} />
              <Field label="Joining date" type="date" value={tenantForm.joiningDate} onChange={(event) => setTenantForm({ ...tenantForm, joiningDate: event.target.value })} required />
              <Field label="Monthly rent (₹)" type="number" min="0" step="0.01" value={tenantForm.monthlyRent} onChange={(event) => setTenantForm({ ...tenantForm, monthlyRent: event.target.value })} />
              <Field label="Security deposit (₹)" type="number" min="0" step="0.01" value={tenantForm.securityDeposit} onChange={(event) => setTenantForm({ ...tenantForm, securityDeposit: event.target.value })} />
              <Field label="Rent due day" type="number" min="1" max="31" value={tenantForm.dueDay} onChange={(event) => setTenantForm({ ...tenantForm, dueDay: event.target.value })} />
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
            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              Room {selectedRoom.roomNumber} · Monthly rent {currency(selectedTenant.monthlyRent)} · Previous balance {currency(selectedTenant.outstandingBalance)}
            </div>
            <Field label="Amount received (₹)" type="number" min="0.01" step="0.01" value={paymentForm.amountPaid} onChange={(event) => setPaymentForm({ ...paymentForm, amountPaid: event.target.value })} required />
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Billing month
                <select value={paymentForm.month} onChange={(event) => setPaymentForm({ ...paymentForm, month: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  {months.map((month) => <option key={month}>{month}</option>)}
                </select>
              </label>
              <Field label="Year" type="number" min="2000" max="2100" value={paymentForm.year} onChange={(event) => setPaymentForm({ ...paymentForm, year: event.target.value })} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              <button disabled={saving} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Recording…' : 'Record payment'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Rooms;
