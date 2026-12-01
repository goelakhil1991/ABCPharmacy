import { useEffect, useState } from 'react'
import {
  addMedicine,
  getMedicines,
  getSales,
  recordSale,
} from './api.js'
import './App.css'

const emptyMedicine = {
  fullName: '',
  notes: '',
  expiryDate: '',
  quantity: '0',
  price: '',
  brand: '',
}

function daysUntilExpiry(expiryDate) {
  const [year, month, day] = expiryDate.split('-').map(Number)
  const expiry = Date.UTC(year, month - 1, day)
  const today = new Date()
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.floor((expiry - todayUtc) / 86_400_000)
}

function formatPrice(price) {
  return Number(price).toFixed(2)
}

function App() {
  const [medicines, setMedicines] = useState([])
  const [sales, setSales] = useState([])
  const [search, setSearch] = useState('')
  const [medicineForm, setMedicineForm] = useState(emptyMedicine)
  const [selectedMedicineId, setSelectedMedicineId] = useState('')
  const [saleQuantity, setSaleQuantity] = useState('1')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    Promise.all([
      getMedicines(search, controller.signal),
      getSales(controller.signal),
    ])
      .then(([medicineResult, salesResult]) => {
        setMedicines(medicineResult)
        setSales(salesResult)
        setError('')
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [search])

  useEffect(() => {
    if (!medicines.some((medicine) => medicine.id === selectedMedicineId)) {
      const availableMedicine = medicines.find((medicine) => medicine.quantity > 0)
      setSelectedMedicineId(availableMedicine?.id ?? '')
    }
  }, [medicines, selectedMedicineId])

  async function refreshData() {
    const [updatedMedicines, updatedSales] = await Promise.all([
      getMedicines(search),
      getSales(),
    ])
    setMedicines(updatedMedicines)
    setSales(updatedSales)
  }

  function updateMedicineForm(event) {
    const { name, value } = event.target
    setMedicineForm((current) => ({ ...current, [name]: value }))
  }

  async function handleAddMedicine(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    try {
      await addMedicine({
        ...medicineForm,
        quantity: Number(medicineForm.quantity),
        price: Number(medicineForm.price),
      })
      setMedicineForm(emptyMedicine)
      setNotice('Medicine added.')
      const updatedMedicines = await getMedicines(search)
      setMedicines(updatedMedicines)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleSale(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    try {
      await recordSale({
        medicineId: selectedMedicineId,
        quantity: Number(saleQuantity),
      })
      setNotice('Sale recorded and stock updated.')
      setSaleQuantity('1')
      await refreshData()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand-lockup" href="/" aria-label="ABC Pharmacy home">
          <span className="brand-mark">ABC</span>
          <span className="brand-name">Pharmacy</span>
        </a>
        <span className="topbar-label">Inventory management</span>
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow">PHARMACY OPERATIONS</p>
          <h1>Medicine inventory</h1>
          <p className="page-description">
            Manage medicines, monitor stock and keep a record of sales.
          </p>
        </div>
      </section>

      {(error || notice) && (
        <div className={`feedback ${error ? 'feedback-error' : 'feedback-success'}`} role="status">
          {error || notice}
        </div>
      )}

      <section className="workspace-grid" aria-label="Medicine inventory and forms">
        <div className="primary-column">
          <section className="panel inventory-panel">
            <div className="panel-heading inventory-heading">
              <div>
                <p className="eyebrow">STOCK OVERVIEW</p>
                <h2>Medicines</h2>
              </div>
              <label className="search-field">
                <span className="visually-hidden">Search medicine name</span>
                <input
                  type="search"
                  placeholder="Search medicine name"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>

            <div className="highlight-legend" aria-label="Inventory row color key">
              <span><i className="legend-dot legend-expiry" /> Expiring in less than 30 days</span>
              <span><i className="legend-dot legend-stock" /> Fewer than 10 units</span>
            </div>

            <div className="table-scroll">
              <table className="medicine-table">
                <thead>
                  <tr>
                    <th scope="col">Full Name</th>
                    <th scope="col">Expiry Date</th>
                    <th scope="col">Quantity</th>
                    <th scope="col">Price</th>
                    <th scope="col">Brand</th>
                  </tr>
                </thead>
                <tbody>
                  {medicines.map((medicine) => {
                    const expiringSoon = daysUntilExpiry(medicine.expiryDate) < 30
                    const rowClass = expiringSoon
                      ? 'medicine-row medicine-row-expiring'
                      : medicine.quantity < 10
                        ? 'medicine-row medicine-row-low-stock'
                        : 'medicine-row'

                    return (
                      <tr className={rowClass} key={medicine.id}>
                        <td className="medicine-name">{medicine.fullName}</td>
                        <td>{medicine.expiryDate}</td>
                        <td>{medicine.quantity}</td>
                        <td>{formatPrice(medicine.price)}</td>
                        <td>{medicine.brand}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {loading && <p className="empty-state">Loading medicines...</p>}
              {!loading && medicines.length === 0 && (
                <p className="empty-state">
                  {search ? 'No medicines match your search.' : 'No medicines yet. Add one to get started.'}
                </p>
              )}
            </div>
          </section>

          <section className="panel sales-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">TRANSACTION LOG</p>
                <h2>Sales history</h2>
              </div>
            </div>
            <div className="table-scroll">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th scope="col">Medicine</th>
                    <th scope="col">Quantity</th>
                    <th scope="col">Unit price</th>
                    <th scope="col">Total</th>
                    <th scope="col">Sold at</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale) => (
                    <tr key={sale.id}>
                      <td className="medicine-name">{sale.medicineName}</td>
                      <td>{sale.quantity}</td>
                      <td>{formatPrice(sale.unitPrice)}</td>
                      <td>{formatPrice(sale.totalPrice)}</td>
                      <td>{new Date(sale.soldAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {sales.length === 0 && <p className="empty-state">Sales will appear here after a medicine is sold.</p>}
            </div>
          </section>
        </div>

        <aside className="side-column">
          <section className="panel form-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">INVENTORY</p>
                <h2>Add medicine</h2>
              </div>
            </div>
            <form className="stacked-form" onSubmit={handleAddMedicine}>
              <label>
                Full Name
                <input
                  name="fullName"
                  value={medicineForm.fullName}
                  onChange={updateMedicineForm}
                  required
                />
              </label>
              <label>
                Notes
                <textarea
                  name="notes"
                  rows="3"
                  value={medicineForm.notes}
                  onChange={updateMedicineForm}
                />
              </label>
              <label>
                Expiry Date
                <input
                  name="expiryDate"
                  type="date"
                  value={medicineForm.expiryDate}
                  onChange={updateMedicineForm}
                  required
                />
              </label>
              <div className="form-row">
                <label>
                  Quantity
                  <input
                    name="quantity"
                    type="number"
                    min="0"
                    step="1"
                    value={medicineForm.quantity}
                    onChange={updateMedicineForm}
                    required
                  />
                </label>
                <label>
                  Price
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={medicineForm.price}
                    onChange={updateMedicineForm}
                    required
                  />
                </label>
              </div>
              <label>
                Brand
                <input
                  name="brand"
                  value={medicineForm.brand}
                  onChange={updateMedicineForm}
                  required
                />
              </label>
              <button className="button button-primary" type="submit">Add medicine</button>
            </form>
          </section>

          <section className="panel form-panel sale-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">CHECKOUT</p>
                <h2>Record a sale</h2>
              </div>
            </div>
            <form className="stacked-form" onSubmit={handleSale}>
              <label>
                Medicine
                <select
                  value={selectedMedicineId}
                  onChange={(event) => setSelectedMedicineId(event.target.value)}
                  required
                >
                  <option value="" disabled>Select medicine</option>
                  {medicines.map((medicine) => (
                    <option key={medicine.id} value={medicine.id} disabled={medicine.quantity < 1}>
                      {medicine.fullName} ({medicine.quantity} available)
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantity to sell
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={saleQuantity}
                  onChange={(event) => setSaleQuantity(event.target.value)}
                  required
                />
              </label>
              <button
                className="button button-secondary"
                type="submit"
                disabled={!selectedMedicineId}
              >
                Record sale
              </button>
            </form>
          </section>
        </aside>
      </section>
      <footer className="page-footer">ABC Pharmacy · Inventory and sales</footer>
    </main>
  )
}

export default App
