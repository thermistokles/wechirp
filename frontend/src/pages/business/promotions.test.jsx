import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { mockApi, requests } from '../../test/fakeApi';
import { logIn, renderApp } from '../../test/render';
import { getDomain, toWebUrl } from '../../utils/webUrl';

const lens = { id: 7, username: 'lens', email: 'a@b.example', account_type: 'advertiser' };
const photo = (id) => ({
  id,
  kind: 'image',
  status: 'ready',
  url: `http://api.test/${id}.webp`,
  poster: null,
  width: 800,
  height: 600,
});
const makeAd = (changes) => ({
  id: 1,
  text: 'Pocket microscope',
  link: 'https://fieldlens.example/pocket',
  media: [],
  status: 'running',
  review_note: '',
  budget: '10.00',
  price: 2.5,
  spent: 1.25,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
  ...changes,
});

let ads;
beforeEach(() => {
  ads = [];
  logIn(lens);
  mockApi('GET', '/company/', () => [200, { id: 1, name: 'Fieldlens', company_type: 'science' }]);
  mockApi('GET', '/company/promotions', () => [200, ads]);
  mockApi('GET', '/company/prices', () => [
    200,
    [{ company_type: 'science', price: 2.97, share: 0.5, updated_at: '2026-12-30T10:00:00Z' }],
  ]);
  mockApi('GET', '/company/results', () => [200, { days: [], promotions: [] }]);
});

const sent = (method, path) => requests.filter((r) => r.method === method && r.path === path);
const chooseFile = (user) =>
  user.upload(
    screen.getByTestId('file-input'),
    new File(['pixels'], 'photo.jpg', { type: 'image/jpeg' }),
  );
const sendButton = () => screen.getByRole('button', { name: 'Send for review' });
const preview = () => within(screen.getByRole('article', { name: 'Ad by Fieldlens' }));

