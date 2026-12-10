import React, { useEffect, useMemo, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { StockStatusFilter, useClinic } from '../store/ClinicContext';
import { Medicine, MedicineFormType } from '../types/clinic';
import {
  formatClinicDate,
  formatExpiryMonth,
  getMedicineStatus,
} from '../utils/dateUtils';
import { getMedicineTransactionSummary, getStockStats } from '../utils/exportUtils';

const FORM_TYPES: MedicineFormType[] = [
  'Dilution',
  'Globules',
  'Mother Tincture',
  'Trituration',
  'Biochemic',
  'Drops',
];

export const MedicineStockScreen: React.FC = () => {
  const {
    db,
    stockFilterPreset,
    setStockFilterPreset,
    shouldOpenAddStock,
    clearOpenAddStock,
    addMedicine,
    restockMedicine,
    showToast,
  } = useClinic();

  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [restockTarget, setRestockTarget] = useState<Medicine | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Medicine | null>(null);

  // Add Medicine Modal Form
  const [newName, setNewName] = useState('');
  const [newPotency, setNewPotency] = useState('200C');
  const [newForm, setNewForm] = useState<MedicineFormType>('Dilution');
  const [newQty, setNewQty] = useState('10');
  const [newThreshold, setNewThreshold] = useState('5');
  const [newPrice, setNewPrice] = useState('110');
  const [newExpiry, setNewExpiry] = useState('2028-06');
  const [newBatch, setNewBatch] = useState('');

  // Restock Modal Form
  const [addPurchaseQty, setAddPurchaseQty] = useState('10');
  const [purchaseNote, setPurchaseNote] = useState('');
  const [purchaseExpiry, setPurchaseExpiry] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');

  useEffect(() => {
    if (shouldOpenAddStock) {
      setAddModalOpen(true);
      clearOpenAddStock();
    }
  }, [shouldOpenAddStock, clearOpenAddStock]);

  const counts = useMemo(() => getStockStats(db.medicines), [db.medicines]);

  const filteredMedicines = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = db.medicines.filter((m) => {
      const status = getMedicineStatus(m);
      if (stockFilterPreset !== 'all' && status !== stockFilterPreset) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.potency.toLowerCase().includes(q) ||
        m.form.toLowerCase().includes(q)
      );
    });
    list.sort((a, b) =>
      sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    );
    return list;
  }, [db.medicines, query, stockFilterPreset, sortAsc]);

  const handleOpenRestock = (med: Medicine) => {
    setRestockTarget(med);
    setAddPurchaseQty('10');
    setPurchaseNote('');
    setPurchaseExpiry(med.expiryDate);
    setPurchasePrice(String(med.unitPrice));
  };

  const handleAddMedicineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      showToast('Please enter medicine name.', 'error');
      return;
    }
    const created = addMedicine({
      name: newName.trim(),
      potency: newPotency.trim() || '30C',
      form: newForm,
      unitLabel: 'Bottles',
      quantity: Math.max(0, Number(newQty) || 0),
      lowStockThreshold: Math.max(1, Number(newThreshold) || 5),
      unitPrice: Math.max(0, Number(newPrice) || 0),
      expiryDate: newExpiry || '2028-06',
      batchNumber: newBatch.trim(),
    });
    setAddModalOpen(false);
    setNewName('');
    setNewBatch('');
    showToast(`Added ${created.name} (${created.potency}) to stock`, 'success');
  };

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockTarget) return;
    const qty = Number(addPurchaseQty);
    if (Number.isNaN(qty) || qty <= 0) {
      showToast('Purchase quantity must be at least 1.', 'error');
      return;
    }
    restockMedicine(
      restockTarget.id,
      qty,
      purchaseNote || `Purchased +${qty} ${restockTarget.unitLabel}`,
      purchaseExpiry,
      Number(purchasePrice)
    );
    showToast(`Restocked ${restockTarget.name} (+${qty})`, 'success');
    setRestockTarget(null);
  };

  const historyTransactions = useMemo(() => {
    if (!historyTarget) return [];
    return getMedicineTransactionSummary(db.transactions, historyTarget.id);
  }, [db.transactions, historyTarget]);

  return (
    <ClinicShell mode="tab">
      <div className="flex flex-col gap-gutter-lg">
        {/* Page Title & Add Medicine CTA */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-lg-mobile text-on-surface">
              Medicine Stock
            </h2>
            <p className="font-body text-label-md text-on-surface-variant tabular-nums">
              {counts.total} total remedies • {sortAsc ? 'Alphabetical (A–Z)' : 'Reverse (Z–A)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-primary text-on-primary font-label text-label-md transition-colors hover:bg-on-primary-container shrink-0"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              add
            </span>
            <span>Add Stock</span>
          </button>
        </div>

        {/* Search & Sort Bar */}
        <div className="flex items-center gap-gutter-sm">
          <label className="relative flex items-center flex-1">
            <span
              className="material-symbols-outlined absolute left-gutter-md text-on-surface-variant text-headline-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search medicine name..."
              className="w-full min-h-[48px] pl-11 pr-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setSortAsc((prev) => !prev)}
            aria-label={sortAsc ? 'Sort Z to A' : 'Sort A to Z'}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md hover:bg-surface-container-low shrink-0"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              sort_by_alpha
            </span>
            <span>{sortAsc ? 'A–Z' : 'Z–A'}</span>
          </button>
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
          {(
            [
              { id: 'all', label: `All (${counts.total})`, activeClass: 'bg-primary text-on-primary', idleClass: 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant' },
              { id: 'available', label: `Available (${counts.available})`, activeClass: 'bg-success text-on-success', idleClass: 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant' },
              { id: 'low', label: `Low Stock (${counts.low})`, activeClass: 'bg-warning text-on-warning', idleClass: 'bg-warning-container text-on-warning-container' },
              { id: 'out', label: `Out (${counts.out})`, activeClass: 'bg-error text-on-error', idleClass: 'bg-error-container text-on-error-container' },
            ] as { id: StockStatusFilter; label: string; activeClass: string; idleClass: string }[]
          ).map((chip) => {
            const active = stockFilterPreset === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setStockFilterPreset(chip.id)}
                className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-full font-label text-label-md shrink-0 tabular-nums transition-colors ${
                  active ? chip.activeClass : chip.idleClass
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Stock Register List */}
        {filteredMedicines.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl text-center">
            <p className="font-body text-body-md text-on-surface-variant">
              No medicines match this filter.
            </p>
          </div>
        ) : (
          <section
            aria-label="Medicine stock register"
            className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
          >
            {filteredMedicines.map((med) => {
              const status = getMedicineStatus(med);
              return (
                <article
                  key={med.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-on-surface truncate">
                          {med.name}
                        </h3>
                        <p className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                          Potency: {med.potency} • {med.form}
                        </p>
                      </div>
                      {status === 'available' && (
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                          Available
                        </span>
                      )}
                      {status === 'low' && (
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md shrink-0">
                          Low Stock
                        </span>
                      )}
                      {status === 'out' && (
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container font-label text-label-md shrink-0">
                          Out of Stock
                        </span>
                      )}
                    </header>

                    <div className="grid grid-cols-3 gap-gutter-sm text-body-md">
                      <div>
                        <span className="font-label text-label-md text-on-surface-variant">
                          Available Qty
                        </span>
                        <p
                          className={`font-mono text-title-md tabular-nums ${
                            status === 'out'
                              ? 'text-error'
                              : status === 'low'
                              ? 'text-warning'
                              : 'text-on-surface'
                          }`}
                        >
                          {med.quantity} {med.unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="font-label text-label-md text-on-surface-variant">
                          Expiry Date
                        </span>
                        <p className="font-mono text-body-md text-on-surface tabular-nums">
                          {formatExpiryMonth(med.expiryDate)}
                        </p>
                      </div>
                      <div>
                        <span className="font-label text-label-md text-on-surface-variant">
                          Unit Price
                        </span>
                        <p className="font-mono text-body-md text-on-surface tabular-nums">
                          ₹{med.unitPrice}
                        </p>
                      </div>
                    </div>
                  </div>

                  <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-surface-container">
                    <button
                      type="button"
                      onClick={() => setHistoryTarget(med)}
                      className="font-label text-label-md text-secondary hover:underline min-h-[36px] inline-flex items-center"
                    >
                      Transaction History
                    </button>
                    {status === 'out' ? (
                      <button
                        type="button"
                        onClick={() => handleOpenRestock(med)}
                        className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
                      >
                        Restock Now
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenRestock(med)}
                        className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-primary-container text-on-primary-container font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors"
                      >
                        + Add Purchase
                      </button>
                    )}
                  </footer>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Add New Medicine Modal */}
      {addModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add New Medicine to Stock"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
        >
          <form
            onSubmit={handleAddMedicineSubmit}
            className="bg-surface-container-lowest w-full sm:max-w-lg max-h-[90vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden"
          >
            <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Add New Medicine
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="p-gutter-lg overflow-y-auto flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Medicine Name *</span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Sepia Officinalis"
                  className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Potency *</span>
                  <input
                    type="text"
                    required
                    value={newPotency}
                    onChange={(e) => setNewPotency(e.target.value)}
                    placeholder="200C"
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Form *</span>
                  <select
                    value={newForm}
                    onChange={(e) => setNewForm(e.target.value as MedicineFormType)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest focus:border-primary focus:outline-none"
                  >
                    {FORM_TYPES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Opening Qty *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Alert Level</span>
                  <input
                    type="number"
                    min={1}
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(e.target.value)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Price (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Expiry Month</span>
                  <input
                    type="month"
                    value={newExpiry}
                    onChange={(e) => setNewExpiry(e.target.value)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Batch Number</span>
                  <input
                    type="text"
                    value={newBatch}
                    onChange={(e) => setNewBatch(e.target.value)}
                    placeholder="Optional"
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="min-h-[44px] px-gutter-lg rounded-md bg-surface-container-low border border-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
              >
                Save Medicine
              </button>
            </footer>
          </form>
        </div>
      )}

      {/* Add Purchase / Restock Modal */}
      {restockTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Restock ${restockTarget.name}`}
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
        >
          <form
            onSubmit={handleRestockSubmit}
            className="bg-surface-container-lowest w-full sm:max-w-md rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden"
          >
            <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Add Purchase Stock
                </h2>
                <p className="font-mono text-label-md text-on-surface-variant">
                  {restockTarget.name} ({restockTarget.potency}) • Current: {restockTarget.quantity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                aria-label="Close restock modal"
                className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Quantity Purchased ({restockTarget.unitLabel}) *
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={addPurchaseQty}
                  onChange={(e) => setAddPurchaseQty(e.target.value)}
                  className="w-full min-h-[48px] px-gutter-md rounded-md border border-outline-variant font-mono tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Expiry Month</span>
                  <input
                    type="month"
                    value={purchaseExpiry}
                    onChange={(e) => setPurchaseExpiry(e.target.value)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Unit Price (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Supplier / Batch Note
                </span>
                <input
                  type="text"
                  value={purchaseNote}
                  onChange={(e) => setPurchaseNote(e.target.value)}
                  placeholder="e.g. SBL Supplier Invoice #402"
                  className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant focus:border-primary focus:outline-none"
                />
              </label>
            </div>

            <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="min-h-[44px] px-gutter-lg rounded-md bg-surface-container-low border border-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
              >
                Confirm Purchase
              </button>
            </footer>
          </form>
        </div>
      )}

      {/* Medicine Transaction History Modal */}
      {historyTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Transaction History for ${historyTarget.name}`}
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
        >
          <div className="bg-surface-container-lowest w-full sm:max-w-lg max-h-[85vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden">
            <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {historyTarget.name} ({historyTarget.potency})
                </h2>
                <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                  Stock Ledger • Balance: {historyTarget.quantity} {historyTarget.unitLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                aria-label="Close transaction history"
                className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="p-gutter-lg overflow-y-auto flex flex-col gap-gutter-sm">
              {historyTransactions.length === 0 ? (
                <p className="text-center py-gutter-lg font-body text-body-md text-on-surface-variant">
                  No transactions recorded yet for this remedy.
                </p>
              ) : (
                historyTransactions.map((txn) => (
                  <div
                    key={txn.id}
                    className="p-gutter-md rounded-md border border-outline-variant flex items-start justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface">
                        {txn.type === 'PURCHASE' ? 'Purchase Added' : 'Issued to Patient'}
                      </p>
                      <p className="font-body text-label-md text-on-surface-variant">
                        {txn.patientName ? `${txn.patientName} — ${txn.note}` : txn.note}
                      </p>
                      <p className="font-mono text-label-sm text-on-surface-variant tabular-nums mt-1">
                        {formatClinicDate(txn.date, db.settings.dateFormat)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-title-md tabular-nums ${
                          txn.quantityChange > 0 ? 'text-success' : 'text-error'
                        }`}
                      >
                        {txn.quantityChange > 0 ? `+${txn.quantityChange}` : txn.quantityChange}
                      </p>
                      <p className="font-mono text-label-sm text-on-surface-variant tabular-nums">
                        Bal: {txn.balanceAfter}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </ClinicShell>
  );
};
