import { useQuery } from '@tanstack/react-query';
import { fetchHealthStatus } from '../services/healthService';

export const useHealthCheck = () => {
  return useQuery({
    queryKey: ['admin-health'],
    queryFn: fetchHealthStatus,
    retry: 1,
    refetchOnWindowFocus: false,
  });
};
