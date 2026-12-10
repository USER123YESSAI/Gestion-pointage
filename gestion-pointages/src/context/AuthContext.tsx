/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import type { User } from '../types/graphql';
import { apolloClient } from '../lib/apollo';

const ME_QUERY = gql`
  query Me {
    me {
      id
      name
      email
      role
      professeur_id
      professeur {
        id
        matricule
        prenom
        nom
        statut
      }
    }
  }
`;

const LOGIN_MUTATION = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        name
        email
        role
        professeur_id
        professeur {
          id
          matricule
          prenom
          nom
          statut
        }
      }
    }
  }
`;

const LOGOUT_MUTATION = gql`
  mutation Logout {
    logout
  }
`;

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('isi_auth_token'));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('isi_auth_user');
    return saved ? (JSON.parse(saved) as User) : null;
  });

  const { data, loading: meLoading, error } = useQuery<{ me: User | null }>(ME_QUERY, {
    skip: !token,
  });

  const [loginMutation] = useMutation<{ login: { token: string; user: User } }>(LOGIN_MUTATION);
  const [logoutMutation] = useMutation(LOGOUT_MUTATION);

  const effectiveUser = error ? null : (data?.me ?? user);
  const effectiveToken = error ? null : token;

  const login = async (email: string, password: string) => {
    const res = await loginMutation({ variables: { email, password } });
    const payload = res.data?.login;
    if (!payload) {
      throw new Error('Réponse de connexion invalide.');
    }
    localStorage.setItem('isi_auth_token', payload.token);
    localStorage.setItem('isi_auth_user', JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
    await apolloClient.resetStore();
  };

  const logout = async () => {
    try {
      await logoutMutation();
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('isi_auth_token');
    localStorage.removeItem('isi_auth_user');
    setToken(null);
    setUser(null);
    await apolloClient.clearStore();
  };

  return (
    <AuthContext.Provider value={{ user: effectiveUser, token: effectiveToken, loading: Boolean(effectiveToken && meLoading && !effectiveUser), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
