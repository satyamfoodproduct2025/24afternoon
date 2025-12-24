# Library Work Automate

## Project Overview
- **Name**: Library Work Automate
- **Goal**: Complete library management system with real GPS-based attendance, QR code scanning, student management, and payment tracking
- **Features**: 
  - Real GPS location tracking (20m range validation)
  - QR code generation and scanning for attendance
  - Student management with auto-generated passwords
  - Attendance tracking with geolocation verification
  - Payment records management
  - Seat booking system
  - Owner and Student dashboards

## Technology Stack
- **Frontend**: Vanilla JavaScript with modern ES6+
- **Backend**: Hono framework on Cloudflare Pages
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Cloudflare Pages
- **Styling**: Custom CSS with responsive design

## Database Configuration

### Supabase Setup
1. **Project URL**: `https://ytsdcglnbxpybdfnucjn.supabase.co`
2. **Anon Key**: Already configured in `.dev.vars`

### Database Tables
Run the SQL provided in the project documentation to create:
- `students` - Student information and credentials
- `wow_seat_records` - Seat allocation and shift data
- `bookings` - Seat and shift bookings
- `payment_records` - Payment history
- `attendance_records` - Attendance logs with GPS verification
- `library_settings` - QR code and GPS location settings

## Local Development

### Prerequisites
- Node.js 18+ installed
- npm package manager
- Access to GPS/location services

### Setup Steps

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment** (already done in `.dev.vars`):
   ```
   SUPABASE_URL=https://ytsdcglnbxpybdfnucjn.supabase.co
   SUPABASE_ANON_KEY=<your-anon-key>
   OWNER_PASSWORD=Avinash
   ```

3. **Build the project**:
   ```bash
   npm run build
   ```

4. **Start development server with PM2**:
   ```bash
   fuser -k 3000/tcp 2>/dev/null || true
   pm2 start ecosystem.config.cjs
   ```

5. **Test the application**:
   ```bash
   curl http://localhost:3000
   ```

6. **View logs**:
   ```bash
   pm2 logs webapp --nostream
   ```

## Features Implemented

### ✅ Authentication
- Owner login (Mobile: 6201530654, Password: Avinash)
- Student login with auto-generated passwords

### ✅ GPS Location System
- Real-time location capture using browser Geolocation API
- 20-meter range validation
- Location saved to Supabase
- Password protection for location changes

### ✅ QR Code System
- Dynamic QR code generation
- QR code display for printing
- QR code validation during attendance

### ✅ Attendance Marking
1. Student clicks "Mark Attendance"
2. System captures GPS location automatically
3. System validates distance (must be within 20m)
4. Student scans/enters QR code
5. Attendance recorded with timestamp

### ✅ Student Management
- Add new students
- Auto-generate passwords (First 4 letters + last 4 digits of mobile)
- Update student details
- Soft delete (preserves index)

## User Guide

### For Library Owner

1. **First Time Setup**:
   - Login with owner credentials (6201530654 / Avinash)
   - Go to "QR & Location Setup"
   - Click "Set GPS Location" to capture current library location
   - Click "Generate & Show QR Code" to create attendance QR
   - Print/display the QR code at library entrance

2. **Changing Location**:
   - Navigate to Settings
   - Click "Set GPS Location"
   - Enter owner password when prompted
   - Location will be updated in Supabase

### For Students

1. **Login**:
   - Use your mobile number as username
   - Use the password provided by library owner
   - Password format: FIRST4LETTERS + LAST4DIGITS
   - Example: "AVIN0654" for "Avinash Kumar" with mobile ending in 0654

2. **Mark Attendance**:
   - Click "Mark Attendance"
   - Allow GPS location access when browser asks
   - System will verify you're within 20m of library
   - Enter the QR code displayed at library
   - Attendance will be marked successfully

## Deployment

### To Cloudflare Pages

1. **Build the project**:
   ```bash
   npm run build
   ```

2. **Set up Cloudflare secrets**:
   ```bash
   npx wrangler pages secret put SUPABASE_URL
   npx wrangler pages secret put SUPABASE_ANON_KEY
   npx wrangler pages secret put OWNER_PASSWORD
   ```

3. **Deploy**:
   ```bash
   npm run deploy:prod
   ```

## URLs
- **Local Development**: http://localhost:3000
- **Production** (after deployment): https://webapp.pages.dev

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login for owner/student

### Students
- `GET /api/students` - Get all students
- `POST /api/students` - Add new student
- `PUT /api/students/:mobile` - Update student
- `DELETE /api/students/:mobile` - Remove student

### Settings
- `GET /api/settings` - Get library settings
- `POST /api/settings/location` - Set GPS location
- `GET /api/qrcode` - Generate QR code

### Attendance
- `GET /api/attendance` - Get all attendance records
- `POST /api/attendance/mark` - Mark attendance (with GPS + QR validation)

## Security Features
- Password-protected location changes
- GPS distance validation (20m range)
- QR code verification
- Secure Supabase connection
- Environment variables for sensitive data

## Responsive Design
- ✅ Mobile optimized (automatic size adjustment)
- ✅ Tablet support
- ✅ Desktop support
- ✅ Touch-friendly buttons
- ✅ 2-column grid on mobile for better usability

## Credits
Developed with Hono framework, Supabase database, and Cloudflare Pages deployment platform.

## License
MIT
