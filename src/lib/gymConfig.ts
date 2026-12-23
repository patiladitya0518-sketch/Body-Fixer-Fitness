const env = import.meta.env
function price(value: string | undefined) {
  const n = Number(value)
  return value && Number.isFinite(n) && n > 0 ? n : null
}
const imageUrl = (value: string | undefined) => {
  const source = value?.trim() || ''
  return /^https:\/\//i.test(source) || /^\/(?!\/)/.test(source) ? source : ''
}
const phone = (env.VITE_GYM_WHATSAPP || '').replace(/[^0-9]/g, '')
export const gymConfig = {
  demo: env.VITE_GYM_LIVE !== 'true',
  name: env.VITE_GYM_NAME?.trim() || 'Body Fixer Fitness',
  logo: imageUrl(env.VITE_GYM_LOGO_URL),
  photo: imageUrl(env.VITE_GYM_PHOTO_URL),
  address: env.VITE_GYM_ADDRESS?.trim() || '',
  hours: env.VITE_GYM_HOURS?.trim() || '',
  whatsapp: /^[1-9][0-9]{9,14}$/.test(phone) ? phone : '',
  prices: {
    monthly: price(env.VITE_GYM_PRICE_MONTHLY),
    quarterly: price(env.VITE_GYM_PRICE_QUARTERLY),
    annual: price(env.VITE_GYM_PRICE_ANNUAL),
  },
}
