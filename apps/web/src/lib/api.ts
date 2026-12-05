import axios from 'axios';
import { supabase } from '../features/auth/auth';
const api = axios.create({ baseURL: import.meta.env.VITE_BASE_URL || 'http://localhost:8787' });
api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) config.headers.Authorization = `Bearer ${session.access_token}`;
  return config;
});
export default api;
