import React, { useState, useMemo } from 'react';
import { KENYA_HONEYMOON_HOTELS, HoneymoonHotel, HoneymoonRegion } from '../data/honeymoonHotels';

interface HoneymoonExplorerProps {
  onMessageConcierge: (hotel: HoneymoonHotel, nights: number, useResidentRate: boolean) => void;
  onAddBudgetEstimate: (hotel: HoneymoonHotel, nights: number, totalCost: number) => void;
  onToast: (msg: string) => void;
}

export const HoneymoonExplorer: React.FC<HoneymoonExplorerProps> = ({
  onMessageConcierge,
  onAddBudgetEstimate,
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
      onToast(exists ? `Removed ${hotel.name} from honeymoon shortlist` : `Saved ${hotel.name} to honeymoon shortlist`);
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
        h.location.toLowerCase().includes(q) ||
        h.tagline.toLowerCase().includes(q);
      return matchesRegion && matchesQuery;
    });
  }, [regionFilter, searchQuery]);

  const getNightly = (h: HoneymoonHotel) => (isResidentRate ? h.residentRateUsd : h.nightlyRateUsd);

  return (
    <section className="dash-section">
      {/* Header */}
      <div className="dash-section-header" style={{ marginBottom: '20px' }}>
        <div>
          <h2 className="dash-section-title">Kenya Luxury Honeymoon Retreats</h2>
          <p className="dash-section-subtitle">
            Curated coastal escapes, highland cabins, and safari lodges across Diani, Watamu, Limuru, Maasai Mara &amp; Lamu.
          </p>
        </div>

        {/* Interactive Stay Controls */}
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

          <label className="hm-nights-control">
            <span>Nights</span>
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
          </label>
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
          placeholder="Search Diani, Ridge Cabin, Watamu..."
          className="dash-input"
          style={{ minWidth: '240px' }}
        />
      </div>

      {/* Hotel Cards Grid */}
      {filteredHotels.length === 0 ? (
        <div className="dash-card-box" style={{ textAlign: 'center', padding: '42px 24px' }}>
          <p style={{ color: '#4A5568', fontSize: '14px', marginBottom: '12px' }}>
            No Kenyan honeymoon resorts match your current filter.
          </p>
          <button
            type="button"
            className="dash-clean-btn"
            onClick={() => {
              setRegionFilter('All');
              setSearchQuery('');
            }}
          >
            Show All Destinations
          </button>
        </div>
      ) : (
        <div className="hm-hotels-grid">
          {filteredHotels.map((hotel) => {
            const rate = getNightly(hotel);
            const totalStay = rate * nights;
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
                    aria-label={isSaved ? `Remove ${hotel.name} from shortlist` : `Save ${hotel.name} to shortlist`}
                    className={`hm-save-btn ${isSaved ? 'saved' : ''}`}
                    onClick={(e) => toggleSaveHotel(hotel, e)}
                    title={isSaved ? 'Saved to honeymoon shortlist' : 'Save resort'}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  </button>
                </div>

                <div className="hm-hotel-body">
                  <div className="hm-hotel-meta">
                    <span>{hotel.location}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="hm-rating-txt">&#9733; {hotel.rating}</span>
                  </div>

                  <h3 className="hm-hotel-title">{hotel.name}</h3>
                  <p className="hm-hotel-tagline">{hotel.tagline}</p>

                  <div className="hm-hotel-footer">
                    <div>
                      <div className="hm-hotel-price">
                        ${rate.toLocaleString()} <span>/ night</span>
                      </div>
                      <div className="hm-hotel-total">
                        ${totalStay.toLocaleString()} for {nights} nights
                      </div>
                    </div>

                    <button
                      type="button"
                      className="dash-clean-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveHotel(hotel);
                      }}
                    >
                      Explore Retreat
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeHotel && (
        <div className="invite-modal-backdrop" onClick={() => setActiveHotel(null)}>
          <div className="hm-modal-shell" onClick={(e) => e.stopPropagation()}>
            <div className="hm-modal-media">
              <img
                src={activeHotel.image}
                alt={activeHotel.name}
                className="hm-modal-img"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="hm-modal-content">
              <div className="hm-modal-top">
                <div>
                  <div className="hm-hotel-meta">
                    <span>{activeHotel.location}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>{activeHotel.bestTime}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="hm-rating-txt">&#9733; {activeHotel.rating}</span>
                  </div>
                  <h3 className="hm-modal-title">{activeHotel.name}</h3>
                </div>
                <button
                  type="button"
                  className="dash-clean-btn"
                  onClick={() => setActiveHotel(null)}
                  style={{ padding: '6px 12px' }}
                >
                  Close
                </button>
              </div>

              <p className="hm-modal-desc">{activeHotel.description}</p>

              <div className="hm-modal-info-row">
                <div>
                  <span className="hm-info-label">Est. {nights}-Night Stay ({isResidentRate ? 'EA Resident' : 'International'})</span>
                  <div className="hm-info-val">
                    ${(getNightly(activeHotel) * nights).toLocaleString()}
                    <span style={{ fontSize: '12px', fontWeight: 400, color: '#718096' }}>
                      {' '}({activeHotel.boardBasis})
                    </span>
                  </div>
                </div>
              </div>

              <div className="hm-highlights-list">
                {activeHotel.highlights.map((item) => (
                  <div key={item} className="hm-highlight-item">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="hm-perk-note">
                <strong>Honeymoon Inclusion:</strong> {activeHotel.honeymoonPerk}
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
                  Message in WhatsApp Chat
                </button>
                <button
                  type="button"
                  className="dash-clean-btn"
                  onClick={() => {
                    onAddBudgetEstimate(activeHotel, nights, getNightly(activeHotel) * nights);
                    setActiveHotel(null);
                  }}
                >
                  + Add to Budget Planner
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
