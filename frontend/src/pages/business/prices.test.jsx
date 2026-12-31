import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { mockApi } from '../../test/fakeApi';
import { logIn, renderApp } from '../../test/render';
import { getMaxViews, toBudget } from '../../utils/money';

const row = (type, price, share) => ({
  company_type: type,
  price,
  share,
  updated_at: '2026-12-30T10:00:00Z',
});
const mockCompany = (type) =>
  mockApi('GET', '/company/', () => [200, { id: 1, name: 'Fieldlens', company_type: type }]);

beforeEach(() => {
  logIn({ id: 7, username: 'lens', email: 'a@b.example', account_type: 'advertiser' });
  mockCompany('garden');
  mockApi('GET', '/company/prices', () => [
    200,
    [row('science', 2.5, 0.561), row('other', 5, null), row('garden', 10, 0.014)],
  ]);
});

describe('the prices page', () => {
  it('shows their own price with the reason, and all prices', async () => {
    renderApp('/business/prices');

    const own = within(await screen.findByRole('region', { name: 'Your price for new ads' }));
    expect(own.getByText('$10.00')).toBeInTheDocument();
    expect(
      own.getByText('1.4% of what people post about here is about flowers and garden.'),
    ).toBeInTheDocument();
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows.map((item) => item.textContent)).toEqual([
      'Science56.1%$2.50',
      'Something elseNo topic$5.00',
      'Flowers and garden (you)1.4%$10.00',
    ]);
  });

  it('explains the average price to companies without a topic', async () => {
    mockCompany('other');
    renderApp('/business/prices');
    expect(await screen.findByText('This is the average price.')).toBeInTheDocument();
  });

  it('works before there are prices', async () => {
    mockApi('GET', '/company/prices', () => [200, []]);
    renderApp('/business/prices');
    expect(await screen.findByText('No prices yet')).toBeInTheDocument();
    expect(await screen.findByText('$5.00')).toBeInTheDocument();
  });
});

describe('budgets', () => {
  it('reads what someone typed', () => {
    expect(['1', ' 10.5 ', '9999.99', '10000'].map(toBudget)).toEqual([1, 10.5, 9999.99, 10000]);
    for (const text of ['', '0', '0.99', '10000.01', '1.234', '-5', '1e3', '1,5', 'ten']) {
      expect(toBudget(text)).toBeNull();
    }
  });

  it('counts the views like the backend', () => {
    expect(getMaxViews(10, 2.5)).toBe(4000);
    expect(getMaxViews(20, 2.97)).toBe(6734);
    expect(getMaxViews(1.1, 5.5)).toBe(200);
  });
});
