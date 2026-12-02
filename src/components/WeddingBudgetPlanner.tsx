import React, { useState, useMemo } from 'react';
import { BudgetItem } from '../types';

interface WeddingBudgetPlannerProps {
  targetBudget: number;
  items: BudgetItem[];
  guestHeadcount?: number;
  onUpdateTargetBudget: (val: number) => void;
  onAddItem: (item: { name: string; category: string; unitPrice: number; quantity: number; spent: number }) => void;
  onUpdateItem: (id: string, updates: Partial<BudgetItem>) => void;
  onDeleteItem: (id: string) => void;
  onApplyCalculator: (newTarget: number, newItems: Array<{ name: string; category: string; unitPrice: number; quantity: number }>) => void;
  onAutoSyncGuests?: () => void;
}

const CATEGORIES = [
  'Venue & Catering',
  'Attire',
  'Media',
  'Decor',
  'Accessories',
  'Entertainment',
  'Stationery & Cake',
  'Honeymoon',
  'Other',
];

const TIER_PRESETS = {
  intimate: {
    label: 'Intimate',
    guests: 50,
    cateringPerGuest: 95,
    cakePerGuest: 10,
    stationeryPerGuest: 12,
    venue: 2200,
    attire: 3500,
    media: 2600,
    decor: 1800,
    music: 1200,
    bufferPct: 5,
  },
  classic: {
    label: 'Classic',
    guests: 120,
    cateringPerGuest: 145,
    cakePerGuest: 14,
    stationeryPerGuest: 15,
    venue: 4500,
    attire: 6200,
    media: 4500,
    decor: 3800,
    music: 2200,
    bufferPct: 10,
  },
  couture: {
    label: 'Couture',
    guests: 200,
    cateringPerGuest: 220,
    cakePerGuest: 20,
    stationeryPerGuest: 25,
    venue: 9000,
    attire: 12000,
    media: 7800,
    decor: 8500,
    music: 4000,
    bufferPct: 10,
  },
};

const fmt = (n: number) => '$' + Math.round(n).toLocaleString();

