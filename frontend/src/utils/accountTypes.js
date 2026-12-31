export const MEMBER = 'user';
export const ADVERTISER = 'advertiser';

// Sessions from before there were account types don't have one: those are all members
export const getAccountType = (user) => user?.account_type ?? MEMBER;

// Where each type of account starts
export const homePath = (user) =>
  getAccountType(user) === ADVERTISER ? '/business' : '/dashboard';
