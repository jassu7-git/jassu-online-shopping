export function formatINR(value) {
  const num = Number(value || 0)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function formatDateTime(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function getStatusBadgeClass(status) {
  const map = {
    confirmed: 'badge-blue',
    processing: 'badge-amber',
    shipped: 'badge-indigo',
    out_for_delivery: 'badge-teal',
    delivered: 'badge-green',
    cancelled: 'badge-red',
    return_requested: 'badge-orange',
    returned: 'badge-slate',
    paid: 'badge-green',
    pending: 'badge-amber',
    refunded: 'badge-indigo',
    failed: 'badge-red',
    requested: 'badge-amber',
    approved: 'badge-blue',
    picked_up: 'badge-teal',
    rejected: 'badge-red',
  }
  return map[status] || 'badge-slate'
}
