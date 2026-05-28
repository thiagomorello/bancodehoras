import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && onUnauthorized) onUnauthorized();
    return Promise.reject(err);
  }
);

export type User = {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'COLLABORATOR';
  active?: boolean;
};

export type Client = {
  id: string;
  name: string;
  active: boolean;
};

export type EntryStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type EntryType = 'REGULAR' | 'ADJUSTMENT';

export type HourEntry = {
  id: string;
  userId: string;
  clientId: string | null;
  date: string;
  startTime: string | null;
  endTime: string | null;
  hours: number;
  description: string | null;
  type: EntryType;
  status: EntryStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; name: string; email?: string };
  client?: { id: string; name: string } | null;
  reviewedBy?: { id: string; name: string } | null;
};
