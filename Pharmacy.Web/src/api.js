async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const body = await response.text()
  let result

  try {
    result = body ? JSON.parse(body) : null
  } catch {
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}.`)
    }

    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(result?.error ?? `Request failed with status ${response.status}.`)
  }

  return result
}

export function getMedicines(search = '', signal) {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : ''
  return request(`/api/medicines${query}`, { signal })
}

export function addMedicine(medicine) {
  return request('/api/medicines', {
    method: 'POST',
    body: JSON.stringify(medicine),
  })
}

export function getSales(signal) {
  return request('/api/sales', { signal })
}

export function recordSale(sale) {
  return request('/api/sales', {
    method: 'POST',
    body: JSON.stringify(sale),
  })
}