describe('creating an ad', () => {
  it('sends the text, link and photo, and shows the ad in the list', async () => {
    mockApi('POST', '/media', () => [201, photo(5)]);
    mockApi('POST', '/company/promotions', ({ body }) => {
      ads = [makeAd({ ...body, media: [photo(5)], status: 'in_review' })];
      return [201, ads[0]];
    });
    const { user, router } = renderApp('/business');

    const page = within(await screen.findByRole('main'));
    await user.click(await page.findByRole('link', { name: 'Create ad' }));
    await user.type(await screen.findByLabelText(/^Text/), 'See every leaf');
    // https:// is added
    await user.type(screen.getByLabelText(/^Link/), 'www.fieldlens.example/pocket');
    await user.type(screen.getByLabelText(/^Total budget/), '20');
    expect(screen.getByText(/Your price is \$2.97 .* pays for 6,734 views/)).toBeInTheDocument();
    await chooseFile(user);

    await waitFor(() =>
      expect(preview().getByAltText('Photo')).toHaveAttribute('src', 'http://api.test/5.webp'),
    );
    expect(preview().getByText('See every leaf')).toBeInTheDocument();
    const link = preview().getByRole('link', { name: 'Visit fieldlens.example' });
    expect(link).toHaveAttribute('href', 'https://www.fieldlens.example/pocket');
    await user.click(sendButton());

    expect(await screen.findByText('Your ad has been sent for review.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/business');
    expect(await screen.findByText('In review')).toBeInTheDocument();
    expect(sent('POST', '/company/promotions')[0].body).toEqual({
      text: 'See every leaf',
      link: 'https://www.fieldlens.example/pocket',
      media: [{ id: 5 }],
      budget: '20.00',
    });
    // The photo is in the ad now
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
  });

  it('checks the fields before sending anything', async () => {
    const { user } = renderApp('/business/new');
    await user.click(await screen.findByRole('button', { name: 'Send for review' }));

    expect(screen.getByText('Write a text for your ad')).toBeInTheDocument();
    expect(screen.getByText(/Enter the address of a website/)).toBeInTheDocument();
    expect(screen.getByText('Enter an amount between $1 and $10,000')).toBeInTheDocument();
    expect(sent('POST', '/company/promotions')).toHaveLength(0);
  });

  it("shows the server's errors, and keeps what was filled in", async () => {
    mockApi('POST', '/company/promotions', () => [400, { link: ['Not this address.'] }]);
    const { user } = renderApp('/business/new');
    await user.type(await screen.findByLabelText(/^Text/), 'Hi');
    await user.type(screen.getByLabelText(/^Link/), 'https://a.example');
    await user.type(screen.getByLabelText(/^Total budget/), '5');
    await user.click(sendButton());

    expect(await screen.findByText('Not this address.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Text/)).toHaveValue('Hi');
    await user.type(screen.getByLabelText(/^Link/), '/b');
    expect(screen.queryByText('Not this address.')).not.toBeInTheDocument();
  });
});

describe('changing an ad', () => {
  it('starts with its values, and only sends changes', async () => {
    ads = [makeAd({ media: [photo(1), photo(2)] })];
    mockApi('PATCH', '/company/promotions/1', ({ body }) => {
      ads = [makeAd({ ...body, media: [photo(2)], status: 'in_review' })];
      return [200, ads[0]];
    });
    const { user, router } = renderApp('/business');
    await user.click(await screen.findByRole('link', { name: 'Edit' }));

    expect(await screen.findByLabelText(/^Text/)).toHaveValue('Pocket microscope');
    // Nothing is changed yet
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Remove photo 1' }));
    await user.click(sendButton());

    await waitFor(() => expect(router.state.location.pathname).toBe('/business'));
    expect(sent('PATCH', '/company/promotions/1')[0].body.media).toEqual([{ id: 2 }]);
    // Still used by the ad until it was saved
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
  });

  it('continues an ended ad with a higher budget, without a review', async () => {
    ads = [makeAd({ status: 'ended', spent: 10 })];
    mockApi('PATCH', '/company/promotions/1', ({ body }) => {
      ads = [makeAd({ budget: body.budget, spent: 10 })];
      return [200, ads[0]];
    });
    const { user } = renderApp('/business');
    expect(await screen.findByText(/The budget is used up/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Edit' }));

    const budget = await screen.findByLabelText(/^Total budget/);
    // Its own price, not the current one
    expect(screen.getByText(/This ad costs \$2.50 .* Spent so far: \$10.00/)).toBeInTheDocument();
    await user.clear(budget);
    await user.type(budget, '15.5');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Your budget has been saved.')).toBeInTheDocument();
    expect(sent('PATCH', '/company/promotions/1')[0].body.budget).toBe('15.50');
    expect(await screen.findByText('$10.00 of $15.50 spent')).toBeInTheDocument();
  });

  it('says when it does not exist', async () => {
    renderApp('/business/edit/99');
    expect(await screen.findByText("This ad doesn't exist")).toBeInTheDocument();
  });
});

describe('the list of ads', () => {
  it('pauses and resumes', async () => {
    ads = [makeAd()];
    mockApi('PATCH', '/company/promotions/1', ({ params }) => {
      ads = [makeAd({ status: params.action === 'pause' ? 'paused' : 'running' })];
      return [200, ads[0]];
    });
    const { user } = renderApp('/business');

    await user.click(await screen.findByRole('button', { name: 'Pause' }));
    expect(await screen.findByText('Paused')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resume' }));
    expect(await screen.findByText('Running')).toBeInTheDocument();
  });

  it('shows the new status when an admin was faster', async () => {
    ads = [makeAd()];
    mockApi('PATCH', '/company/promotions/1', () => {
      ads = [makeAd({ status: 'rejected', review_note: 'The link is broken.' })];
      return [400, { error: 'Only an ad that is running can do that.' }];
    });
    const { user } = renderApp('/business');
    await user.click(await screen.findByRole('button', { name: 'Pause' }));

    expect(await screen.findByText(/The link is broken./)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument();
  });

  it('asks before deleting', async () => {
    ads = [makeAd()];
    mockApi('DELETE', '/company/promotions/1', () => {
      ads = [];
      return [204, null];
    });
    const { user } = renderApp('/business');
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete this ad?' }));
    expect(sent('DELETE', '/company/promotions/1')).toHaveLength(0);
    await user.click(dialog.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No ads yet')).toBeInTheDocument();
  });
});

describe('web addresses', () => {
  it('accepts websites only', () => {
    expect(toWebUrl(' example.com/a ')).toBe('https://example.com/a');
    expect(toWebUrl('http://example.com')).toBe('http://example.com');
    for (const bad of [
      '',
      'hello',
      'mailto:a@example.com',
      'javascript:alert(1)',
      'https://bank.com@evil.com',
    ]) {
      expect(toWebUrl(bad)).toBeNull();
    }
    expect(getDomain('https://www.example.com/a')).toBe('example.com');
  });
});