export const WeddingBudgetPlanner: React.FC<WeddingBudgetPlannerProps> = ({
  targetBudget,
  items,
  guestHeadcount,
  onUpdateTargetBudget,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onApplyCalculator,
  onAutoSyncGuests,
}) => {
  const [subTab, setSubTab] = useState<'planner' | 'calculator'>('planner');
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(String(targetBudget));

  // New item form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Venue & Catering');
  const [newPrice, setNewPrice] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newSpent, setNewSpent] = useState('');

  // Calculator state
  const [activeTier, setActiveTier] = useState<'intimate' | 'classic' | 'couture' | null>('classic');
  const [guests, setGuests] = useState(120);
  const [cateringPerGuest, setCateringPerGuest] = useState(145);
  const [cakePerGuest, setCakePerGuest] = useState(14);
  const [stationeryPerGuest, setStationeryPerGuest] = useState(15);
  const [venuePrice, setVenuePrice] = useState(4500);
  const [attirePrice, setAttirePrice] = useState(6200);
  const [mediaPrice, setMediaPrice] = useState(4500);
  const [decorPrice, setDecorPrice] = useState(3800);
  const [musicPrice, setMusicPrice] = useState(2200);
  const [bufferPct, setBufferPct] = useState(10);

  const totalEstimated = useMemo(() => items.reduce((sum, i) => sum + i.allocated, 0), [items]);
  const totalPaid = useMemo(() => items.reduce((sum, i) => sum + i.spent, 0), [items]);
  const remainingTarget = targetBudget - totalEstimated;
  const isOverBudget = remainingTarget < 0;
  const allocatedPct = targetBudget > 0 ? Math.min(100, Math.round((totalEstimated / targetBudget) * 100)) : 0;
  const paidPct = targetBudget > 0 ? Math.min(100, Math.round((totalPaid / targetBudget) * 100)) : 0;


  // Calculator math
  const calcPerGuestSubtotal = useMemo(
    () => guests * (cateringPerGuest + cakePerGuest + stationeryPerGuest),
    [guests, cateringPerGuest, cakePerGuest, stationeryPerGuest]
  );
  const calcFixedSubtotal = useMemo(
    () => venuePrice + attirePrice + mediaPrice + decorPrice + musicPrice,
    [venuePrice, attirePrice, mediaPrice, decorPrice, musicPrice]
  );
  const calcBaseTotal = calcPerGuestSubtotal + calcFixedSubtotal;
  const calcBufferAmount = Math.round(calcBaseTotal * (bufferPct / 100));
  const calcGrandTotal = calcBaseTotal + calcBufferAmount;
  const calcPerGuestAvg = guests > 0 ? Math.round(calcGrandTotal / guests) : 0;

  const applyPreset = (tierKey: 'intimate' | 'classic' | 'couture') => {
    const p = TIER_PRESETS[tierKey];
    setActiveTier(tierKey);
    setGuests(p.guests);
    setCateringPerGuest(p.cateringPerGuest);
    setCakePerGuest(p.cakePerGuest);
    setStationeryPerGuest(p.stationeryPerGuest);
    setVenuePrice(p.venue);
    setAttirePrice(p.attire);
    setMediaPrice(p.media);
    setDecorPrice(p.decor);
    setMusicPrice(p.music);
    setBufferPct(p.bufferPct);
  };

  const handleSaveTarget = () => {
    const parsed = Math.max(0, Number(targetInput) || 0);
    onUpdateTargetBudget(parsed);
    setEditingTarget(false);
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddItem({
      name: newName.trim(),
      category: newCategory,
      unitPrice: Math.max(0, Number(newPrice) || 0),
      quantity: Math.max(1, Math.round(Number(newQty) || 1)),
      spent: Math.max(0, Number(newSpent) || 0),
    });
    setNewName('');
    setNewPrice('');
    setNewQty('1');
    setNewSpent('');
  };

  const cycleStatus = (item: BudgetItem) => {
    const order: Array<'Pending' | 'Deposit' | 'Paid'> = ['Pending', 'Deposit', 'Paid'];
    const next = order[(order.indexOf(item.status) + 1) % order.length];
    const nextSpent = next === 'Paid' ? item.allocated : next === 'Pending' ? 0 : item.spent;
    onUpdateItem(item.id, { status: next, spent: nextSpent });
  };

  const handleApplyToPlanner = () => {
    const generatedItems: Array<{ name: string; category: string; unitPrice: number; quantity: number }> = [
      { name: 'Catering & Bar', category: 'Venue & Catering', unitPrice: cateringPerGuest, quantity: guests },
      { name: 'Venue Hire', category: 'Venue & Catering', unitPrice: venuePrice, quantity: 1 },
      { name: 'Gown, Veil & Attire', category: 'Attire', unitPrice: attirePrice, quantity: 1 },
      { name: 'Photography & Video', category: 'Media', unitPrice: mediaPrice, quantity: 1 },
      { name: 'Florals & Decor', category: 'Decor', unitPrice: decorPrice, quantity: 1 },
      { name: 'Music & MC', category: 'Entertainment', unitPrice: musicPrice, quantity: 1 },
      { name: 'Cake & Desserts', category: 'Stationery & Cake', unitPrice: cakePerGuest, quantity: guests },
      { name: 'Stationery & Favors', category: 'Stationery & Cake', unitPrice: stationeryPerGuest, quantity: guests },
    ].filter((x) => x.unitPrice > 0);

    if (calcBufferAmount > 0) {
      generatedItems.push({
        name: `Contingency (${bufferPct}%)`,
        category: 'Other',
        unitPrice: calcBufferAmount,
        quantity: 1,
      });
    }

    onApplyCalculator(calcGrandTotal, generatedItems);
    setTargetInput(String(calcGrandTotal));
    setSubTab('planner');
  };

  return (
    <section className="dash-section" style={{ marginBottom: 0 }}>
      {/* Header Row */}
      <div className="dash-section-header" style={{ marginBottom: '12px' }}>
        <div>
          <h2 className="dash-section-title" style={{ fontSize: '20px' }}>Budget Planner</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {onAutoSyncGuests && (
            <button
              type="button"
              className="dash-clean-btn"
              style={{ padding: '6px 12px', fontSize: '12px' }}
              onClick={onAutoSyncGuests}
              title="Automatically scale per-guest items to live RSVP count"
            >
              Sync {guestHeadcount ? `${guestHeadcount} ` : ''}Guests
            </button>
          )}
          <div className="dash-subtabs">
            <button
              type="button"
              className={`dash-subtab-btn ${subTab === 'planner' ? 'active' : ''}`}
              onClick={() => setSubTab('planner')}
            >
              Planner
            </button>
            <button
              type="button"
              className={`dash-subtab-btn ${subTab === 'calculator' ? 'active' : ''}`}
              onClick={() => setSubTab('calculator')}
            >
              Price Calculator
            </button>
          </div>
        </div>
      </div>

      {/* 4 Compact Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '10px',
          marginBottom: '10px',
        }}
      >
        {/* Target Budget */}
        <div className="dash-card-box" style={{ padding: '11px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
            <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Target
            </span>
            {!editingTarget && (
              <button
                type="button"
                onClick={() => {
                  setTargetInput(String(targetBudget));
                  setEditingTarget(true);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#C89D35',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Edit
              </button>
            )}
          </div>
          {editingTarget ? (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                type="number"
                className="dash-input"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTarget()}
                style={{ width: '100%', padding: '3px 6px', fontSize: '12.5px', fontWeight: 600 }}
                autoFocus
              />
              <button
                type="button"
                className="dash-gold-btn"
                onClick={handleSaveTarget}
                style={{ padding: '4px 8px', fontSize: '11px' }}
              >
                Save
              </button>
            </div>
          ) : (
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#1A202C' }}>{fmt(targetBudget)}</div>
          )}
        </div>

        {/* Estimated Total */}
        <div className="dash-card-box" style={{ padding: '11px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 600, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '2px' }}>
            Estimated
          </div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#1A202C' }}>{fmt(totalEstimated)}</div>
        </div>

        {/* Paid */}
        <div className="dash-card-box" style={{ padding: '11px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 600, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '2px' }}>
            Paid
          </div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#C89D35' }}>{fmt(totalPaid)}</div>
        </div>

        {/* Remaining */}
        <div className="dash-card-box" style={{ padding: '11px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 600, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '2px' }}>
            {isOverBudget ? 'Over Budget' : 'Remaining'}
          </div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: isOverBudget ? '#DC2626' : '#059669' }}>
            {isOverBudget ? `-${fmt(Math.abs(remainingTarget))}` : fmt(remainingTarget)}
          </div>
        </div>
      </div>

      {/* Slim Dual Progress Bar */}
      <div className="dash-card-box" style={{ padding: '9px 14px', marginBottom: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#4A5568', marginBottom: '5px', fontWeight: 500 }}>
          <span>{allocatedPct}% Allocated &bull; {paidPct}% Paid</span>
          <span>Balance Due: <strong>{fmt(Math.max(0, totalEstimated - totalPaid))}</strong></span>
        </div>
        <div style={{ position: 'relative', height: '6px', backgroundColor: '#EDF2F7', borderRadius: '9999px', overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${allocatedPct}%`,
              backgroundColor: isOverBudget ? '#FCA5A5' : '#FDE68A',
              borderRadius: '9999px',
              transition: 'width 0.25s ease',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${paidPct}%`,
              backgroundColor: '#C89D35',
              borderRadius: '9999px',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {/* SUB-TAB 1: PLANNER */}
      {subTab === 'planner' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Add Item Bar */}
          <div className="dash-card-box" style={{ padding: '10px 14px' }}>
            <form
              onSubmit={handleCreateItem}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                gap: '8px',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                className="dash-input"
                style={{ padding: '6px 10px' }}
                placeholder="Item (e.g. Floral Arch)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
              <select
                className="dash-select"
                style={{ padding: '6px 10px' }}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                className="dash-input"
                style={{ padding: '6px 10px' }}
                placeholder="Price ($)"
                min="0"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                required
              />
              <input
                type="number"
                className="dash-input"
                style={{ padding: '6px 10px' }}
                placeholder="Qty"
                min="1"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
              />
              <input
                type="number"
                className="dash-input"
                style={{ padding: '6px 10px' }}
                placeholder="Paid ($)"
                min="0"
                value={newSpent}
                onChange={(e) => setNewSpent(e.target.value)}
              />
              <button type="submit" className="dash-gold-btn" style={{ whiteSpace: 'nowrap', padding: '7px 12px' }}>
                + Add
              </button>
            </form>
          </div>

          {/* Line Items Table */}
          <div className="dash-card-box" style={{ padding: '10px 14px' }}>
            <div className="dash-table-wrap" style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
              <table className="dash-table">
                <thead>
                  <tr>
                    <th style={{ padding: '7px 10px' }}>Item</th>
                    <th style={{ padding: '7px 10px' }}>Category</th>
                    <th style={{ width: '96px', padding: '7px 10px' }}>Price ($)</th>
                    <th style={{ width: '68px', padding: '7px 10px' }}>Qty</th>
                    <th style={{ padding: '7px 10px' }}>Total</th>
                    <th style={{ width: '96px', padding: '7px 10px' }}>Paid ($)</th>
                    <th style={{ padding: '7px 10px' }}>Balance</th>
                    <th style={{ padding: '7px 10px' }}>Status</th>
                    <th style={{ width: '36px', padding: '7px 10px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const balance = Math.max(0, item.allocated - item.spent);
                    const statusClass =
                      item.status === 'Paid'
                        ? 'status-attending'
                        : item.status === 'Deposit'
                        ? 'status-awaiting'
                        : 'dash-tag-event';

                    return (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600, color: '#1A202C', padding: '6px 10px' }}>{item.name}</td>
                        <td style={{ padding: '6px 10px' }}>
                          <span className="dash-tag-event">{item.category}</span>
                        </td>
                        <td style={{ padding: '6px 10px' }}>
                          <input
                            type="number"
                            min="0"
                            className="dash-input"
                            style={{ width: '84px', padding: '3px 6px' }}
                            value={item.unitPrice}
                            onChange={(e) =>
                              onUpdateItem(item.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        </td>
                        <td style={{ padding: '6px 10px' }}>
                          <input
                            type="number"
                            min="1"
                            className="dash-input"
                            style={{ width: '54px', padding: '3px 6px' }}
                            value={item.quantity}
                            onChange={(e) =>
                              onUpdateItem(item.id, { quantity: Math.max(1, Math.round(Number(e.target.value) || 1)) })
                            }
                          />
                        </td>
                        <td style={{ fontWeight: 600, color: '#1A202C', padding: '6px 10px' }}>{fmt(item.allocated)}</td>
                        <td style={{ padding: '6px 10px' }}>
                          <input
                            type="number"
                            min="0"
                            className="dash-input"
                            style={{ width: '84px', padding: '3px 6px' }}
                            value={item.spent}
                            onChange={(e) =>
                              onUpdateItem(item.id, { spent: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        </td>
                        <td style={{ color: balance === 0 ? '#059669' : '#4A5568', fontWeight: 500, padding: '6px 10px' }}>
                          {fmt(balance)}
                        </td>
                        <td style={{ padding: '6px 10px' }}>
                          <button
                            type="button"
                            onClick={() => cycleStatus(item)}
                            className={`dash-status-pill ${statusClass}`}
                            style={{ border: 'none', cursor: 'pointer' }}
                            title="Click to toggle status"
                          >
                            {item.status}
                          </button>
                        </td>
                        <td style={{ padding: '6px 10px' }}>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            title="Remove"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#A0AEC0',
                              cursor: 'pointer',
                              padding: '3px',
                            }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6M14 11v6" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '20px', color: '#94A3B8' }}>
                        No items yet. Add one above or use the Price Calculator.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: PRICE CALCULATOR */}
      {subTab === 'calculator' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px', alignItems: 'start' }}>
          {/* Calculator Inputs */}
          <div className="dash-card-box" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Style Presets + Guests */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                {(['intimate', 'classic', 'couture'] as const).map((tierKey) => (
                  <button
                    key={tierKey}
                    type="button"
                    className={`dash-subtab-btn ${activeTier === tierKey ? 'active' : ''}`}
                    onClick={() => applyPreset(tierKey)}
                  >
                    {TIER_PRESETS[tierKey].label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#4A5568' }}>Guests:</span>
                <input
                  type="number"
                  min="10"
                  max="1000"
                  className="dash-input"
                  style={{ width: '70px', fontWeight: 700, textAlign: 'center', padding: '5px 8px' }}
                  value={guests}
                  onChange={(e) => {
                    setActiveTier(null);
                    setGuests(Math.max(1, Number(e.target.value) || 1));
                  }}
                />
              </div>
            </div>

            <input
              type="range"
              min="20"
              max="400"
              step="5"
              value={guests}
              onChange={(e) => {
                setActiveTier(null);
                setGuests(Number(e.target.value));
              }}
              style={{ width: '100%', accentColor: '#C89D35', cursor: 'pointer' }}
            />

            {/* Per-Guest Rates */}
            <div>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#718096', marginBottom: '6px' }}>
                Per-Guest Rates ({guests} Guests)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Catering ($/guest)</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={cateringPerGuest}
                    onChange={(e) => {
                      setActiveTier(null);
                      setCateringPerGuest(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Cake ($/guest)</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={cakePerGuest}
                    onChange={(e) => {
                      setActiveTier(null);
                      setCakePerGuest(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Stationery ($/guest)</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={stationeryPerGuest}
                    onChange={(e) => {
                      setActiveTier(null);
                      setStationeryPerGuest(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Fixed Packages */}
            <div>
              <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#718096', marginBottom: '6px' }}>
                Fixed Packages ($)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Venue Hire</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={venuePrice}
                    onChange={(e) => {
                      setActiveTier(null);
                      setVenuePrice(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Gown, Veil &amp; Attire</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={attirePrice}
                    onChange={(e) => {
                      setActiveTier(null);
                      setAttirePrice(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Photography &amp; Video</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={mediaPrice}
                    onChange={(e) => {
                      setActiveTier(null);
                      setMediaPrice(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Florals &amp; Decor</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={decorPrice}
                    onChange={(e) => {
                      setActiveTier(null);
                      setDecorPrice(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Music &amp; MC</label>
                  <input
                    type="number"
                    min="0"
                    className="dash-input"
                    style={{ width: '100%', padding: '6px 8px' }}
                    value={musicPrice}
                    onChange={(e) => {
                      setActiveTier(null);
                      setMusicPrice(Math.max(0, Number(e.target.value) || 0));
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#4A5568', marginBottom: '3px' }}>Contingency Buffer</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[0, 5, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setBufferPct(pct)}
                        className={`dash-subtab-btn ${bufferPct === pct ? 'active' : ''}`}
                        style={{ flex: 1, padding: '5px 4px', fontSize: '11px' }}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Total Card */}
          <div className="dash-card-box" style={{ padding: '18px', backgroundColor: '#FAF9F6' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: '#C89D35', marginBottom: '4px' }}>
              Calculated Estimate
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#1A202C', marginBottom: '2px' }}>
              {fmt(calcGrandTotal)}
            </div>
            <div style={{ fontSize: '12px', color: '#718096', marginBottom: '14px' }}>
              {fmt(calcPerGuestAvg)} / guest &bull; {guests} guests
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 0', borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0', marginBottom: '14px', fontSize: '12.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#4A5568' }}>Per-Guest Costs</span>
                <strong>{fmt(calcPerGuestSubtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#4A5568' }}>Fixed Packages</span>
                <strong>{fmt(calcFixedSubtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#4A5568' }}>Buffer ({bufferPct}%)</span>
                <strong>{fmt(calcBufferAmount)}</strong>
              </div>
            </div>

            <button
              type="button"
              className="dash-gold-btn btn-full"
              style={{ padding: '10px 16px', fontSize: '13px' }}
              onClick={handleApplyToPlanner}
            >
              Apply to Budget Planner
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
