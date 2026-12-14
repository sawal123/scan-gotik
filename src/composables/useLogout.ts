import { useRouter } from 'vue-router'
import api from '@/api/api'

export function useLogout() {
  const router = useRouter()

  const handleLogout = async () => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      try {
        await api.post('/logout')
      } catch (error) {
        console.error('Logout error', error)
      }
    }

    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    router.push('/login')
  }

  return { handleLogout }
}
