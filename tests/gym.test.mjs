import test from 'node:test'
import assert from 'node:assert/strict'
import { indiaDate, daysBetween, membershipState, gymMetrics, normalizePhone, validPhone, planLabel, formatMoney } from '../src/lib/gym.ts'

const today = '2026-12-23'
const member = { id: 'm1', name: 'Sample Member', phone: '0000000001', plan: 'monthly', starts_on: '2026-12-01', expires_on: '2026-12-23' }
test('dates follow India time, including midnight rollover', () => {
  assert.equal(indiaDate(new Date('2026-12-22T18:29:59Z')), '2026-12-22')
  assert.equal(indiaDate(new Date('2026-12-22T18:30:00Z')), '2026-12-23')
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3)
})
test('expiry includes last day and upcoming / expired statuses', () => {
  assert.equal(membershipState(member, today), 'Expiring soon')
  assert.equal(membershipState({ ...member, expires_on: '2026-12-30' }, today), 'Expiring soon')
  assert.equal(membershipState({ ...member, expires_on: '2026-12-31' }, today), 'Active')
  assert.equal(membershipState({ ...member, expires_on: '2026-12-22' }, today), 'Expired')
  assert.equal(membershipState({ ...member, starts_on: '2027-01-01', expires_on: '2027-02-01' }, today), 'Upcoming')
})
test('metrics count current memberships, new leads and distinct daily attendance', () => {
  const members = [member, { ...member, id: 'm2', expires_on: '2027-01-23' }, { ...member, id: 'm3', expires_on: '2026-12-22' }]
  const leads = [{ status: 'new' }, { status: 'new' }, { status: 'contacted' }]
  const attendance = [{ member_id: 'm1', attended_on: today }, { member_id: 'm1', attended_on: today }, { member_id: 'm2', attended_on: '2026-12-22' }]
  assert.deepEqual(gymMetrics(members, leads, attendance, today), { active: 2, expiring: 1, newLeads: 2, attended: 1 })
})
test('phone normalization and validation', () => {
  assert.equal(normalizePhone('+91 (00000) 00001'), '+910000000001')
  assert.equal(validPhone('+91 (00000) 00001'), true)
  assert.equal(validPhone('123'), false)
  assert.equal(validPhone('91a1234567890'), false)
})
test('membership labels and INR display', () => {
  assert.equal(planLabel('quarterly'), 'Quarterly')
  assert.equal(planLabel('undecided'), 'Not decided')
  assert.equal(formatMoney(3499), '₹3,499')
})
