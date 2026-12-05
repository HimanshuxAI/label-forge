import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { UserResponse, Token } from '@/types'
import { api } from '@/lib/api'
import { ReactNode } from 'react'

interface AuthState {
  user: UserResponse | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, fullName?: string) => Promise<void>
  logout: () => void
  fetchMe: () => Promise<void>
  setLoading: (loading: boolean) => void
}

const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      loading: true,

      login: async (email, password) => {
        const res = await api.post<Token>('/auth/login', { email, password })
        const { access_token } = res.data
        api.defaults.headers.common.Authorization = `Bearer ${access_token}`
        set({ token: access_token })
        await get().fetchMe()
      },

      register: async (email, password, fullName) => {
        await api.post<UserResponse>('/auth/register', { email, password, full_name: fullName })
        await get().login(email, password)
      },

      logout: () => {
        delete api.defaults.headers.common.Authorization
        set({ user: null, token: null })
      },

      fetchMe: async () => {
        const token = get().token
        if (!token) {
          set({ loading: false })
          return
        }
        try {
          api.defaults.headers.common.Authorization = `Bearer ${token}`
          const res = await api.get<UserResponse>('/auth/me')
          set({ user: res.data, loading: false })
        } catch {
          delete api.defaults.headers.common.Authorization
          set({ user: null, token: null, loading: false })
        }
      },

      setLoading: (loading: boolean) => set({ loading }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ token: state.token }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          api.defaults.headers.common.Authorization = `Bearer ${state.token}`
          state.fetchMe()
        } else {
          state?.setLoading?.(false)
        }
      },
    }
  )
)

export const useAuth = () => useAuthStore()
export { useAuthStore }

// Provider component
interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  return <>{children}</>
}