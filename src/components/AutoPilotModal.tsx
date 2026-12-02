import React, { useState } from 'react';
import { AutomationSettings } from '../services/api';

interface AutoPilotModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AutomationSettings;
  onUpdateSettings: (patch: Partial<AutomationSettings>) => Promise<void> | void;
  onRunFullAutoPilot: () => Promise<{
    milestonesAdded: number;
    budgetItemsScaled: number;
    rsvpRemindersSent: number;
    recommendedResort: string;
    bookedVendorCount: number;
  } | null>;
}

export const AutoPilotModal: React.FC<AutoPilotModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onRunFullAutoPilot,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [lastSummary, setLastSummary] = useState<{
    milestonesAdded: number;
    budgetItemsScaled: number;
    rsvpRemindersSent: number;
    recommendedResort: string;
    bookedVendorCount: number;
  } | null>(null);

  if (!isOpen) return null;

  const handleRunAll = async () => {
    setIsRunning(true);
    const summary = await onRunFullAutoPilot();
    setLastSummary(summary);
    setIsRunning(false);
  };

  const rules: Array<{
    key: keyof Pick<
      AutomationSettings,
      'autoSyncBudget' | 'autoTimeline' | 'autoRsvpReminders' | 'autoConciergeReplies' | 'autoStoreSync'
    >;
    title: string;
    desc: string;
  }> = [
    {
      key: 'autoTimeline',
      title: 'Auto-Generate & Sync Timeline',
      desc: 'Builds countdown milestones automatically whenever your wedding date or venue changes.',
    },
    {
      key: 'autoSyncBudget',
      title: 'Auto-Scale Catering & Guest Budget',
      desc: 'Automatically updates per-guest quantities when RSVPs or guest capacity changes.',
    },
    {
      key: 'autoRsvpReminders',
      title: 'Auto-RSVP Follow-Up Reminders',
      desc: 'Drafts and sends polite reminder messages to awaiting guests.',
    },
    {
      key: 'autoConciergeReplies',
      title: 'Auto-Concierge & Vendor Replies',
      desc: 'Instant responses with quotes & availability inside WhatsApp Messenger.',
    },
    {
      key: 'autoStoreSync',
      title: 'Auto-Log Boutique Orders & Bookings',
      desc: 'Adds purchased attire to Budget Planner and salon fittings to Calendar automatically.',
    },
  ];

  return (
    <div className="invite-modal-backdrop" onClick={onClose}>
      <div
        className="invite-modal-shell"
        style={{ maxWidth: '560px', padding: '24px 26px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="invite-modal-top" style={{ marginBottom: '16px' }}>
          <div>
            <h3 className="dash-box-title" style={{ fontSize: '18px' }}>
              Wedding Auto-Pilot
            </h3>
            <p style={{ fontSize: '12px', color: '#718096', marginTop: '2px' }}>
              Keep your timeline, budget, RSVPs, honeymoon, and concierge chats synced automatically.
            </p>
          </div>
          <button
            type="button"
            className="dash-clean-btn"
            onClick={onClose}
            style={{ padding: '6px 12px' }}
          >
            Close
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
          {rules.map((rule) => {
            const enabled = settings[rule.key];
            return (
              <label
                key={rule.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: enabled ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                  backgroundColor: enabled ? '#ECFDF5' : '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#1A202C' }}>
                    {rule.title}
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#4A5568', marginTop: '2px' }}>
                    {rule.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => onUpdateSettings({ [rule.key]: e.target.checked })}
                  style={{ width: '18px', height: '18px', accentColor: '#059669', cursor: 'pointer', flexShrink: 0 }}
                />
              </label>
            );
          })}
        </div>

        {lastSummary && (
          <div
            style={{
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '16px',
              fontSize: '12.5px',
              color: '#065F46',
              lineHeight: 1.5,
            }}
          >
            <strong>Full Auto-Pilot Complete:</strong> Added {lastSummary.milestonesAdded} milestones, scaled{' '}
            {lastSummary.budgetItemsScaled} budget line item(s), sent {lastSummary.rsvpRemindersSent} RSVP reminder(s),
            booked {lastSummary.bookedVendorCount} core vendors, and shortlisted {lastSummary.recommendedResort}.
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '11.5px', color: '#718096' }}>
            {settings.lastAutoRun
              ? `Last synced ${new Date(settings.lastAutoRun).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Ready to sync all modules'}
          </span>
          <button
            type="button"
            className="dash-gold-btn"
            disabled={isRunning}
            onClick={handleRunAll}
            style={{ padding: '10px 18px', fontSize: '13px' }}
          >
            {isRunning ? 'Automating...' : 'Automate Everything Now'}
          </button>
        </div>
      </div>
    </div>
  );
};
