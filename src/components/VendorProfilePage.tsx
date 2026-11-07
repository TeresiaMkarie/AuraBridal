import React, { useState } from 'react';
import { VendorItem } from '../data/vendors';

interface VendorProfilePageProps {
  vendor: VendorItem;
  onBack: () => void;
  onMessage: (vendorName: string) => void;
  onBook: (vendorName: string) => void;
}

export const VendorProfilePage: React.FC<VendorProfilePageProps> = ({
  vendor,
  onBack,
  onMessage,
  onBook,
}) => {
  const [isSaved, setIsSaved] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [activePhoto, setActivePhoto] = useState(vendor.image);

  const handleInquire = () => {
    onMessage(vendor.name);
  };

  const handleSaveToggle = () => {
    setIsSaved(!isSaved);
  };

  // Concise brief description (clean and not wordy)
  const shortBio = vendor.about.split('.')[0] + '.' + (vendor.about.split('.')[1] ? ' ' + vendor.about.split('.')[1] + '.' : '');

  // 4 curated essential offerings
  const essentialServices = vendor.services.slice(0, 4);

  // Single featured review (clean & uncluttered)
  const featuredReview = vendor.reviews[0];

  return (
    <div className="dash-section" style={{ padding: '0 4px', animation: 'fadeIn 0.2s ease' }}>
      {/* Top Navigation & Breadcrumbs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          paddingBottom: '16px',
          borderBottom: '1px solid #E2E8F0',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              padding: '8px 16px',
              fontSize: '12.5px',
              fontWeight: 600,
              color: '#334155',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#F8FAFC';
              e.currentTarget.style.borderColor = '#94A3B8';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#FFFFFF';
              e.currentTarget.style.borderColor = '#CBD5E1';
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Vendors</span>
          </button>

          <div style={{ fontSize: '12px', color: '#64748B' }}>
            <span>Directory</span>
            <span style={{ margin: '0 6px' }}>/</span>
            <span>{vendor.category}</span>
            <span style={{ margin: '0 6px' }}>/</span>
            <span style={{ color: '#0F172A', fontWeight: 600 }}>{vendor.name}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveToggle}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: isSaved ? '#FEF3C7' : '#FFFFFF',
            border: isSaved ? '1px solid #FCD34D' : '1px solid #E2E8F0',
            color: isSaved ? '#92400E' : '#475569',
            borderRadius: '8px',
            padding: '8px 14px',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill={isSaved ? '#F59E0B' : 'none'}
            stroke={isSaved ? '#F59E0B' : 'currentColor'}
            strokeWidth="2"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l8.72-8.72 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <span>{isSaved ? 'Shortlisted' : 'Save to Shortlist'}</span>
        </button>
      </div>

      {inquirySent && (
        <div
          style={{
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            padding: '12px 18px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '13px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Message routed to {vendor.name}! Our Atelier concierge has notified their lead stylist.</span>
        </div>
      )}

      {/* Main Profile Header Card (Professional, Minimal, Split Layout) */}
      <div
        className="dash-card-box"
        style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: '32px',
          padding: '28px',
          marginBottom: '24px',
          alignItems: 'start',
        }}
      >
        {/* Left Column: Visual Showcase */}
        <div>
          <div
            style={{
              position: 'relative',
              borderRadius: '12px',
              overflow: 'hidden',
              height: '320px',
              boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
              backgroundColor: '#1E293B',
            }}
          >
            <img
              src={activePhoto}
              alt={vendor.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <span
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                backgroundColor: 'rgba(200, 157, 53, 0.95)',
                color: '#FFFFFF',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.8px',
                padding: '4px 10px',
                borderRadius: '20px',
                backdropFilter: 'blur(4px)',
              }}
            >
              {vendor.match}
            </span>
          </div>

          {/* Mini Thumbnail Row */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
            {vendor.portfolio.slice(0, 4).map((imgUrl, i) => (
              <div
                key={i}
                onClick={() => setActivePhoto(imgUrl)}
                style={{
                  flex: 1,
                  height: '52px',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  border: activePhoto === imgUrl ? '2px solid #C89D35' : '1px solid #E2E8F0',
                  opacity: activePhoto === imgUrl ? 1 : 0.75,
                  transition: 'all 0.15s ease',
                }}
              >
                <img src={imgUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Clean Professional Details */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '1.2px',
                  textTransform: 'uppercase',
                  color: '#C89D35',
                  backgroundColor: '#FEF9EE',
                  padding: '3px 10px',
                  borderRadius: '4px',
                  border: '1px solid #FDE68A',
                }}
              >
                {vendor.category}
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  color: '#059669',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                Verified Atelier Partner
              </span>
            </div>

            <h1
              style={{
                fontFamily: 'Cinzel, Georgia, serif',
                fontSize: '28px',
                fontWeight: 600,
                color: '#0F172A',
                margin: '0 0 8px 0',
                letterSpacing: '0.5px',
              }}
            >
              {vendor.name}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', color: '#64748B', marginBottom: '16px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#1E293B', fontWeight: 600 }}>
                <span style={{ color: '#F59E0B' }}>★</span> {vendor.rating.toFixed(2)} ({vendor.reviewCount} Reviews)
              </span>
              <span>&bull;</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {vendor.location}
              </span>
              <span>&bull;</span>
              <span style={{ fontWeight: 600, color: '#0F172A' }}>{vendor.price}</span>
            </div>

            <p style={{ fontSize: '14px', lineHeight: '1.7', color: '#475569', margin: '0 0 24px 0', maxWidth: '640px' }}>
              {shortBio}
            </p>
          </div>

          {/* Action Row */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
            <button
              type="button"
              className="dash-gold-btn"
              onClick={handleInquire}
              style={{
                padding: '11px 24px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Message Artisan</span>
            </button>

            <button
              type="button"
              onClick={() => onBook(vendor.name)}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                padding: '11px 22px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#1E293B',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
            >
              Request Consultation
            </button>
          </div>
        </div>
      </div>

      {/* 4 Clean Metric Cards (Scannable, Not Wordy) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div className="dash-card-box" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, color: '#94A3B8', marginBottom: '4px' }}>
            Booking Lead Time
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>
            {vendor.leadTime}
          </div>
        </div>

        <div className="dash-card-box" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, color: '#94A3B8', marginBottom: '4px' }}>
            Artisan Experience
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>
            {vendor.experience}
          </div>
        </div>

        <div className="dash-card-box" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, color: '#94A3B8', marginBottom: '4px' }}>
            Studio Phone
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>
            {vendor.phone}
          </div>
        </div>

        <div className="dash-card-box" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, color: '#94A3B8', marginBottom: '4px' }}>
            Instagram &amp; Email
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#C89D35' }}>
            {vendor.instagram}
          </div>
        </div>
      </div>

      {/* Lower Section: 2 Columns (Services & Featured Testimonial) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', marginBottom: '32px' }}>
        {/* Core Services (Clean Checklist, Not Congested) */}
        <div className="dash-card-box" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: '#64748B', margin: '0 0 16px 0' }}>
            Signature Inclusions
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {essentialServices.map((service, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    backgroundColor: '#FEF3C7',
                    color: '#B45309',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  ✓
                </span>
                <span style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                  {service}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Featured Testimonial */}
        {featuredReview && (
          <div className="dash-card-box" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', backgroundColor: '#FAF9F6' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700, color: '#C89D35' }}>
                  Bride Testimonial
                </span>
                <span style={{ color: '#F59E0B', fontSize: '13px' }}>★★★★★</span>
              </div>
              <p style={{ margin: '0 0 16px 0', fontSize: '14px', fontStyle: 'italic', color: '#334155', lineHeight: '1.7' }}>
                &ldquo;{featuredReview.comment}&rdquo;
              </p>
            </div>
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px' }}>
              <div style={{ fontWeight: 600, fontSize: '13px', color: '#0F172A' }}>
                {featuredReview.author}
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                {featuredReview.role} &bull; {featuredReview.date}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
