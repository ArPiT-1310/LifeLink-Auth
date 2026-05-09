// ============================================================
// AuthContext.tsx - Global Authentication State
//
// This is the PRIMARY INTEGRATION POINT for the whole project.
// Wrap <AuthNavigator /> with <AuthProvider> in the main App.tsx.
// Any screen in the project can call `useAuth()` to get the
// current user and call auth functions.
// ============================================================

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearSession,
  getSession,
  login as realLogin,
  signUpMedical as realSignUpMedical,
  signUpUser as realSignUpUser,
  updateMedicalProfile as realUpdateMedicalProfile,
  uploadCertificate as realUploadCertificate,
} from '../lib/supabase';
import {
  AuthContextType,
  LoginData,
  MedicalSignupData,
  UserProfile,
  UserSignupData,
} from '../types/auth.types';

// ── Context ──────────────────────────────────────────────────
const AuthContext = createContext<AuthContextType | null>(null);

// ── Provider ─────────────────────────────────────────────────
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session on app start
  useEffect(() => {
    (async () => {
      const session = await getSession();
      if (session) setUser(session);
      setIsLoading(false);
    })();
  }, []);

  const signUpUser = useCallback(async (data: UserSignupData) => {
    setIsLoading(true);
    const { user: newUser, error } = await realSignUpUser(data);
    if (newUser) setUser(newUser);
    setIsLoading(false);
    return { error };
  }, []);

  const signUpMedical = useCallback(async (data: MedicalSignupData) => {
    setIsLoading(true);
    const { user: newUser, error } = await realSignUpMedical(data);
    if (newUser) setUser(newUser);
    setIsLoading(false);
    return { error };
  }, []);

  const login = useCallback(async (data: LoginData) => {
    setIsLoading(true);
    const { user: loggedIn, error } = await realLogin(data);
    if (loggedIn) setUser(loggedIn);
    setIsLoading(false);
    return { error };
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    await clearSession();
    setUser(null);
    setIsLoading(false);
  }, []);

  const updateMedicalProfile = useCallback(
    async (data: Omit<MedicalSignupData, 'email' | 'password' | 'full_name' | 'phone'>) => {
      if (!user) return { error: 'Not authenticated' };
      setIsLoading(true);
      const { error } = await realUpdateMedicalProfile(user.id, {
        ...data,
        onboarding_complete: true,
      });
      if (!error) {
        setUser(prev =>
          prev ? { ...prev, ...data, onboarding_complete: true } : prev
        );
      }
      setIsLoading(false);
      return { error };
    },
    [user]
  );

  const uploadCertificate = useCallback(
    async (fileUri: string, fileName: string) => {
      if (!user) return { url: null, error: 'Not authenticated' };
      const { url, error } = await realUploadCertificate(user.id, fileUri, fileName);
      if (url) {
        // The URL is already updated in the DB inside realUploadCertificate
        setUser(prev => (prev ? { ...prev, certificate_url: url } : prev));
      }
      return { url, error };
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        signUpUser,
        signUpMedical,
        login,
        logout,
        updateMedicalProfile,
        uploadCertificate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ── Hook ─────────────────────────────────────────────────────
/**
 * useAuth() — call this from ANY screen to access:
 * - user: the current logged-in user profile
 * - isAuthenticated: boolean
 * - signUpUser / signUpMedical / login / logout
 * - updateMedicalProfile / uploadCertificate
 */
export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
};
