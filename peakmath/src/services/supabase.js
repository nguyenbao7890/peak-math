import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://aupmlvyoycivexczktcs.supabase.co'
const supabaseAnonKey = 'sb_publishable_VrGEo489ek8ORm8x7uBM6g_aDWUQ_KG'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)