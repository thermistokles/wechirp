import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makePost, postPage, users } from '../../test/data';
import { mockApi, requests } from '../../test/fakeApi';
import { alice, logIn, renderApp } from '../../test/render';

const lens = {
  id: 7,
  username: 'lens',
  email: 'hello@fieldlens.example',
  account_type: 'advertiser',
};
const company = { id: 1, name: 'Fieldlens', company_type: 'science' };

const mockCompany = () => {
  mockApi('GET', '/company/', () => [200, company]);
  mockApi('GET', '/company/promotions', () => [200, []]);
  mockApi('GET', '/company/results', () => [200, { days: [], promotions: [] }]);
};

async function chooseType(user, label) {
  await user.click(screen.getByRole('combobox', { name: /What is your company about/ }));
  await user.click(await screen.findByRole('option', { name: label }));
}

describe('company sign-up', () => {
  it('creates the account, logs in and opens the portal', async () => {
    mockApi('POST', '/company/register/', () => [201, { username: 'lens', email: lens.email }]);
    mockApi('POST', '/token/', () => [200, { access: 'a', refresh: 'r', user: lens }]);
    mockCompany();
    const { user, router } = renderApp('/register');

    await user.click(await screen.findByRole('link', { name: 'Create a company account' }));
    await user.type(await screen.findByLabelText(/Company name/), 'Fieldlens');
    await chooseType(user, 'Science');
    await user.type(screen.getByLabelText(/Username/), 'lens');
    await user.type(screen.getByLabelText(/Email address/), lens.email);
    await user.type(screen.getByLabelText(/^Password/), 'long-enough-1');
    await user.type(screen.getByLabelText(/Confirm password/), 'long-enough-1');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('No ads yet')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/business');
    expect(requests[0].body).toEqual({
      username: 'lens',
      email: lens.email,
      password: 'long-enough-1',
      company_name: 'Fieldlens',
      company_type: 'science',
    });
  });

  it('checks the fields before sending anything', async () => {
    const { user } = renderApp('/business/register');

    await user.click(await screen.findByRole('button', { name: 'Sign up' }));

    expect(screen.getByText('Enter your company name')).toBeInTheDocument();
    expect(screen.getByText('Choose what your company is about')).toBeInTheDocument();
    expect(requests).toHaveLength(0);

    await chooseType(user, 'Cars');
    expect(screen.queryByText('Choose what your company is about')).not.toBeInTheDocument();
  });
});

describe('who can open what', () => {
  it('keeps advertisers in the portal, without loading the feed', async () => {
    logIn(lens);
    mockCompany();
    const { router } = renderApp('/dashboard');

    expect(await screen.findByText('No ads yet')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/business');
    expect(requests.every((r) => r.path.startsWith('/company/'))).toBe(true);
  });

  // alice's stored session has no account type, like those from before there were types
  it('keeps members out of the portal', async () => {
    logIn(alice);
    mockApi('GET', '/recommendations/posts', () => [
      200,
      postPage([makePost({ content: '<p>First post</p>' })]),
    ]);
    mockApi('GET', '/recommendations/users', () => [200, []]);
    mockApi('GET', '/users', () => [200, users()]);
    const { router } = renderApp('/business/company');

    expect(await screen.findByText('First post')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(requests.some((r) => r.path === '/company/')).toBe(false);
  });

  it('sends visitors to the login page', async () => {
    const { router } = renderApp('/business');
    expect(await screen.findByRole('heading', { name: 'Sign in to WeChirp' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });
});

describe('company page', () => {
  it('saves changes, and shows the new name in the menu', async () => {
    logIn(lens);
    mockCompany();
    mockApi('PATCH', '/company/', (request) => [200, { ...company, ...request.body }]);
    const { user } = renderApp('/business/company');

    const name = await screen.findByLabelText(/Company name/);
    expect(name).toHaveValue('Fieldlens');
    const form = within(name.closest('form'));
    expect(form.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.clear(name);
    expect(form.getByText('Enter your company name')).toBeInTheDocument();
    await user.type(name, 'Lens & Co');
    await chooseType(user, 'Nature');
    await user.click(form.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Your company has been saved.')).toBeInTheDocument();
    expect(requests.at(-1).body).toEqual({ name: 'Lens & Co', company_type: 'nature' });
    expect(screen.getAllByText('Lens & Co').length).toBeGreaterThan(0);
  });
});
