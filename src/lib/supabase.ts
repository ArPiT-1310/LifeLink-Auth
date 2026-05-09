// ============================================================
// supabase.ts - Real Supabase Integration
// This file now uses the official @supabase/supabase-js client.
// ============================================================

import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoginData, MedicalSignupData, UserProfile, UserSignupData } from '../types/auth.types';

// --------------- CONFIGURATION ---------------
// Expo automatically loads variables prefixed with EXPO_PUBLIC_ from the .env file
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn('Supabase credentials missing! Check your .env file.');
}

// --------------- INITIALIZATION ---------------
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Test Connection
export const testConnection = async () => {
  try {
    const { data, error } = await supabase.from('users').select('id').limit(1);
    if (error) {
      console.error('❌ Supabase Connection Error:', error.message);
      return false;
    }
    console.log('✅ Supabase Connected Successfully!');
    return true;
  } catch (err) {
    console.error('❌ Supabase Network Error:', err);
    return false;
  }
};

// Auto-run test on startup
testConnection();

console.log('SUPABASE URL:', SUPABASE_URL);
console.log('SUPABASE KEY:', SUPABASE_ANON_KEY);

// --------------- AUTH & DB FUNCTIONS ---------------

/** Retrieves current local profile from AsyncStorage (cache) */
export const getSession = async (): Promise<UserProfile | null> => {
  try {
    const raw = await AsyncStorage.getItem('@lifelink_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** Clears session from storage */
export const clearSession = async () => {
  await AsyncStorage.removeItem('@lifelink_user');
  await supabase.auth.signOut();
};

/**
 * Sign up a regular user.
 * Flow: Auth Sign Up -> Insert Profile into 'users' table
 */
export const signUpUser = async (
  data: UserSignupData
): Promise<{ user: UserProfile | null; error: string | null }> => {
  try {
    // 1. Auth Sign Up
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Sign up failed');

    // 2. Create User Profile in DB
    const profile: UserProfile = {
      id: authData.user.id,
      email: data.email,
      phone: data.phone,
      full_name: data.full_name,
      role: 'user',
      is_verified_medical: false,
      onboarding_complete: true,
    };

    const { error: dbError } = await supabase.from('users').insert(profile);
    if (dbError) throw dbError;

    await AsyncStorage.setItem('@lifelink_user', JSON.stringify(profile));
    return { user: profile, error: null };
  } catch (err: any) {
    return { user: null, error: err.message };
  }
};

/**
 * Sign up a medical professional.
 * Flow: Auth Sign Up -> Insert Profile with onboarding_complete: false
 */
export const signUpMedical = async (
  data: MedicalSignupData
): Promise<{ user: UserProfile | null; error: string | null }> => {
  try {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Sign up failed');

    const profile: UserProfile = {
      id: authData.user.id,
      email: data.email,
      phone: data.phone,
      full_name: data.full_name,
      role: 'medical_professional',
      is_verified_medical: false,
      onboarding_complete: false,
    };

    const { error: dbError } = await supabase.from('users').insert(profile);
    if (dbError) throw dbError;

    await AsyncStorage.setItem('@lifelink_user', JSON.stringify(profile));
    return { user: profile, error: null };
  } catch (err: any) {
    return { user: null, error: err.message };
  }
};

/**
 * Log in any user.
 * Flow: Auth Sign In -> Fetch Profile from 'users' table
 */
export const login = async (
  data: LoginData
): Promise<{ user: UserProfile | null; error: string | null }> => {
  try {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (authError) throw authError;

    const { data: profile, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user?.id)
      .single();

    if (dbError) throw dbError;

    await AsyncStorage.setItem('@lifelink_user', JSON.stringify(profile));
    return { user: profile, error: null };
  } catch (err: any) {
    return { user: null, error: err.message };
  }
};

/**
 * Update medical professional details.
 */
export const updateMedicalProfile = async (
  userId: string,
  data: Partial<UserProfile>
): Promise<{ error: string | null }> => {
  try {
    const { error } = await supabase
      .from('users')
      .update({ ...data, onboarding_complete: true })
      .eq('id', userId);

    if (error) throw error;

    // Update local cache
    const existing = await getSession();
    if (existing) {
      await AsyncStorage.setItem(
        '@lifelink_user',
        JSON.stringify({ ...existing, ...data, onboarding_complete: true })
      );
    }
    return { error: null };
  } catch (err: any) {
    return { error: err.message };
  }
};

/**
 * Upload certificate to Supabase Storage.
 */
export const uploadCertificate = async (
  userId: string,
  fileUri: string,
  fileName: string
): Promise<{ url: string | null; error: string | null }> => {
  try {
    // 1. Prepare file for upload (converting URI to Blob for web/native compatibility)
    const response = await fetch(fileUri);
    const blob = await response.blob();
    const filePath = `${userId}/${fileName}`;

    // 2. Upload to 'certificates' bucket
    const { data, error: uploadError } = await supabase.storage
      .from('certificates')
      .upload(filePath, blob, { upsert: true });

    if (uploadError) throw uploadError;

    // 3. Get Public URL
    const { data: urlData } = supabase.storage
      .from('certificates')
      .getPublicUrl(filePath);

    const publicUrl = urlData.publicUrl;

    // 4. Update user profile in DB with the URL
    const { error: dbError } = await supabase
      .from('users')
      .update({ certificate_url: publicUrl })
      .eq('id', userId);

    if (dbError) throw dbError;

    return { url: publicUrl, error: null };
  } catch (err: any) {
    return { url: null, error: err.message };
  }
};
