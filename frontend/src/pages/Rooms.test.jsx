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
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  }
}));

const room = {
  _id: 'room-id',
  roomNumber: '101',
  capacity: 2,
  monthlyRent: 4000,
  occupantCount: 1,
  occupiedBeds: 1,
  emptyBeds: 1,
  availableBedNumbers: ['2'],
  beds: [
    { bedNumber: '1', status: 'Occupied', tenantName: 'Alice Tenant' },
    { bedNumber: '2', status: 'Available', tenantName: null }
  ],
  unassignedOccupants: 0,
  status: 'Partially occupied',
  outstandingBalance: 0,
  tenants: [{
    _id: 'tenant-id',
    legacy: false,
    isActive: true,
    bedNumber: '1',
    name: 'Alice Tenant',
    phone: '9876543210',
    email: 'alice@example.com',
    roomNumber: '101',
    joiningDate: '2025-01-15T00:00:00.000Z',
    monthlyRent: 4000,
    securityDeposit: 500,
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
  notes: '',
  paymentType: 'monthly',
  tenantJoiningDate: '2025-01-15T00:00:00.000Z'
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
          availableBeds: [{ roomId: 'room-id', roomNumber: '101', bedNumber: '2', totalBeds: 2, occupiedBeds: 1, emptyBeds: 1 }],
          stats: { totalRooms: 1, occupiedRooms: 1, vacantRooms: 0, totalBeds: 2, occupiedBeds: 1, emptyBeds: 1 }
        }
      });
    }
    if (path.startsWith('/rooms/tenant-transactions')) {
      return Promise.resolve({
        data: { receipts: [transaction], totalPaid: 4000, outstandingBalance: 0 }
      });
    }
    if (path === '/rooms/room-id/history') {
      return Promise.resolve({
        data: {
          history: [{
            _id: 'occupancy-id',
            tenantId: 'former-tenant-id',
            tenantName: 'Former Tenant',
            bedNumber: '2',
            joiningDate: '2024-01-01T00:00:00.000Z',
            vacatingDate: '2024-12-31T00:00:00.000Z',
            occupancyDurationDays: 365
          }]
        }
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });
  api.post.mockResolvedValue({ data: { receipt: { _id: 'new-receipt' } } });
  api.put.mockResolvedValue({ data: room });
});

test('opens a tenant from a room and records payment against that tenant', async () => {
  renderRooms();

  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'View tenant' }));

  expect(await screen.findAllByText('March 2026')).not.toHaveLength(0);
  const historyRequest = api.get.mock.calls.find(([path]) => path.startsWith('/rooms/tenant-transactions'));
  const historyParams = new URLSearchParams(historyRequest[0].split('?')[1]);
  expect(historyParams.get('tenantId')).toBe('tenant-id');
  expect(historyParams.get('tenantName')).toBe('Alice Tenant');
  expect(historyParams.get('tenantPhone')).toBe('9876543210');

  fireEvent.click(screen.getByRole('button', { name: 'Record payment' }));
  fireEvent.change(screen.getByLabelText('Amount received (₹)'), { target: { value: '4000' } });
  fireEvent.change(screen.getByLabelText('Transaction/reference number'), { target: { value: 'ref-new' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create receipt & record payment' }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/receipts', expect.objectContaining({
      tenantId: 'tenant-id',
      tenantName: 'Alice Tenant',
      tenantPhone: '9876543210',
      roomNumber: '101',
      amountPaid: 4000,
      transactionId: 'ref-new',
      paymentType: 'monthly'
    }));
  });
  expect(await screen.findByText('Transaction history')).toBeInTheDocument();
});

test('records an initial payment with its payment type and tenant security deposit', async () => {
  renderRooms();
  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'View tenant' }));
  fireEvent.click(screen.getByRole('button', { name: 'Record payment' }));

  fireEvent.change(screen.getByLabelText('Payment type'), { target: { value: 'initial' } });
  expect(screen.getByLabelText('Amount received (₹)')).toHaveValue(4500);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create receipt & record payment' }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/receipts', expect.objectContaining({
      tenantId: 'tenant-id',
      paymentType: 'initial',
      amountPaid: 4500,
      securityDeposit: 500
    }));
  });
});

test('shows room occupancy history separately from current occupants', async () => {
  renderRooms();
  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Room history' }));

  expect(await screen.findByText('Former Tenant')).toBeInTheDocument();
  expect(screen.getByText('Bed:')).toBeInTheDocument();
  expect(screen.getByText('1/1/2024')).toBeInTheDocument();
  expect(screen.getByText('31/12/2024')).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith('/rooms/room-id/history');
});

test('edits saved room details without creating a duplicate room', async () => {
  renderRooms();
  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Edit room' }));
  fireEvent.change(screen.getByLabelText('Room number'), { target: { value: '102' } });
  fireEvent.change(screen.getByLabelText('Capacity / beds'), { target: { value: '3' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));

  await waitFor(() => {
    expect(api.put).toHaveBeenCalledWith('/rooms/room-id', {
      roomNumber: '102',
      capacity: 3,
      monthlyRent: 4000
    });
  });
  expect(api.post).not.toHaveBeenCalledWith('/rooms', expect.anything());
});

test('the empty beds summary toggles the available bed list', async () => {
  renderRooms();
  expect(screen.queryByText('Available beds')).not.toBeInTheDocument();
  const emptyBedsCard = (await screen.findAllByRole('button', { name: /Empty beds/ }))[0];
  fireEvent.click(emptyBedsCard);
  expect(await screen.findByText('Available beds')).toBeInTheDocument();
  expect(screen.getByText('Room 101 · Bed 2')).toBeInTheDocument();
  fireEvent.click(emptyBedsCard);
  expect(screen.queryByText('Available beds')).not.toBeInTheDocument();
});

test('vacates a tenant without deleting the tenant or payment records', async () => {
  renderRooms();
  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Vacate' }));
  fireEvent.change(screen.getByLabelText('Vacating date'), { target: { value: '2026-03-10' } });
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirm vacate' }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/rooms/tenants/tenant-id/vacate', {
      vacatingDate: '2026-03-10'
    });
  });
});

test('blurs number fields when the mouse wheel is used over them', async () => {
  renderRooms();
  fireEvent.click(await screen.findByRole('button', { name: /Room 101/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Add tenant' }));

  const rentInput = screen.getByLabelText('Monthly rent (₹)');
  rentInput.focus();
  expect(rentInput).toHaveFocus();
  fireEvent.wheel(rentInput);
  expect(rentInput).not.toHaveFocus();
});
