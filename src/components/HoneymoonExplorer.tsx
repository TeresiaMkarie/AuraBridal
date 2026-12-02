import React, { useState, useMemo } from 'react';
import { KENYA_HONEYMOON_HOTELS, HoneymoonHotel, HoneymoonRegion } from '../data/honeymoonHotels';

interface HoneymoonExplorerProps {
  onMessageConcierge: (hotel: HoneymoonHotel, nights: number, useResidentRate: boolean) => void;
  onAddBudgetEstimate: (hotel: HoneymoonHotel, nights: number, totalCost: number) => void;
  onAutoMatchBest?: () => Promise<void> | void;
  onToast: (msg: string) => void;
}

export const HoneymoonExplorer: React.FC<HoneymoonExplorerProps> = ({
  onMessageConcierge,
  onAddBudgetEstimate,
  onAutoMatchBest,
  onToast,
}) => {
  const [regionFilter, setRegionFilter] = useState<'All' | HoneymoonRegion>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [nights, setNights] = useState<number>(4);
  const [isResidentRate, setIsResidentRate] = useState<boolean>(true);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aura_honeymoon_shortlist');
      return saved ? JSON.parse(saved) : ['hm-alfajiri', 'hm-ridge-cabin'];
    } catch {
      return ['hm-alfajiri', 'hm-ridge-cabin'];
    }
  });
  const [activeHotel, setActiveHotel] = useState<HoneymoonHotel | null>(null);

  const toggleSaveHotel = (hotel: HoneymoonHotel, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSavedIds((prev) => {
      const exists = prev.includes(hotel.id);
      const next = exists ? prev.filter((id) => id !== hotel.id) : [...prev, hotel.id];
      try {
        localStorage.setItem('aura_honeymoon_shortlist', JSON.stringify(next));
      } catch {}
      onToast(exists ? `Removed ${hotel.name}` : `Saved ${hotel.name}`);
      return next;
    });
  };

  const filteredHotels = useMemo(() => {
    return KENYA_HONEYMOON_HOTELS.filter((h) => {
      const matchesRegion = regionFilter === 'All' || h.region === regionFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.location.toLowerCase().includes(q);
      return matchesRegion && matchesQuery;
    });
  }, [regionFilter, searchQuery]);

  const getNightly = (h: HoneymoonHotel) => (isResidentRate ? h.residentRateUsd : h.nightlyRateUsd);

  return (
    <section className="dash-section">
      <div className="dash-section-header" style={{ marginBottom: '16px' }}>
        <div>
          <h2 className="dash-section-title">Kenya Honeymoon Retreats</h2>
          <p className="dash-section-subtitle">
            Diani Beach, Watamu, Limuru Highlands, Maasai Mara &amp; Lamu
          </p>
        </div>

        <div className="hm-toolbar-controls">
          <div className="dash-subtabs" role="group" aria-label="Rate tier selector">
            <button
              type="button"
              className={`dash-subtab-btn ${isResidentRate ? 'active' : ''}`}
              onClick={() => setIsResidentRate(true)}
            >
              EA Resident
            </button>
            <button
              type="button"
              className={`dash-subtab-btn ${!isResidentRate ? 'active' : ''}`}
              onClick={() => setIsResidentRate(false)}
            >
              International
            </button>
          </div>

          <select
            value={nights}
            onChange={(e) => setNights(Number(e.target.value))}
            className="dash-select"
            aria-label="Number of honeymoon nights"
          >
            {[2, 3, 4, 5, 7, 10].map((n) => (
              <option key={n} value={n}>
                {n} Nights
              </option>
            ))}
          </select>

          {onAutoMatchBest && (
            <button
              type="button"
              className="dash-gold-btn"
              style={{ padding: '7px 14px', fontSize: '12px' }}
              onClick={onAutoMatchBest}
            >
              Auto-Pick Resort
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Row */}
      <div className="hm-filter-row">
        <div className="dash-subtabs" role="tablist" aria-label="Kenyan honeymoon destinations">
          {(['All', 'Diani Beach', 'Watamu', 'Highlands', 'Safari & Lamu'] as const).map((region) => (
            <button
              key={region}
              type="button"
              className={`dash-subtab-btn ${regionFilter === region ? 'active' : ''}`}
              onClick={() => setRegionFilter(region)}
            >
              {region}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search resorts..."
          className="dash-input"
          style={{ minWidth: '210px' }}
        />
      </div>

      {/* Clean Minimal Resort Cards */}
      {filteredHotels.length === 0 ? (
        <div className="dash-card-box" style={{ textAlign: 'center', padding: '36px 24px' }}>
          <p style={{ color: '#4A5568', fontSize: '14px', marginBottom: '12px' }}>
            No resorts match your search.
          </p>
          <button
            type="button"
            className="dash-clean-btn"
            onClick={() => {
              setRegionFilter('All');
              setSearchQuery('');
            }}
          >
            Show All
          </button>
        </div>
      ) : (
        <div className="hm-hotels-grid">
          {filteredHotels.map((hotel) => {
            const rate = getNightly(hotel);
            const isSaved = savedIds.includes(hotel.id);
            return (
              <article
                key={hotel.id}
                className="hm-hotel-card"
                onClick={() => setActiveHotel(hotel)}
              >
                <div className="hm-hotel-img-wrap">
                  <img
                    src={hotel.image}
                    alt={`${hotel.name} in ${hotel.location}`}
                    className="hm-hotel-img"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    type="button"
                    aria-label={isSaved ? `Remove ${hotel.name}` : `Save ${hotel.name}`}
                    className={`hm-save-btn ${isSaved ? 'saved' : ''}`}
                    onClick={(e) => toggleSaveHotel(hotel, e)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  </button>
                </div>

                <div className="hm-hotel-body" style={{ padding: '16px 18px 18px' }}>
                  <div className="hm-hotel-meta">
                    <span>{hotel.location}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="hm-rating-txt">&#9733; {hotel.rating}</span>
                  </div>

                  <h3 className="hm-hotel-title" style={{ marginBottom: '12px' }}>{hotel.name}</h3>

                  <div className="hm-hotel-footer" style={{ paddingTop: '12px' }}>
                    <div className="hm-hotel-price">
                      ${rate.toLocaleString()} <span>/ night</span>
                    </div>

                    <button
                      type="button"
                      className="dash-clean-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveHotel(hotel);
                      }}
                    >
                      View
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Brief & Uncongested Detail Sheet */}
      {activeHotel && (
        <div className="invite-modal-backdrop" onClick={() => setActiveHotel(null)}>
          <div className="hm-modal-shell" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="hm-modal-media">
              <img
                src={activeHotel.image}
                alt={activeHotel.name}
                className="hm-modal-img"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="hm-modal-content" style={{ padding: '26px 28px', gap: '16px' }}>
              <div className="hm-modal-top">
                <div>
                  <div className="hm-hotel-meta">
                    <span>{activeHotel.location}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="hm-rating-txt">&#9733; {activeHotel.rating}</span>
                  </div>
                  <h3 className="hm-modal-title">{activeHotel.name}</h3>
                </div>
                <button
                  type="button"
                  className="dash-clean-btn"
                  onClick={() => setActiveHotel(null)}
                  style={{ padding: '5px 11px' }}
                >
                  Close
                </button>
              </div>

              <p className="hm-modal-desc">{activeHotel.summary}</p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '14px',
                  padding: '14px 0',
                  borderTop: '1px solid #EDF2F7',
                  borderBottom: '1px solid #EDF2F7',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#718096', marginBottom: '2px' }}>
                    {nights}-Night Stay ({isResidentRate ? 'Resident' : 'Intl.'})
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
                    ${(getNightly(activeHotel) * nights).toLocaleString()}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', color: '#718096', marginBottom: '2px' }}>
                    Includes
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#1A202C' }}>
                    {activeHotel.honeymoonPerk}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '12.5px', color: '#718096' }}>
                {activeHotel.boardBasis}
              </div>

              <div className="hm-modal-actions">
                <button
                  type="button"
                  className="dash-gold-btn"
                  onClick={() => {
                    onMessageConcierge(activeHotel, nights, isResidentRate);
                    setActiveHotel(null);
                  }}
                >
                  Message Concierge
                </button>
                <button
                  type="button"
                  className="dash-clean-btn"
                  onClick={() => {
                    onAddBudgetEstimate(activeHotel, nights, getNightly(activeHotel) * nights);
                    setActiveHotel(null);
                  }}
                >
                  + Add to Budget
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
