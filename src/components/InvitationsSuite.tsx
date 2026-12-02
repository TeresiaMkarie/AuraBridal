import React, { useState, useMemo } from 'react';

export interface GuestRSVP {
  id: string;
  name: string;
  party: number;
  event: 'Wedding' | 'Bridal Shower' | 'Both';
  status: 'Attending' | 'Awaiting' | 'Declined';
}

export type InviteThemeKey = 'rose' | 'emerald' | 'azure' | 'champagne';

export interface InviteCardConfig {
  id: 'shower' | 'wedding';
  kicker: string;
  title: string;
  honoree: string;
  dateTime: string;
  venue: string;
  dressCode: string;
  note: string;
  theme: InviteThemeKey;
}

interface InvitationsSuiteProps {
  firstName: string;
  partnerName: string;
  weddingDate: string;
  venue: string;
  guests: GuestRSVP[];
  onAddGuest: (guest: { name: string; party: number; event: GuestRSVP['event']; status?: GuestRSVP['status'] }) => Promise<void> | void;
  onUpdateGuestStatus: (id: string, status: GuestRSVP['status']) => Promise<void> | void;
  onDeleteGuest: (id: string) => Promise<void> | void;
  onAutoRemindAwaiting?: () => Promise<void> | void;
  onToast: (msg: string) => void;
}

const INVITE_THEMES: Record<
  InviteThemeKey,
  {
    name: string;
    swatch: string;
    bannerBg: string;
    surfaceBg: string;
    accentColor: string;
    headingColor: string;
    borderColor: string;
    buttonBg: string;
  }
> = {
  rose: {
    name: 'Rose Peony',
    swatch: '#EC4899',
    bannerBg: 'linear-gradient(135deg, #FFF1F2 0%, #FCE7F3 52%, #FEF3C7 100%)',
    surfaceBg: '#FFFDFD',
    accentColor: '#BE185D',
    headingColor: '#4C0519',
    borderColor: '#FBCFE8',
    buttonBg: '#BE185D',
  },
  emerald: {
    name: 'Emerald Garden',
    swatch: '#059669',
    bannerBg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 50%, #FEF3C7 100%)',
    surfaceBg: '#FCFFFE',
    accentColor: '#059669',
    headingColor: '#064E3B',
    borderColor: '#A7F3D0',
    buttonBg: '#059669',
  },
  azure: {
    name: 'Riviera Sky',
    swatch: '#0284C7',
    bannerBg: 'linear-gradient(135deg, #EFF6FF 0%, #E0F2FE 52%, #EDE9FE 100%)',
    surfaceBg: '#FCFDFF',
    accentColor: '#0369A1',
    headingColor: '#0C4A6E',
    borderColor: '#BAE6FD',
    buttonBg: '#0284C7',
  },
  champagne: {
    name: 'Champagne Gold',
    swatch: '#C89D35',
    bannerBg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 55%, #FCE7F3 100%)',
    surfaceBg: '#FFFEFA',
    accentColor: '#B4831D',
    headingColor: '#451A03',
    borderColor: '#FDE68A',
    buttonBg: '#C89D35',
  },
};

