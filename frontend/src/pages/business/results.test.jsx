import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { mockApi, requests } from '../../test/fakeApi';
import { logIn, renderApp } from '../../test/render';
import { formatDay, formatRate } from '../../utils/results';

const makeAd = (id, text) => ({
  id,
  text,
  link: 'https://fieldlens.example/',
  media: [],
  status: 'running',
  review_note: '',
  budget: '10.00',
  price: 2.5,
  spent: 0,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
});
const promotions = [
  { id: 1, views: 1200, clicks: 60, likes: 1, spent: 3 },
  { id: 2, views: 40, clicks: 0, likes: 0, spent: 0.1 },
];
const asked = () => requests.filter((r) => r.path === '/company/results').map((r) => r.params);
const tile = (name) => screen.findByRole('button', { name });

let ads;
beforeEach(() => {
  ads = [makeAd(1, 'Pocket microscope'), makeAd(2, 'Fossil kit'), makeAd(3, 'New ad')];
  logIn({ id: 7, username: 'lens', email: 'a@b.example', account_type: 'advertiser' });
  mockApi('GET', '/company/', () => [200, { id: 1, name: 'Fieldlens', company_type: 'science' }]);
  mockApi('GET', '/company/promotions', () => [200, ads]);
  mockApi('GET', '/company/results', ({ params }) => {
    const day = (date, views, clicks, likes) => ({
      day: date,
      views,
      clicks,
      likes,
      spent: views / 400,
    });
    const days = params.promotion
      ? [day('2026-12-29', 0, 0, 0), day('2026-12-30', 40, 0, 0)]
      : [day('2026-12-29', 1000, 50, 1), day('2026-12-30', 240, 10, 0)];
    return [200, { days, promotions }];
  });
});

describe('the results', () => {
  it('shows the totals, and the graph of the chosen one', async () => {
    const { user } = renderApp('/business');

    expect(await tile(/^Views\s*1,240$/)).toHaveAttribute('aria-pressed', 'true');
    expect(await tile(/^Likes\s*1\s*0.1% like rate$/)).toBeInTheDocument();
    expect(await tile(/^Spent\s*\$3.10$/)).toBeInTheDocument();
    const clicks = await tile(/^Link clicks\s*60\s*4.8% click rate$/);
    expect(screen.getByRole('heading', { name: 'Views per day' })).toBeInTheDocument();

    await user.click(clicks);
    expect(clicks).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Link clicks per day' })).toBeInTheDocument();
    expect(asked()).toEqual([{ days: 30 }]);
  });

  it('has the same numbers as a table, newest first', async () => {
    const { user } = renderApp('/business');
    await user.click(await screen.findByRole('button', { name: 'Show table' }));

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => [...row.cells].map((cell) => cell.textContent))).toEqual([
      ['Day', 'Views', 'Link clicks', 'Likes', 'Spent'],
      [formatDay('2026-12-30'), '240', '10', '0', '$0.60'],
      [formatDay('2026-12-29'), '1,000', '50', '1', '$2.50'],
    ]);
  });

  it('shows the totals of each ad, also of one without any', async () => {
    renderApp('/business');
    const list = within(await screen.findByRole('list', { name: 'Your ads' }));

    expect(
      await list.findByText('1,200 views · 60 clicks (5%) · 1 like in 30 days'),
    ).toBeInTheDocument();
    expect(list.getByText('0 views · 0 clicks (–) · 0 likes in 30 days')).toBeInTheDocument();
  });

  it('can show one ad, and another period', async () => {
    const { user } = renderApp('/business');
    await user.click(await screen.findByRole('combobox', { name: 'Ad' }));
    await user.click(await screen.findByRole('option', { name: 'Fossil kit' }));

    expect(await tile(/^Views\s*40$/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '7 days' }));
    await waitFor(() => expect(asked().at(-1)).toEqual({ days: 7, promotion: 2 }));
  });

  it('goes back to all ads when the chosen one is deleted', async () => {
    mockApi('DELETE', '/company/promotions/2', () => {
      ads = ads.filter(({ id }) => id !== 2);
      return [204, null];
    });
    const { user } = renderApp('/business');
    await user.click(await screen.findByRole('combobox', { name: 'Ad' }));
    await user.click(await screen.findByRole('option', { name: 'Fossil kit' }));
    await tile(/^Views\s*40$/);

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[1]);
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Delete' }));

    expect(await tile(/^Views\s*1,240$/)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Ad' })).toHaveTextContent('All ads');
  });

  it('keeps the ads usable when the results fail', async () => {
    mockApi('GET', '/company/results', () => [500, null]);
    renderApp('/business');

    expect(
      await screen.findByText("Couldn't load your results", {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Edit' })).toHaveLength(3);
  });

  it('shows no rate without views', () => {
    expect(formatRate(0, 0)).toBe('–');
    expect(formatRate(1, 8)).toBe('12.5%');
  });
});
