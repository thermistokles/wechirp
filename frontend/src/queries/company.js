import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getCompany, registerCompany, updateCompany } from '../api/company';
import { useAuth } from '../auth/useAuth';

// These forms show their errors themselves, so no snackbar
const meta = { inlineError: true };

export const companyKey = ['company'];

// Also used by the route loaders, to start loading while the page's code downloads
export const companyQuery = { queryKey: companyKey, queryFn: getCompany };

export const useCompany = () => useQuery(companyQuery);

// Variables: { companyName, companyType, username, email, password }
export function useRegisterCompany() {
  const { login } = useAuth();
  return useMutation({
    meta,
    mutationFn: async ({ companyName, companyType, username, email, password }) => {
      await registerCompany({
        username,
        email,
        password,
        company_name: companyName,
        company_type: companyType,
      });
      // Registering returns no tokens, so log in with the same details
      await login({ username, password });
    },
  });
}

// Variables: { name, company_type }
export function useUpdateCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    meta,
    mutationFn: updateCompany,
    onSuccess: (company) => queryClient.setQueryData(companyKey, company),
  });
}
