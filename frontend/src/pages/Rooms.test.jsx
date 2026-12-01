import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Rooms from './Rooms';
import api from '../api/api';

jest.mock('../api/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn()
  }
}));

const room = {
  _id: 'room-id',
  roomNumber: '101',
  capacity: 2,
  monthlyRent: 4000,
  occupantCount: 1,
  status: 'Occupied',
  outstandingBalance: 0,
  tenants: [{
    _id: 'tenant-id',
    legacy: false,
    name: 'Alice Tenant',
    phone: '9876543210',
    email: 'alice@example.com',
    roomNumber: '101',
    joiningDate: '2025-01-15T00:00:00.000Z',
    monthlyRent: 4000,
    securityDeposit: 0,
    dueDay: 1,
    outstandingBalance: 0,
    paymentStatus: 'Paid'
  }]
};

const transaction = {
  _id: 'receipt-id',
  paidDate: '2026-03-05T00:00:00.000Z',
  forMonth: 'March 2026',
  amountPaid: 4000,
  paymentMode: 'upi',
  transactionId: 'ref-123',
  paymentStatus: 'Paid',
  notes: ''
};

const renderRooms = (initialEntry = '/rooms') => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <Routes>
      <Route path="/rooms" element={<Rooms />} />
    </Routes>
  </MemoryRouter>
);

beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockImplementation((path) => {
    if (path === '/rooms') {
      return Promise.resolve({
        data: {
          rooms: [room],
          stats: { totalRooms: 1, occupiedRooms: 1, vacantRooms: 0, occupancyPercentage: 100 }
        }
      });
    }
    if (path.startsWith('/rooms/tenant-transactions')) {
      return Promise.resolve({
        data: { receipts: [transaction], totalPaid: 4000, outstandingBalance: 0 }
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });
  api.post.mockResolvedValue({ data: { receipt: { _id: 'new-receipt' } } });
});

test('opens a tenant from a room and records payment against that tenant', async () => {
  renderRooms();

  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(await screen.findByRole('button', { name: /Alice Tenant/ }));

  expect(await screen.findAllByText('March 2026')).not.toHaveLength(0);
  const historyRequest = api.get.mock.calls.find(([path]) => path.startsWith('/rooms/tenant-transactions'));
  const historyParams = new URLSearchParams(historyRequest[0].split('?')[1]);
  expect(historyParams.get('tenantId')).toBe('tenant-id');
  expect(historyParams.get('tenantName')).toBe('Alice Tenant');
  expect(historyParams.get('tenantPhone')).toBe('9876543210');

  fireEvent.click(screen.getByRole('button', { name: 'Record payment' }));
  fireEvent.change(screen.getByLabelText('Amount received (₹)'), { target: { value: '4000' } });
  fireEvent.change(screen.getByLabelText('Transaction/reference number'), { target: { value: 'ref-new' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Record payment' }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/receipts', expect.objectContaining({
      tenantId: 'tenant-id',
      tenantName: 'Alice Tenant',
      tenantPhone: '9876543210',
      roomNumber: '101',
      amountPaid: 4000,
      transactionId: 'ref-new'
    }));
  });
  expect(await screen.findByText('Transaction history')).toBeInTheDocument();
});
