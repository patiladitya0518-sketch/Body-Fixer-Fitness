export const membershipPlans = [
  { id: 'monthly', name: 'Monthly', months: 1, demoPrice: 1499, description: 'A flexible start for your fitness routine.' },
  { id: 'quarterly', name: 'Quarterly', months: 3, demoPrice: 3499, description: 'Build consistency over three months.' },
  { id: 'annual', name: 'Annual', months: 12, demoPrice: 9999, description: 'A longer-term commitment to your training.' },
] as const

export const leadStatuses = ['new', 'contacted', 'booked', 'converted', 'closed'] as const
export type LeadStatus = typeof leadStatuses[number]
export const statusLabels: Record<LeadStatus, string> = { new: 'New', contacted: 'Contacted', booked: 'Trial booked', converted: 'Converted', closed: 'Closed' }
export type Lead = {
  id: string; name: string; phone: string; email: string | null; plan: string;
  kind: 'trial' | 'membership'; preferred_date: string | null; status: LeadStatus; created_at: string
}
export type Member = {
  id: string; name: string; phone: string; plan: string; starts_on: string; expires_on: string;
}
export type Attendance = { member_id: string; attended_on: string }

export function indiaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const get = (type: string) => parts.find(part => part.type === type)?.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000)
}

export function membershipState(member: Member, today: string) {
  if (member.starts_on > today) return 'Upcoming'
  const days = daysBetween(today, member.expires_on)
  if (days < 0) return 'Expired'
  if (days <= 7) return 'Expiring soon'
  return 'Active'
}

export function gymMetrics(members: Member[], leads: Lead[], attendance: Attendance[], today: string) {
  return {
    active: members.filter(m => m.starts_on <= today && m.expires_on >= today).length,
    expiring: members.filter(m => membershipState(m, today) === 'Expiring soon').length,
    newLeads: leads.filter(l => l.status === 'new').length,
    attended: new Set(attendance.filter(a => a.attended_on === today).map(a => a.member_id)).size,
  }
}

export function normalizePhone(input: string) {
  return input.replace(/[\s()-]/g, '')
}

export function validPhone(input: string) {
  return /^\+?[0-9]{10,15}$/.test(normalizePhone(input))
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}

export function planLabel(id: string) {
  return membershipPlans.find(p => p.id === id)?.name ?? 'Not decided'
}
