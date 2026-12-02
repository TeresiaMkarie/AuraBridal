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
  const [activePhoto, setActivePhoto] = useState(vendor.image);

  // Short 2-3 word highlight tags (crisp and not wordy)
  const tags = [
    vendor.category,
    vendor.leadTime.replace(' advance booking', '').replace(' recommended', ''),
    'Verified Partner',
    vendor.location.split(',')[0],
  ];

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', animation: 'fadeIn 0.2s ease', paddingBottom: '32px' }}>
      {/* Top Bar: Back & Save */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
        }}
      >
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
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Back to Vendors</span>
        </button>

        <button
          type="button"
          onClick={() => setIsSaved(!isSaved)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: isSaved ? '#FEF3C7' : '#FFFFFF',
            border: isSaved ? '1px solid #FCD34D' : '1px solid #E2E8F0',
            color: isSaved ? '#92400E' : '#64748B',
            borderRadius: '8px',
            padding: '8px 14px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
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
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Main Profile Showcase Card (Minimal, Clean, Professional) */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #EDF2F7',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '320px 1fr',
            gap: '28px',
            padding: '24px',
            alignItems: 'center',
          }}
        >
          {/* Main Visual */}
          <div
            style={{
              position: 'relative',
              borderRadius: '12px',
              overflow: 'hidden',
              height: '270px',
              backgroundColor: '#1E293B',
            }}
          >
            <img
              src={activePhoto}
              alt={vendor.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }}
            />
            <span
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                backgroundColor: 'rgba(200, 157, 53, 0.95)',
                color: '#FFFFFF',
                fontSize: '10.5px',
                fontWeight: 700,
                letterSpacing: '0.8px',
                padding: '3px 9px',
                borderRadius: '20px',
              }}
            >
              {vendor.match}
            </span>
          </div>

          {/* Core Info */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  color: '#C89D35',
                }}
              >
                {vendor.category}
              </span>
              <span style={{ color: '#CBD5E1' }}>&bull;</span>
              <span style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600 }}>
                Verified Partner
              </span>
            </div>

            <h1
              style={{
                fontFamily: 'Cinzel, Georgia, serif',
                fontSize: '26px',
                fontWeight: 600,
                color: '#0F172A',
                margin: '0 0 8px 0',
                letterSpacing: '0.5px',
              }}
            >
              {vendor.name}
            </h1>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '13px',
                color: '#64748B',
                marginBottom: '16px',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ color: '#1E293B', fontWeight: 600 }}>
                <span style={{ color: '#F59E0B' }}>★</span> {vendor.rating.toFixed(2)} ({vendor.reviewCount})
              </span>
              <span>&bull;</span>
              <span>{vendor.location}</span>
              <span>&bull;</span>
              <span style={{ fontWeight: 600, color: '#C89D35' }}>{vendor.price}</span>
            </div>

            {/* Clean Tag Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}>
              {tags.map((tag, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    color: '#475569',
                    fontSize: '11px',
                    fontWeight: 500,
                    padding: '3px 9px',
                    borderRadius: '6px',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="dash-gold-btn"
                onClick={() => onMessage(vendor.name)}
                style={{
                  padding: '9px 20px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Message</span>
              </button>

              <button
                type="button"
                onClick={() => onBook(vendor.name)}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  padding: '9px 18px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#1E293B',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
              >
                Book Consultation
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Portfolio Gallery (Visual Focus, Zero Wordiness) */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: '#64748B', marginBottom: '8px' }}>
          Portfolio Showcase
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
          {vendor.portfolio.slice(0, 4).map((imgUrl, i) => (
            <div
              key={i}
              onClick={() => setActivePhoto(imgUrl)}
              style={{
                borderRadius: '8px',
                overflow: 'hidden',
                height: '130px',
                cursor: 'pointer',
                border: activePhoto === imgUrl ? '2.5px solid #C89D35' : '1px solid #E2E8F0',
                transition: 'border-color 0.15s ease',
              }}
            >
              <img src={imgUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ))}
        </div>
      </div>

      {/* Simple, Clean Contact Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 18px',
          backgroundColor: '#FAF8F5',
          borderRadius: '10px',
          border: '1px solid #EDF2F7',
          fontSize: '12px',
          color: '#64748B',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <span><strong style={{ color: '#334155' }}>Phone:</strong> {vendor.phone}</span>
        <span><strong style={{ color: '#334155' }}>Email:</strong> {vendor.email}</span>
        <span><strong style={{ color: '#334155' }}>Instagram:</strong> {vendor.instagram}</span>
      </div>
    </div>
  );
};