export const InvitationsSuite: React.FC<InvitationsSuiteProps> = ({
  firstName,
  partnerName,
  weddingDate,
  venue,
  guests,
  onAddGuest,
  onUpdateGuestStatus,
  onDeleteGuest,
  onAutoRemindAwaiting,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'all' | 'shower' | 'wedding' | 'rsvp'>('all');
  const [guestSearch, setGuestSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | GuestRSVP['status']>('All');
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestParty, setNewGuestParty] = useState<number>(1);
  const [newGuestEvent, setNewGuestEvent] = useState<GuestRSVP['event']>('Wedding');

  const storageKey = 'aura_invite_configs_v1';
  const defaultConfigs: Record<'shower' | 'wedding', InviteCardConfig> = {
    shower: {
      id: 'shower',
      kicker: 'Bridal Shower',
      title: 'Champagne & Pearls',
      honoree: `In honor of ${firstName}`,
      dateTime: 'Sat, 14 November 2026 · 2:00 PM',
      venue: 'Karen Country Club, Nairobi',
      dressCode: 'Soft Blush & Pearls',
      note: 'Join us for an afternoon of garden tea, champagne toasts, and celebration before the big day.',
      theme: 'rose',
    },
    wedding: {
      id: 'wedding',
      kicker: 'Wedding Ceremony',
      title: `${firstName} & ${partnerName || 'David'}`,
      honoree: 'Together with their families',
      dateTime: `${weddingDate || '12 December 2026'} · 11:00 AM`,
      venue: venue || 'Karen Blixen Coffee Garden, Nairobi',
      dressCode: 'Black Tie & Garden Couture',
      note: 'We joyfully invite you to share in our vows, dinner under the stars, and evening celebration.',
      theme: 'emerald',
    },
  };

  const [configs, setConfigs] = useState<Record<'shower' | 'wedding', InviteCardConfig>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return { ...defaultConfigs, ...JSON.parse(saved) };
    } catch {}
    return defaultConfigs;
  });

  const [previewCardId, setPreviewCardId] = useState<'shower' | 'wedding' | null>(null);
  const [previewMode, setPreviewMode] = useState<'card' | 'rsvpTest'>('card');
  const [testRsvpName, setTestRsvpName] = useState('');
  const [testRsvpStatus, setTestRsvpStatus] = useState<GuestRSVP['status']>('Attending');

  const updateCardConfig = (cardId: 'shower' | 'wedding', patch: Partial<InviteCardConfig>) => {
    setConfigs((prev) => {
      const next = {
        ...prev,
        [cardId]: { ...prev[cardId], ...patch },
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleCopyShareLink = async (card: InviteCardConfig) => {
    const slug = card.id === 'shower' ? 'bridal-shower' : 'wedding-ceremony';
    const url = `${window.location.origin}/?invite=${slug}&couple=${encodeURIComponent(firstName)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
    } catch {}
    onToast(`${card.kicker} invitation link copied to clipboard`);
  };

  const handleCreateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuestName.trim()) return;
    await onAddGuest({
      name: newGuestName.trim(),
      party: Math.max(1, Number(newGuestParty) || 1),
      event: newGuestEvent,
    });
    setNewGuestName('');
    setNewGuestParty(1);
  };

  const handleSimulateGuestRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testRsvpName.trim() || !previewCardId) return;
    await onAddGuest({
      name: testRsvpName.trim(),
      party: 1,
      event: previewCardId === 'shower' ? 'Bridal Shower' : 'Wedding',
      status: testRsvpStatus,
    });
    setTestRsvpName('');
    onToast(`RSVP recorded for ${testRsvpName.trim()} (${testRsvpStatus})`);
    setPreviewMode('card');
  };

  const counts = useMemo(() => {
    const attending = guests.filter((g) => g.status === 'Attending').reduce((s, g) => s + g.party, 0);
    const awaiting = guests.filter((g) => g.status === 'Awaiting').reduce((s, g) => s + g.party, 0);
    const declined = guests.filter((g) => g.status === 'Declined').reduce((s, g) => s + g.party, 0);
    return { attending, awaiting, declined, totalParties: guests.length };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      const matchesStatus = statusFilter === 'All' || g.status === statusFilter;
      const matchesSearch = !guestSearch.trim() || g.name.toLowerCase().includes(guestSearch.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [guests, statusFilter, guestSearch]);

  const activeCards: InviteCardConfig[] = useMemo(() => {
    const weddingCard: InviteCardConfig = {
      ...configs.wedding,
      title: configs.wedding.title || `${firstName} & ${partnerName || 'David'}`,
      dateTime: configs.wedding.dateTime || `${weddingDate} · 11:00 AM`,
      venue: configs.wedding.venue || venue,
    };
    if (subTab === 'shower') return [configs.shower];
    if (subTab === 'wedding') return [weddingCard];
    if (subTab === 'all') return [configs.shower, weddingCard];
    return [];
  }, [subTab, configs, firstName, partnerName, weddingDate, venue]);

  const previewCard = previewCardId
    ? previewCardId === 'wedding'
      ? { ...configs.wedding, venue: configs.wedding.venue || venue }
      : configs.shower
    : null;

  return (
    <section className="dash-section">
      {/* Clean Header & Segmented Controls */}
      <div className="dash-section-header" style={{ marginBottom: '22px' }}>
        <div>
          <h2 className="dash-section-title">Invitations &amp; Guest Responses</h2>
          <p className="dash-section-subtitle">
            Style colorful digital stationery, share interactive invites, and manage live RSVPs.
          </p>
        </div>

        <div className="dash-subtabs" role="tablist" aria-label="Invitation views">
          <button
            type="button"
            className={`dash-subtab-btn ${subTab === 'all' ? 'active' : ''}`}
            onClick={() => setSubTab('all')}
          >
            All Suites
          </button>
          <button
            type="button"
            className={`dash-subtab-btn ${subTab === 'shower' ? 'active' : ''}`}
            onClick={() => setSubTab('shower')}
          >
            Bridal Shower
          </button>
          <button
            type="button"
            className={`dash-subtab-btn ${subTab === 'wedding' ? 'active' : ''}`}
            onClick={() => setSubTab('wedding')}
          >
            Wedding Card
          </button>
          <button
            type="button"
            className={`dash-subtab-btn ${subTab === 'rsvp' ? 'active' : ''}`}
            onClick={() => setSubTab('rsvp')}
          >
            Guest List &amp; RSVP
          </button>
        </div>
      </div>

      {/* AIRY COLORFUL INVITATION CARDS (Shown cleanly without stuffing the table beneath on All) */}
      {subTab !== 'rsvp' && (
        <>
          <div
            className={activeCards.length === 1 ? 'invite-single-grid' : 'invite-aesthetic-grid'}
          >
            {activeCards.map((card) => {
              const t = INVITE_THEMES[card.theme];
              return (
                <article
                  key={card.id}
                  className="invite-editorial-card"
                  style={{
                    backgroundColor: t.surfaceBg,
                    borderColor: t.borderColor,
                  }}
                >
                  {/* Watercolor Botanical Banner Artwork */}
                  <div className="invite-art-banner" style={{ background: t.bannerBg }}>
                    <div className="invite-art-header-row">
                      <span className="invite-art-kicker" style={{ color: t.accentColor }}>
                        {card.kicker}
                      </span>
                      <div className="invite-theme-dots" title="Switch card palette">
                        {(Object.keys(INVITE_THEMES) as InviteThemeKey[]).map((key) => (
                          <button
                            key={key}
                            type="button"
                            aria-label={`Use ${INVITE_THEMES[key].name} palette`}
                            onClick={() => updateCardConfig(card.id, { theme: key })}
                            className={`invite-swatch-btn ${card.theme === key ? 'selected' : ''}`}
                            style={{ backgroundColor: INVITE_THEMES[key].swatch }}
                            title={INVITE_THEMES[key].name}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="invite-monogram-crest" style={{ color: t.accentColor, borderColor: t.borderColor }}>
                      {card.id === 'shower' ? (
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M12 3c2.5 3.5 5 6 5 9a5 5 0 1 1-10 0c0-3 2.5-5.5 5-9z" />
                          <path d="M12 17v4" />
                          <path d="M9 21h6" />
                        </svg>
                      ) : (
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <circle cx="9.5" cy="12" r="5" />
                          <circle cx="14.5" cy="12" r="5" />
                          <path d="M12 5.5l1-2h-2l1 2z" />
                        </svg>
                      )}
                    </div>

                    <h3 className="invite-art-title" style={{ color: t.headingColor }}>
                      {card.title}
                    </h3>
                    <p className="invite-art-honoree" style={{ color: t.accentColor }}>
                      {card.honoree}
                    </p>
                  </div>

                  {/* Clean Open Details (Zero Nested Grey Boxes) */}
                  <div className="invite-art-body">
                    <div className="invite-meta-line">
                      <span>{card.dateTime}</span>
                    </div>
                    <div className="invite-meta-venue">
                      {card.venue}
                    </div>
                    <div className="invite-meta-dress">
                      Dress Code &middot; {card.dressCode}
                    </div>

                    <div className="invite-art-actions">
                      <button
                        type="button"
                        className="dash-gold-btn"
                        style={{ backgroundColor: t.buttonBg }}
                        onClick={() => {
                          setPreviewMode('card');
                          setPreviewCardId(card.id);
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span>Customize &amp; Preview</span>
                      </button>

                      <button
                        type="button"
                        className="dash-clean-btn"
                        onClick={() => handleCopyShareLink(card)}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px', verticalAlign: '-2px' }}>
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        Copy Invite Link
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Spacious RSVP Overview Strip (keeps All uncluttered while linking directly to Guest List) */}
          <div className="invite-rsvp-summary-bar">
            <div className="invite-rsvp-metrics">
              <div className="invite-rsvp-stat">
                <span className="invite-rsvp-num" style={{ color: '#059669' }}>{counts.attending}</span>
                <span className="invite-rsvp-lbl">Attending</span>
              </div>
              <div className="invite-rsvp-divider" />
              <div className="invite-rsvp-stat">
                <span className="invite-rsvp-num" style={{ color: '#D97706' }}>{counts.awaiting}</span>
                <span className="invite-rsvp-lbl">Awaiting</span>
              </div>
              <div className="invite-rsvp-divider" />
              <div className="invite-rsvp-stat">
                <span className="invite-rsvp-num" style={{ color: '#DC2626' }}>{counts.declined}</span>
                <span className="invite-rsvp-lbl">Declined</span>
              </div>
              <div className="invite-rsvp-divider" />
              <div className="invite-rsvp-stat">
                <span className="invite-rsvp-num">{counts.totalParties}</span>
                <span className="invite-rsvp-lbl">Invited Parties</span>
              </div>
            </div>

            <button
              type="button"
              className="dash-clean-btn"
              onClick={() => setSubTab('rsvp')}
            >
              Manage Guest List &amp; RSVPs &rarr;
            </button>
          </div>
        </>
      )}

      {/* DEDICATED INTERACTIVE RSVP MANAGER */}
      {subTab === 'rsvp' && (
        <div className="dash-rsvp-box">
          <div className="dash-rsvp-header">
            <div>
              <h3 className="dash-sub-title">Guest List &amp; Live RSVPs</h3>
              <p className="dash-sub-text">
                {counts.attending} Attending &middot; {counts.awaiting} Awaiting &middot; {counts.declined} Declined
              </p>
            </div>

            <form onSubmit={handleCreateGuest} className="dash-add-guest-form" style={{ flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Guest or couple name..."
                value={newGuestName}
                onChange={(e) => setNewGuestName(e.target.value)}
                className="dash-input"
                style={{ minWidth: '190px' }}
              />
              <select
                aria-label="Party size"
                value={newGuestParty}
                onChange={(e) => setNewGuestParty(Number(e.target.value))}
                className="dash-select"
              >
                <option value={1}>1 Guest</option>
                <option value={2}>2 Guests</option>
                <option value={3}>3 Guests</option>
                <option value={4}>4 Guests</option>
              </select>
              <select
                aria-label="Event"
                value={newGuestEvent}
                onChange={(e) => setNewGuestEvent(e.target.value as GuestRSVP['event'])}
                className="dash-select"
              >
                <option value="Wedding">Wedding</option>
                <option value="Bridal Shower">Bridal Shower</option>
                <option value="Both">Both Events</option>
              </select>
              <button type="submit" className="dash-gold-btn">
                + Add Guest
              </button>
            </form>
          </div>

          {/* Interactive Search & Filter Toolbar */}
          <div className="invite-rsvp-toolbar">
            <input
              type="text"
              placeholder="Search guest list..."
              value={guestSearch}
              onChange={(e) => setGuestSearch(e.target.value)}
              className="dash-input"
              style={{ maxWidth: '240px', width: '100%' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {onAutoRemindAwaiting && counts.awaiting > 0 && (
                <button
                  type="button"
                  className="dash-clean-btn"
                  style={{ padding: '6px 12px', fontSize: '12px', color: '#059669', borderColor: '#A7F3D0', backgroundColor: '#ECFDF5' }}
                  onClick={onAutoRemindAwaiting}
                >
                  Auto-Remind Awaiting ({counts.awaiting})
                </button>
              )}
              <div className="dash-subtabs">
                {(['All', 'Attending', 'Awaiting', 'Declined'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`dash-subtab-btn ${statusFilter === st ? 'active' : ''}`}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Guest Name</th>
                  <th>Party</th>
                  <th>Event</th>
                  <th>RSVP Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuests.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: '#718096' }}>
                      No guests match your filter. Add a guest above to get started.
                    </td>
                  </tr>
                ) : (
                  filteredGuests.map((g) => (
                    <tr key={g.id}>
                      <td style={{ fontWeight: 600, color: '#1A202C' }}>{g.name}</td>
                      <td>{g.party}</td>
                      <td>
                        <span className="dash-tag-event">{g.event}</span>
                      </td>
                      <td>
                        <select
                          aria-label={`RSVP status for ${g.name}`}
                          value={g.status}
                          onChange={(e) => onUpdateGuestStatus(g.id, e.target.value as GuestRSVP['status'])}
                          className={`invite-status-select status-${g.status.toLowerCase()}`}
                        >
                          <option value="Attending">Attending</option>
                          <option value="Awaiting">Awaiting</option>
                          <option value="Declined">Declined</option>
                        </select>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="invite-remove-btn"
                          onClick={() => onDeleteGuest(g.id)}
                          title="Remove guest"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* WEB 2.0 INTERACTIVE INVITATION STUDIO & PREVIEW MODAL */}
      {previewCard && (
        <div className="invite-modal-backdrop" onClick={() => setPreviewCardId(null)}>
          <div className="invite-modal-shell" onClick={(e) => e.stopPropagation()}>
            <div className="invite-modal-top">
              <div>
                <h3 className="dash-box-title">Invitation Studio &middot; {previewCard.kicker}</h3>
                <p style={{ fontSize: '12px', color: '#718096', marginTop: '2px' }}>
                  Customize colors and text live, or test the interactive guest RSVP experience.
                </p>
              </div>
              <button
                type="button"
                className="dash-clean-btn"
                onClick={() => setPreviewCardId(null)}
                style={{ padding: '6px 12px' }}
              >
                Close
              </button>
            </div>

            <div className="invite-modal-grid">
              {/* Left: Live Rendered Digital Invitation */}
              <div
                className="invite-modal-preview-pane"
                style={{ background: INVITE_THEMES[previewCard.theme].bannerBg }}
              >
                <div
                  className="invite-modal-paper"
                  style={{ borderColor: INVITE_THEMES[previewCard.theme].borderColor }}
                >
                  <span
                    className="invite-art-kicker"
                    style={{ color: INVITE_THEMES[previewCard.theme].accentColor }}
                  >
                    {previewCard.kicker}
                  </span>

                  <h4
                    className="invite-modal-paper-title"
                    style={{ color: INVITE_THEMES[previewCard.theme].headingColor }}
                  >
                    {previewCard.title}
                  </h4>
                  <p
                    className="invite-art-honoree"
                    style={{ color: INVITE_THEMES[previewCard.theme].accentColor, marginBottom: '16px' }}
                  >
                    {previewCard.honoree}
                  </p>

                  <p className="invite-modal-paper-note">{previewCard.note}</p>

                  <div className="invite-modal-paper-meta">
                    <div>{previewCard.dateTime}</div>
                    <div style={{ fontWeight: 600, color: '#1A202C' }}>{previewCard.venue}</div>
                    <div>Dress Code: {previewCard.dressCode}</div>
                  </div>

                  {previewMode === 'card' ? (
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '18px' }}>
                      <button
                        type="button"
                        className="dash-gold-btn"
                        style={{ backgroundColor: INVITE_THEMES[previewCard.theme].buttonBg }}
                        onClick={() => setPreviewMode('rsvpTest')}
                      >
                        Try Interactive RSVP
                      </button>
                      <button
                        type="button"
                        className="dash-clean-btn"
                        onClick={() => handleCopyShareLink(previewCard)}
                      >
                        Copy Link
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSimulateGuestRsvp} className="invite-test-rsvp-form">
                      <input
                        type="text"
                        placeholder="Enter guest name..."
                        value={testRsvpName}
                        onChange={(e) => setTestRsvpName(e.target.value)}
                        className="dash-input"
                        required
                      />
                      <select
                        value={testRsvpStatus}
                        onChange={(e) => setTestRsvpStatus(e.target.value as GuestRSVP['status'])}
                        className="dash-select"
                      >
                        <option value="Attending">Joyfully Accepts</option>
                        <option value="Declined">Regretfully Declines</option>
                      </select>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="submit"
                          className="dash-gold-btn"
                          style={{ flex: 1, backgroundColor: INVITE_THEMES[previewCard.theme].buttonBg }}
                        >
                          Submit RSVP
                        </button>
                        <button
                          type="button"
                          className="dash-clean-btn"
                          onClick={() => setPreviewMode('card')}
                        >
                          Back
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Right: Live Customizer Controls */}
              <div className="invite-modal-editor">
                <div>
                  <label className="invite-editor-label">Palette Theme</label>
                  <div className="invite-theme-pills">
                    {(Object.keys(INVITE_THEMES) as InviteThemeKey[]).map((key) => {
                      const theme = INVITE_THEMES[key];
                      const active = previewCard.theme === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updateCardConfig(previewCard.id, { theme: key })}
                          className={`invite-theme-choice ${active ? 'active' : ''}`}
                          style={active ? { borderColor: theme.swatch, backgroundColor: '#F8FAFC' } : undefined}
                        >
                          <span className="invite-theme-dot" style={{ backgroundColor: theme.swatch }} />
                          <span>{theme.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="invite-editor-label">Card Headline</label>
                  <input
                    type="text"
                    className="dash-input"
                    style={{ width: '100%' }}
                    value={previewCard.title}
                    onChange={(e) => updateCardConfig(previewCard.id, { title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="invite-editor-label">Date &amp; Time</label>
                  <input
                    type="text"
                    className="dash-input"
                    style={{ width: '100%' }}
                    value={previewCard.dateTime}
                    onChange={(e) => updateCardConfig(previewCard.id, { dateTime: e.target.value })}
                  />
                </div>

                <div>
                  <label className="invite-editor-label">Venue Location</label>
                  <input
                    type="text"
                    className="dash-input"
                    style={{ width: '100%' }}
                    value={previewCard.venue}
                    onChange={(e) => updateCardConfig(previewCard.id, { venue: e.target.value })}
                  />
                </div>

                <div>
                  <label className="invite-editor-label">Dress Code</label>
                  <input
                    type="text"
                    className="dash-input"
                    style={{ width: '100%' }}
                    value={previewCard.dressCode}
                    onChange={(e) => updateCardConfig(previewCard.id, { dressCode: e.target.value })}
                  />
                </div>

                <div>
                  <label className="invite-editor-label">Personal Invitation Note</label>
                  <textarea
                    rows={2}
                    className="dash-input"
                    style={{ width: '100%', resize: 'vertical' }}
                    value={previewCard.note}
                    onChange={(e) => updateCardConfig(previewCard.id, { note: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
