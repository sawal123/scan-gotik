export interface AppUser {
  uid: string
  name: string
  email: string
  role: string
  owner_name: string
  gambar: string
}

export const getRoleLabel = (role?: string): string => {
  switch (role) {
    case 'penyewa':
      return 'Penyewa'
    case 'staff':
      return 'Staff'
    default:
      return 'Penyelenggara Event'
  }
}

export const buildAvatarUrl = (gambar?: string | null): string => {
  if (!gambar || gambar === 'null') return ''
  return String(gambar).startsWith('http')
    ? gambar
    : `${import.meta.env.VITE_APP_URL}/storage/user/${gambar}`
}

export const normalizeUser = (source: any): AppUser => ({
  uid: source?.uid || '',
  name: source?.name || source?.user_name || 'User',
  email: source?.email || source?.user_email || '',
  role: source?.role || '',
  owner_name: source?.owner_name || '',
  gambar: source?.gambar || source?.avatar || source?.user_image || ''
})

export const readUser = (): AppUser | null => {
  const raw = localStorage.getItem('user_data')
  if (!raw) return null
  try {
    return normalizeUser(JSON.parse(raw))
  } catch {
    return null
  }
}

export const writeUser = (user: AppUser) => {
  localStorage.setItem('user_data', JSON.stringify(user))
  window.dispatchEvent(new Event('user-updated'))
}
