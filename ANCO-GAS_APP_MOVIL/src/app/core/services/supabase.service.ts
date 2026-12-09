import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

export const supabase = createClient(
  environment.supabaseUrl,
  environment.supabaseKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    },

    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  }
);