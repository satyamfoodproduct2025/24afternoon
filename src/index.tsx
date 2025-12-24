import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serveStatic } from 'hono/cloudflare-workers';
import { createClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';

type Bindings = {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  OWNER_PASSWORD: string;
};

const app = new Hono<{ Bindings: Bindings }>();

// Enable CORS
app.use('/api/*', cors());

// Serve static files
app.use('/static/*', serveStatic({ root: './public' }));

// Helper function to get Supabase client
function getSupabase(c: any) {
  return createClient(
    c.env.SUPABASE_URL,
    c.env.SUPABASE_ANON_KEY
  );
}

// Helper: Calculate Haversine distance
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// =============== AUTHENTICATION ROUTES ===============
app.post('/api/auth/login', async (c) => {
  const supabase = getSupabase(c);
  const { mobile, password, type } = await c.req.json();

  if (type === 'owner') {
    const correctPassword = c.env.OWNER_PASSWORD || 'Avinash';
    if (mobile === '6201530654' && password === correctPassword) {
      return c.json({ success: true, type: 'owner' });
    }
  } else if (type === 'student') {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('user_name', mobile)
      .eq('password', password)
      .single();

    if (data && !error) {
      return c.json({ success: true, type: 'student', student: data });
    }
  }

  return c.json({ success: false, message: 'Invalid credentials' }, 401);
});

// =============== STUDENT ROUTES ===============
app.get('/api/students', async (c) => {
  const supabase = getSupabase(c);
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .order('id', { ascending: true });

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.post('/api/students', async (c) => {
  const supabase = getSupabase(c);
  const student = await c.req.json();
  
  // Generate password
  const namePart = student.full_name.trim().toUpperCase().replace(/[^A-Z\s]/g, '').slice(0, 4).replace(/\s/g, '');
  const mobilePart = student.mobile_number.slice(-4);
  student.password = namePart + mobilePart;
  student.user_name = student.mobile_number;

  const { data, error } = await supabase
    .from('students')
    .insert(student)
    .select()
    .single();

  if (error) return c.json({ error: error.message }, 500);

  // Create corresponding WOW record
  await supabase.from('wow_seat_records').insert({
    mobile: student.mobile_number,
    seat_no: '',
    batch_string: 'N/A',
    shifts: 0,
    payment: 0,
    custom_rate: 0,
    fixed_total_payment: 0
  });

  return c.json(data);
});

app.put('/api/students/:mobile', async (c) => {
  const supabase = getSupabase(c);
  const mobile = c.req.param('mobile');
  const updates = await c.req.json();
  
  // Generate new password if name/mobile changed
  if (updates.full_name || updates.mobile_number) {
    const namePart = (updates.full_name || '').trim().toUpperCase().replace(/[^A-Z\s]/g, '').slice(0, 4).replace(/\s/g, '');
    const mobilePart = (updates.mobile_number || mobile).slice(-4);
    updates.password = namePart + mobilePart;
    updates.user_name = updates.mobile_number || mobile;
  }

  const { data, error } = await supabase
    .from('students')
    .update(updates)
    .eq('mobile_number', mobile)
    .select()
    .single();

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.delete('/api/students/:mobile', async (c) => {
  const supabase = getSupabase(c);
  const mobile = c.req.param('mobile');
  const { password } = await c.req.json();

  if (password !== c.env.OWNER_PASSWORD) {
    return c.json({ error: 'Invalid password' }, 403);
  }

  // Soft delete - just clear the fields
  const { data, error } = await supabase
    .from('students')
    .update({
      full_name: null,
      father_name: null,
      address: null,
      user_name: null,
      password: null
    })
    .eq('mobile_number', mobile)
    .select()
    .single();

  if (error) return c.json({ error: error.message }, 500);
  return c.json({ success: true });
});

// =============== WOW ROUTES ===============
app.get('/api/wow', async (c) => {
  const supabase = getSupabase(c);
  const { data, error } = await supabase
    .from('wow_seat_records')
    .select('*');

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.put('/api/wow/:mobile', async (c) => {
  const supabase = getSupabase(c);
  const mobile = c.req.param('mobile');
  const updates = await c.req.json();

  const { data, error } = await supabase
    .from('wow_seat_records')
    .update(updates)
    .eq('mobile', mobile)
    .select()
    .single();

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

// =============== BOOKING ROUTES ===============
app.get('/api/bookings', async (c) => {
  const supabase = getSupabase(c);
  const { data, error } = await supabase
    .from('bookings')
    .select('*');

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.post('/api/bookings', async (c) => {
  const supabase = getSupabase(c);
  const booking = await c.req.json();

  const { data, error } = await supabase
    .from('bookings')
    .insert(booking)
    .select()
    .single();

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.delete('/api/bookings/:seat/:shift', async (c) => {
  const supabase = getSupabase(c);
  const seat = parseInt(c.req.param('seat'));
  const shift = parseInt(c.req.param('shift'));

  const { error } = await supabase
    .from('bookings')
    .delete()
    .eq('seat', seat)
    .eq('shift', shift);

  if (error) return c.json({ error: error.message }, 500);
  return c.json({ success: true });
});

// =============== PAYMENT ROUTES ===============
app.get('/api/payments', async (c) => {
  const supabase = getSupabase(c);
  const { data, error } = await supabase
    .from('payment_records')
    .select('*');

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.post('/api/payments', async (c) => {
  const supabase = getSupabase(c);
  const payment = await c.req.json();

  // Check password
  if (payment.password !== c.env.OWNER_PASSWORD) {
    return c.json({ error: 'Invalid password' }, 403);
  }
  delete payment.password;

  // Check if payment exists
  const { data: existing } = await supabase
    .from('payment_records')
    .select('*')
    .eq('mobile', payment.mobile)
    .eq('year', payment.year)
    .eq('month', payment.month)
    .single();

  if (existing) {
    // Update existing
    const { data, error } = await supabase
      .from('payment_records')
      .update(payment)
      .eq('mobile', payment.mobile)
      .eq('year', payment.year)
      .eq('month', payment.month)
      .select()
      .single();

    if (error) return c.json({ error: error.message }, 500);
    return c.json(data);
  } else {
    // Insert new
    const { data, error } = await supabase
      .from('payment_records')
      .insert(payment)
      .select()
      .single();

    if (error) return c.json({ error: error.message }, 500);
    return c.json(data);
  }
});

// =============== ATTENDANCE ROUTES ===============
app.get('/api/attendance', async (c) => {
  const supabase = getSupabase(c);
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .order('date', { ascending: false });

  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.post('/api/attendance/mark', async (c) => {
  const supabase = getSupabase(c);
  const { mobile, lat, lng, qrCode } = await c.req.json();

  // Get library settings
  const { data: settings } = await supabase
    .from('library_settings')
    .select('*');

  const settingsMap: any = {};
  settings?.forEach((s: any) => {
    settingsMap[s.setting_key] = s.setting_value;
  });

  // Check if location is set
  if (settingsMap['location_set'] !== 'true') {
    return c.json({ error: 'Library location not set by owner' }, 400);
  }

  // Validate GPS location
  const libraryLat = parseFloat(settingsMap['gps_latitude']);
  const libraryLng = parseFloat(settingsMap['gps_longitude']);
  const range = parseFloat(settingsMap['gps_range']);

  const distance = haversineDistance(libraryLat, libraryLng, lat, lng);

  if (distance > range) {
    return c.json({ 
      error: `You are ${distance.toFixed(2)}m away. Must be within ${range}m.`,
      distance: distance.toFixed(2)
    }, 400);
  }

  // Validate QR code
  if (qrCode !== settingsMap['qr_code']) {
    return c.json({ error: 'Invalid QR Code' }, 400);
  }

  // Mark attendance
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

  // Check if attendance exists for today
  const { data: existing } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('mobile', mobile)
    .eq('date', today)
    .single();

  if (existing) {
    // Add new time entry
    const times = existing.times || [];
    times.push({ in: timeString, out: '' });

    const { data, error } = await supabase
      .from('attendance_records')
      .update({ times })
      .eq('mobile', mobile)
      .eq('date', today)
      .select()
      .single();

    if (error) return c.json({ error: error.message }, 500);
    return c.json({ success: true, time: timeString, distance: distance.toFixed(2) });
  } else {
    // Create new attendance record
    const { data, error } = await supabase
      .from('attendance_records')
      .insert({
        mobile,
        date: today,
        times: [{ in: timeString, out: '' }]
      })
      .select()
      .single();

    if (error) return c.json({ error: error.message }, 500);
    return c.json({ success: true, time: timeString, distance: distance.toFixed(2) });
  }
});

// =============== LIBRARY SETTINGS ROUTES ===============
app.get('/api/settings', async (c) => {
  const supabase = getSupabase(c);
  const { data, error } = await supabase
    .from('library_settings')
    .select('*');

  if (error) return c.json({ error: error.message }, 500);
  
  const settingsMap: any = {};
  data?.forEach((s: any) => {
    settingsMap[s.setting_key] = s.setting_value;
  });
  
  return c.json(settingsMap);
});

app.post('/api/settings/location', async (c) => {
  const supabase = getSupabase(c);
  const { lat, lng, password } = await c.req.json();

  // Check password for changing existing location
  const { data: locationSet } = await supabase
    .from('library_settings')
    .select('setting_value')
    .eq('setting_key', 'location_set')
    .single();

  if (locationSet?.setting_value === 'true' && password !== c.env.OWNER_PASSWORD) {
    return c.json({ error: 'Password required to change location' }, 403);
  }

  // Update location settings
  await supabase
    .from('library_settings')
    .update({ setting_value: lat.toString() })
    .eq('setting_key', 'gps_latitude');

  await supabase
    .from('library_settings')
    .update({ setting_value: lng.toString() })
    .eq('setting_key', 'gps_longitude');

  await supabase
    .from('library_settings')
    .update({ setting_value: 'true' })
    .eq('setting_key', 'location_set');

  return c.json({ success: true, lat, lng });
});

app.get('/api/qrcode', async (c) => {
  const supabase = getSupabase(c);
  
  const { data } = await supabase
    .from('library_settings')
    .select('setting_value')
    .eq('setting_key', 'qr_code')
    .single();

  const qrText = data?.setting_value || 'LibraryWorkAutomate_StaticQR_v1';
  
  try {
    const qrDataURL = await QRCode.toDataURL(qrText, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    return c.json({ qrCode: qrDataURL, qrText });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Default route - Serve HTML
app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="hi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Library Work Automate - Dashboard</title>
    <link rel="stylesheet" href="/static/styles.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
</head>
<body>
    <div id="root">
        <div class="loading">Loading Library System...</div>
    </div>
    <script src="/static/app.js"></script>
</body>
</html>`);
});

export default app;
