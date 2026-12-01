import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ReceiptGenerator from './ReceiptGenerator';
import api from '../api/api';

jest.mock('../api/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn()
  }
}));

jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { pgName: 'Test PG' } })
}));

jest.mock('../components/ReceiptPreview', () => ({
  __esModule: true,
  default: () => null
}));

test('links an initial payment to an existing tenant and keeps their joining date', async () => {
  api.get.mockResolvedValue({
    data: {
      rooms: [{
        roomNumber: '101',
        tenants: [{
          _id: 'tenant-id',
          isActive: true,
          name: 'Alice Tenant',
          phone: '9876543210',
          email: 'alice@example.com',
          bedNumber: '2',
          joiningDate: '2025-01-15T00:00:00.000Z',
          monthlyRent: 4000,
          securityDeposit: 500
        }]
      }]
    }
  });

  render(<ReceiptGenerator />);
  const tenantSelect = await screen.findByLabelText('Link to tenant');
  await screen.findByRole('option', { name: /Alice Tenant/ });
  fireEvent.change(tenantSelect, { target: { value: 'tenant-id' } });
  fireEvent.change(screen.getByLabelText('Payment type'), { target: { value: 'initial' } });

  expect(screen.getByPlaceholderText('Enter tenant name')).toHaveValue('Alice Tenant');
  expect(screen.getByText(/Joining date: 15\/1\/2025/)).toBeInTheDocument();
});
