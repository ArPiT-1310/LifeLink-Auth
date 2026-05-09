# LifeLink - Auth & User Classification Module

**Golden Hour, Powered by AI.**

LifeLink-Auth is a high-performance, modular authentication and onboarding system built for the LifeLink emergency response platform. It handles separate onboarding journeys for regular users and verified medical professionals using a premium dark-mode interface.

## 🚀 Features

- **Multi-Role Authentication:** Separate flows for Users and Medical Professionals.
- **Verified Onboarding:** A mandatory 3-step verification process for medical staff (Account -> Credentials -> ID Upload).
- **Premium Design:** Dark mode aesthetics with glassmorphism, smooth animations, and optimized typography.
- **Supabase Integrated:** Real-time auth, database storage for profiles, and storage bucket integration for medical IDs.
- **Modular & Pluggable:** Built to be easily imported into the main LifeLink app.

## 🛠 Tech Stack

- **Framework:** React Native + Expo (TypeScript)
- **Backend:** Supabase (Auth, DB, Storage)
- **Styling:** Vanilla StyleSheet with a custom Design System
- **Navigation:** React Navigation (Native Stack)

## 📦 Getting Started

### 1. Installation
Navigate to the project directory and install dependencies:

```bash
cd LifeLink-Auth
npm install
```

### 2. Environment Setup
Create a `.env` file in the root directory (already provided as a template) and add your Supabase credentials:

```text
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup (Supabase)
Run the following SQL in your Supabase SQL Editor to create the necessary table and security policies:

```sql
create table users (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  phone text,
  role text check (role in ('user', 'medical_professional')),
  is_verified_medical boolean default false,
  onboarding_complete boolean default false,
  professional_type text,
  experience_years int,
  registration_number text,
  certificate_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table users enable row level security;

-- Policies
create policy "Users can view own profile" on users for select using (auth.uid() = id);
create policy "Users can update own profile" on users for update using (auth.uid() = id);
create policy "Users can insert own profile" on users for insert with check (auth.uid() = id);
```

### 4. Storage Setup
In the Supabase Dashboard, create a **Public Bucket** named `certificates` to store medical ID uploads.

## 🏃 Running the App

Start the development server:

```bash
npx expo start
```

- Press **`w`** to open in the web browser.
- Scan the QR code with the **Expo Go** app (iOS/Android) to test on a physical device.

## 🔗 Integration Guide

To integrate this module into the main LifeLink project:

1. **Copy `src/`:** Copy the `src` folder into your main project's root.
2. **Setup Provider:** Wrap your root `App.tsx` with the `AuthProvider`.
3. **Use Navigator:** Use the `AuthNavigator` to handle conditional routing based on `isAuthenticated`.

```tsx
import { AuthProvider, useAuth } from './src/context/AuthContext';
import AuthNavigator from './src/navigation/AuthNavigator';

export default function App() {
  return (
    <AuthProvider>
      <AuthNavigator />
    </AuthProvider>
  );
}
```

## 🎨 Design System
The design system is centralized in `src/constants/theme.ts`. It uses:
- **Primary:** `#E63946` (Emergency Red)
- **Background:** `#0A0E1A` (Deep Navy)
- **Card/Surface:** `#111827` (Charcoal)

---
Developed as part of the LifeLink Platform.
