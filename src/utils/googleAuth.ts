export const GOOGLE_AUTH_URL = 'https://go-tik.com/auth/google?app=scan'

export const getGoogleRedirectErrorMessage = (code: string): string => {
  switch (code) {
    case 'access_denied':
      return 'Login Google dibatalkan.'
    case 'state_mismatch':
    case 'invalid_state':
      return 'Sesi login Google tidak valid. Silakan coba lagi.'
    case 'account_not_registered':
    case 'unregistered':
    case 'email_not_registered':
      return 'Akun Google ini belum terdaftar sebagai pengguna scanner.'
    case 'forbidden_role':
    case 'account_not_allowed':
    case 'role_not_allowed':
      return 'Akun ini tidak memiliki akses ke aplikasi scanner.'
    case 'staff_unlinked':
    case 'staff_parent_required':
      return 'Akun staff belum terhubung ke owner. Hubungi admin.'
    case 'email_not_verified':
      return 'Email Google belum diverifikasi. Verifikasi email lalu coba lagi.'
    default:
      return 'Login Google gagal. Silakan coba lagi.'
  }
}

export const getGoogleExchangeErrorMessage = (status?: number, message?: string): string => {
  switch (status) {
    case 401:
      return 'Kode login sudah pernah dipakai. Silakan login ulang.'
    case 422:
      return 'Kode login tidak valid atau sudah kedaluwarsa. Silakan coba lagi.'
    case 403:
      return message || 'Akun Google ini tidak diizinkan menggunakan scanner.'
    case 429:
      return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
    default:
      return message || 'Login Google gagal. Silakan coba lagi.'
  }
}
