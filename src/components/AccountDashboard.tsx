import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, BudgetItem } from '../types';
import { ALL_VENDORS, VendorItem } from '../data/vendors';
import { VendorProfilePage } from './VendorProfilePage';
import { WeddingBudgetPlanner } from './WeddingBudgetPlanner';
import {
  apiGetBudget,
  apiUpdateTargetBudget,
  apiAddBudgetItem,
  apiUpdateBudgetItem,
  apiDeleteBudgetItem,
  apiApplyCalculatorBudget,
  apiGetRsvps,
  apiAddRsvp,
  apiUpdateRsvpStatus,
  apiDeleteRsvp,
  apiUpdateProfile,
  apiGetMessages,
  apiCreateOrGetThread,
  apiSendMessage,
  apiMarkThreadRead,
  apiDeleteChatMessage,
  apiTriggerAutoReply,
  apiGetMilestones,
  apiAddMilestone,
  apiToggleMilestone,
  apiDeleteMilestone,
  apiAutoGenerateTimeline,
  apiGetAutomationSettings,
  apiUpdateAutomationSettings,
  apiRunFullAutoPilot,
  apiAutoSyncBudget,
  apiAutoSendRsvpReminders,
  apiAutoMatchHoneymoon,
  AutomationSettings,
  ChatThreadItem,
  DirectoryUser,
  getStoredToken,
} from '../services/api';
import { InvitationsSuite, GuestRSVP } from './InvitationsSuite';
import { HoneymoonExplorer } from './HoneymoonExplorer';
import { WhatsAppMessenger } from './WhatsAppMessenger';
import { AutoPilotModal } from './AutoPilotModal';
import { HoneymoonHotel } from '../data/honeymoonHotels';

interface AccountDashboardProps {
  user: UserProfile;
  syncVersion?: number;
  onBackToStore: () => void;
  onLogout: () => void;
  onOpenBooking: () => void;
  onUpdateUser?: (updated: UserProfile) => void;
}

interface TimelineMilestone {
  id: string;
  date: string;
  title: string;
  location: string;
  completed: boolean;
  category?: string;
}

const VendorCardImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [isPortrait, setIsPortrait] = useState(false);

  return (
    <div className="dash-vendor-img-wrap">
      {isPortrait && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="dash-vendor-img-bg"
          referrerPolicy="no-referrer"
        />
      )}
      <img
        src={src}
        alt={alt}
        className={`dash-vendor-img ${isPortrait ? 'dash-vendor-img-contain' : ''}`}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalHeight > img.naturalWidth) {
            setIsPortrait(true);
          } else {
            setIsPortrait(false);
          }
        }}
      />
    </div>
  );
};

export const AccountDashboard: React.FC<AccountDashboardProps> = ({
  user,
  syncVersion = 0,
  onBackToStore,
  onLogout,
  onOpenBooking,
  onUpdateUser,
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'vendors' | 'honeymoon' | 'budget' | 'schedule' | 'messages' | 'setting' | 'profile' | 'invitations'>('dashboard');
  const [vendorPage, setVendorPage] = useState<number>(1);
  const [selectedVendor, setSelectedVendor] = useState<VendorItem | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [isAutoPilotOpen, setIsAutoPilotOpen] = useState(false);
  const [typingThreadId, setTypingThreadId] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setCopyFeedback(msg);
    setTimeout(() => setCopyFeedback((curr) => (curr === msg ? null : curr)), 3000);
  };

  // Profile management states
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [profileName, setProfileName] = useState(user.name);
  const [profileEmail, setProfileEmail] = useState(user.email);
  const [profileRole, setProfileRole] = useState(user.role || 'Bride');
  const [profileWeddingDate, setProfileWeddingDate] = useState(user.weddingDate || '12 December 2026');
  const [profilePartner, setProfilePartner] = useState(user.partnerName || 'David Kamau');
  const [profileVenue, setProfileVenue] = useState(user.venue || 'Karen Blixen Coffee Garden, Nairobi');
  const [profileAvatar, setProfileAvatar] = useState<string | undefined>(user.avatarUrl);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showCuratedAvatars, setShowCuratedAvatars] = useState(false);

  // Full App Automation Settings (SQLite + localStorage fallback)
  const autoStorageKey = `aura_automation_${user.email}`;
  const DEFAULT_AUTOMATION: AutomationSettings = {
    autoSyncBudget: true,
    autoTimeline: true,
    autoRsvpReminders: true,
    autoConciergeReplies: true,
    autoStoreSync: true,
    guestCapacity: 184,
    bookedVendorIds: ['v1', 'v5', 'v9'],
    lastAutoRun: null,
  };
  const [automation, setAutomation] = useState<AutomationSettings>(() => {
    try {
      const saved = localStorage.getItem(autoStorageKey);
      if (saved) return { ...DEFAULT_AUTOMATION, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_AUTOMATION;
  });

  // Wedding settings state (interactive)
  const [settingCapacity, setSettingCapacity] = useState<string>(() => {
    try {
      return localStorage.getItem('aura_guest_capacity') || '184';
    } catch {
      return '184';
    }
  });
  const [settingRsvpNotify, setSettingRsvpNotify] = useState<boolean>(true);
  const [settingFittingRemind, setSettingFittingRemind] = useState<boolean>(true);

  React.useEffect(() => {
    setProfileName(user.name);
    setProfileEmail(user.email);
    setProfileRole(user.role || 'Bride');
    setProfileWeddingDate(user.weddingDate || '12 December 2026');
    setProfilePartner(user.partnerName || 'David Kamau');
    setProfileVenue(user.venue || 'Karen Blixen Coffee Garden, Nairobi');
    setProfileAvatar(user.avatarUrl);
  }, [user]);

  useEffect(() => {
    let active = true;
    if (getStoredToken()) {
      apiGetAutomationSettings().then((s) => {
        if (active && s) {
          setAutomation(s);
          setSettingCapacity(String(s.guestCapacity || 184));
          try {
            localStorage.setItem(autoStorageKey, JSON.stringify(s));
          } catch {}
        }
      });
    }
    return () => {
      active = false;
    };
  }, [autoStorageKey, syncVersion]);

  const handleUpdateAutomation = async (patch: Partial<AutomationSettings>) => {
    const next = { ...automation, ...patch };
    setAutomation(next);
    try {
      localStorage.setItem(autoStorageKey, JSON.stringify(next));
    } catch {}
    if (getStoredToken()) {
      const saved = await apiUpdateAutomationSettings(patch);
      if (saved) {
        setAutomation(saved);
        try {
          localStorage.setItem(autoStorageKey, JSON.stringify(saved));
        } catch {}
      }
    }
  };

  const syncProfileChanges = async (updated: UserProfile) => {
    if (onUpdateUser) onUpdateUser(updated);
    if (getStoredToken()) {
      try {
        await apiUpdateProfile(updated);
        if (automation.autoTimeline) {
          const freshMilestones = await apiGetMilestones();
          if (freshMilestones) persistMilestonesLocal(freshMilestones);
        }
      } catch {}
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const result = reader.result as string;
        setProfileAvatar(result);
        await syncProfileChanges({
          ...user,
          name: profileName,
          email: profileEmail,
          role: profileRole,
          weddingDate: profileWeddingDate,
          partnerName: profilePartner,
          venue: profileVenue,
          avatarUrl: result,
        });
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await syncProfileChanges({
      ...user,
      name: profileName.trim() || user.name,
      email: profileEmail.trim() || user.email,
      role: profileRole,
      weddingDate: profileWeddingDate,
      partnerName: profilePartner,
      venue: profileVenue,
      avatarUrl: profileAvatar,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericCap = Math.max(10, Number(settingCapacity) || 184);
    try {
      localStorage.setItem('aura_guest_capacity', String(numericCap));
    } catch {}
    await handleUpdateAutomation({ guestCapacity: numericCap });
    await syncProfileChanges({
      ...user,
      weddingDate: profileWeddingDate.trim() || user.weddingDate,
      venue: profileVenue.trim() || user.venue,
      partnerName: profilePartner.trim() || user.partnerName,
    });
    if (automation.autoSyncBudget && getStoredToken()) {
      const synced = await apiAutoSyncBudget();
      if (synced?.budget) {
        setTargetBudget(synced.budget.targetBudget);
        setBudgetItems(synced.budget.items);
        persistBudgetLocal(synced.budget.targetBudget, synced.budget.items);
      }
    }
    showNotice('Preferences saved & modules automatically synced!');
  };

  // Guests RSVP list (SQLite + localStorage fallback)
  const DEFAULT_GUESTS: GuestRSVP[] = [
    { id: '1', name: 'Wanjiku & Brian Kamau', party: 2, event: 'Both', status: 'Attending' },
    { id: '2', name: 'Dr. Amina Mohamed', party: 1, event: 'Wedding', status: 'Attending' },
    { id: '3', name: 'David & Sharon Omondi', party: 2, event: 'Wedding', status: 'Attending' },
    { id: '4', name: 'Grace Muthoni', party: 1, event: 'Bridal Shower', status: 'Attending' },
    { id: '5', name: 'Kevin Mutua', party: 2, event: 'Wedding', status: 'Awaiting' },
    { id: '6', name: 'Faith Chebet', party: 1, event: 'Bridal Shower', status: 'Awaiting' },
    { id: '7', name: 'Marcus Otieno', party: 1, event: 'Wedding', status: 'Declined' },
  ];

  const rsvpStorageKey = `aura_rsvps_${user.email}`;
  const [guests, setGuests] = useState<GuestRSVP[]>(() => {
    try {
      const saved = localStorage.getItem(rsvpStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_GUESTS;
  });

  useEffect(() => {
    let active = true;
    if (getStoredToken()) {
      apiGetRsvps().then((rows) => {
        if (active && Array.isArray(rows) && rows.length > 0) {
          const mapped: GuestRSVP[] = rows.map((r: any) => ({
            id: String(r.id),
            name: r.name,
            party: Number(r.party || 1),
            event: (r.event as GuestRSVP['event']) || 'Wedding',
            status: (r.status as GuestRSVP['status']) || 'Awaiting',
          }));
          setGuests(mapped);
          try {
            localStorage.setItem(rsvpStorageKey, JSON.stringify(mapped));
          } catch {}
        }
      });
    }
    return () => {
      active = false;
    };
  }, [rsvpStorageKey]);

  const persistGuests = (next: GuestRSVP[]) => {
    setGuests(next);
    try {
      localStorage.setItem(rsvpStorageKey, JSON.stringify(next));
    } catch {}
  };

  const handleAddGuestRsvp = async (guest: { name: string; party: number; event: GuestRSVP['event']; status?: GuestRSVP['status'] }) => {
    const initialStatus: GuestRSVP['status'] = guest.status || 'Awaiting';
    const tempId = 'rsvp_' + Date.now();
    const optimistic: GuestRSVP = { id: tempId, name: guest.name, party: guest.party, event: guest.event, status: initialStatus };
    const next = [optimistic, ...guests];
    persistGuests(next);
    showNotice(`Added ${guest.name} (${initialStatus})`);

    if (getStoredToken()) {
      try {
        const saved = await apiAddRsvp({ name: guest.name, party: guest.party, event: guest.event, status: initialStatus });
        if (saved?.id) {
          setGuests((prev) => {
            const updated = prev.map((g) => (g.id === tempId ? { ...g, id: String(saved.id) } : g));
            try {
              localStorage.setItem(rsvpStorageKey, JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }
        if (automation.autoSyncBudget) {
          const freshBudget = await apiGetBudget();
          if (freshBudget) {
            setTargetBudget(freshBudget.targetBudget);
            setBudgetItems(freshBudget.items);
            persistBudgetLocal(freshBudget.targetBudget, freshBudget.items);
          }
        }
      } catch {}
    }
  };

  const handleUpdateGuestStatus = async (id: string, status: GuestRSVP['status']) => {
    const next = guests.map((g) => (g.id === id ? { ...g, status } : g));
    persistGuests(next);
    showNotice(`Updated RSVP status to ${status}`);
    if (getStoredToken()) {
      try {
        await apiUpdateRsvpStatus(id, status);
        if (automation.autoSyncBudget) {
          const freshBudget = await apiGetBudget();
          if (freshBudget) {
            setTargetBudget(freshBudget.targetBudget);
            setBudgetItems(freshBudget.items);
            persistBudgetLocal(freshBudget.targetBudget, freshBudget.items);
          }
        }
      } catch {}
    }
  };

  const handleDeleteGuestRsvp = async (id: string) => {
    const next = guests.filter((g) => g.id !== id);
    persistGuests(next);
    showNotice('Removed guest from list');
    if (getStoredToken()) {
      try {
        await apiDeleteRsvp(id);
        if (automation.autoSyncBudget) {
          const freshBudget = await apiGetBudget();
          if (freshBudget) {
            setTargetBudget(freshBudget.targetBudget);
            setBudgetItems(freshBudget.items);
            persistBudgetLocal(freshBudget.targetBudget, freshBudget.items);
          }
        }
      } catch {}
    }
  };

  // Interactive WhatsApp-Style Messages (SQLite + real-time polling + localStorage fallback)
  const msgStorageKey = `aura_whatsapp_threads_${user.email}`;
  const DEFAULT_THREADS: ChatThreadItem[] = [
    {
      id: 't1',
      peerEmail: 'david.kamau@aura.co.ke',
      contact: profilePartner || 'David Kamau',
      role: 'Groom · Partner',
      initial: (profilePartner || 'D').charAt(0).toUpperCase(),
      color: '#059669',
      statusText: 'Online',
      unreadCount: 1,
      messages: [
        {
          id: 'm1',
          sender: 'them',
          type: 'text',
          text: 'Hey love! Just checked out Alfajiri Villas in Diani and The Ridge Cabin — which one feels more like our vibe?',
          time: '09:42 AM',
          status: 'read',
        },
        {
          id: 'm1b',
          sender: 'them',
          type: 'image',
          text: 'Look at this sunset view by the pool for our honeymoon shortlist.',
          imageData: '/images/real-wedding-ravello.jpg',
          time: '09:43 AM',
          status: 'read',
        },
      ],
    },
    {
      id: 't2',
      peerEmail: 'elena.vance@aura.co.ke',
      contact: 'Elena Vance',
      role: 'Lead Bridal Stylist',
      initial: 'E',
      color: '#C89D35',
      avatarUrl: '/images/real-wedding-paris.jpg',
      statusText: 'Last seen today at 2:15 PM',
      unreadCount: 0,
      messages: [
        {
          id: 'm2',
          sender: 'them',
          type: 'text',
          text: 'Your silk tulle veil has arrived from our Paris atelier! Share any inspiration photos with me anytime.',
          time: 'Yesterday',
          status: 'read',
        },
      ],
    },
    {
      id: 't3',
      peerEmail: 'wanjiku.events@aura.co.ke',
      contact: 'Wanjiku Events',
      role: 'Wedding Coordinator',
      initial: 'W',
      color: '#0284C7',
      statusText: 'Online',
      unreadCount: 0,
      messages: [
        {
          id: 'm3',
          sender: 'them',
          type: 'text',
          text: 'Floral moodboard for Karen Blixen Coffee Garden is updated. Let me know what you think!',
          time: '2 days ago',
          status: 'read',
        },
      ],
    },
  ];

  const [threads, setThreads] = useState<ChatThreadItem[]>(() => {
    try {
      const saved = localStorage.getItem(msgStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((t) => t && Array.isArray(t.messages))) {
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_THREADS;
  });
  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUser[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id || 't1');

  const persistThreadsLocal = (next: ChatThreadItem[]) => {
    setThreads(next);
    try {
      localStorage.setItem(msgStorageKey, JSON.stringify(next));
    } catch {}
  };

  useEffect(() => {
    let active = true;
    const syncMessages = async () => {
      if (!getStoredToken()) return;
      const res = await apiGetMessages();
      if (active && res && Array.isArray(res.threads) && res.threads.length > 0) {
        persistThreadsLocal(res.threads);
        setDirectoryUsers(res.directory || []);
        setActiveThreadId((curr) => (res.threads.some((t) => t.id === curr) ? curr : res.threads[0].id));
      }
    };
    syncMessages();
    const timer = setInterval(syncMessages, 3500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [msgStorageKey, syncVersion]);

  const handleSelectChatThread = async (threadId: string) => {
    setActiveThreadId(threadId);
    setThreads((prev) => {
      const updated = prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t));
      try {
        localStorage.setItem(msgStorageKey, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (getStoredToken()) {
      await apiMarkThreadRead(threadId);
    }
  };

  const handleSendChatMessage = async (
    threadId: string,
    payload: { type: 'text' | 'image'; text: string; imageData?: string; replyTo?: { sender: string; text: string } }
  ) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const tempId = 'msg_' + Date.now();
    const optimistic = {
      id: tempId,
      sender: 'me' as const,
      type: payload.type,
      text: payload.text,
      imageData: payload.imageData,
      replyTo: payload.replyTo,
      time: nowLabel,
      status: 'delivered' as const,
    };

    setThreads((prev) => {
      const next = prev.map((t) =>
        t.id === threadId ? { ...t, messages: [...(t.messages || []), optimistic] } : t
      );
      try {
        localStorage.setItem(msgStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (getStoredToken()) {
      try {
        const saved = await apiSendMessage(threadId, { ...payload, timeLabel: nowLabel });
        if (saved) {
          setThreads((prev) => {
            const next = prev.map((t) =>
              t.id === threadId
                ? { ...t, messages: (t.messages || []).map((m) => (m.id === tempId ? saved : m)) }
                : t
            );
            try {
              localStorage.setItem(msgStorageKey, JSON.stringify(next));
            } catch {}
            return next;
          });
        }

        // Trigger smart automated concierge/vendor reply when enabled
        if (automation.autoConciergeReplies) {
          const targetThread = threads.find((t) => t.id === threadId);
          if (!targetThread?.peerUserId) {
            setTypingThreadId(threadId);
            setTimeout(async () => {
              const replyMsg = await apiTriggerAutoReply(threadId);
              setTypingThreadId((curr) => (curr === threadId ? null : curr));
              if (replyMsg) {
                setThreads((prev) => {
                  const next = prev.map((t) =>
                    t.id === threadId
                      ? { ...t, messages: [...(t.messages || []), replyMsg] }
                      : t
                  );
                  try {
                    localStorage.setItem(msgStorageKey, JSON.stringify(next));
                  } catch {}
                  return next;
                });
              }
            }, 750);
          }
        }
      } catch {}
    } else if (automation.autoConciergeReplies) {
      // Offline/local smart auto-reply fallback
      setTypingThreadId(threadId);
      setTimeout(() => {
        setTypingThreadId((curr) => (curr === threadId ? null : curr));
        const localReply = {
          id: 'msg_auto_' + Date.now(),
          sender: 'them' as const,
          type: 'text' as const,
          text: `Thanks ${firstName}! Noted for ${profileWeddingDate} at ${profileVenue}.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'read' as const,
        };
        setThreads((prev) => {
          const next = prev.map((t) =>
            t.id === threadId ? { ...t, messages: [...(t.messages || []), localReply] } : t
          );
          try {
            localStorage.setItem(msgStorageKey, JSON.stringify(next));
          } catch {}
          return next;
        });
      }, 700);
    }
  };

  const handleCreateOrOpenThread = async (contact: {
    peerUserId?: string;
    peerEmail?: string;
    contactName: string;
    contactRole?: string;
    avatarColor?: string;
    avatarUrl?: string;
    initialGreeting?: string;
  }): Promise<string> => {
    const existingLocal = threads.find(
      (t) =>
        (contact.peerUserId && t.peerUserId === contact.peerUserId) ||
        t.contact.toLowerCase() === contact.contactName.toLowerCase()
    );

    if (getStoredToken()) {
      const serverThread = await apiCreateOrGetThread(contact);
      if (serverThread) {
        const withoutDup = threads.filter((t) => t.id !== serverThread.id);
        persistThreadsLocal([serverThread, ...withoutDup]);
        setActiveThreadId(serverThread.id);
        return serverThread.id;
      }
    }

    if (existingLocal) {
      setActiveThreadId(existingLocal.id);
      return existingLocal.id;
    }

    const newThread: ChatThreadItem = {
      id: 'thr_' + Date.now(),
      peerUserId: contact.peerUserId,
      peerEmail: contact.peerEmail,
      contact: contact.contactName,
      role: contact.contactRole || 'Wedding Contact',
      initial: contact.contactName.charAt(0).toUpperCase(),
      color: contact.avatarColor || '#059669',
      avatarUrl: contact.avatarUrl,
      statusText: 'Online',
      unreadCount: 0,
      messages: contact.initialGreeting
        ? [
            {
              id: 'm_init_' + Date.now(),
              sender: 'them',
              type: 'text',
              text: contact.initialGreeting,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: 'read',
            },
          ]
        : [],
    };
    persistThreadsLocal([newThread, ...threads]);
    setActiveThreadId(newThread.id);
    return newThread.id;
  };

  const handleDeleteChatMessage = async (threadId: string, msgId: string) => {
    persistThreadsLocal(
      threads.map((t) =>
        t.id === threadId ? { ...t, messages: t.messages.filter((m) => m.id !== msgId) } : t
      )
    );
    if (getStoredToken()) {
      await apiDeleteChatMessage(threadId, msgId);
    }
  };

  // Interactive Timeline / Calendar Milestones (SQLite + localStorage fallback)
  const timelineStorageKey = `aura_timeline_${user.email}`;
  const DEFAULT_MILESTONES: TimelineMilestone[] = [
    { id: 'ms1', date: 'Sat · 01:30 PM', title: 'Cake Tasting & Veil Fitting', location: 'Karen Atelier', completed: false },
    { id: 'ms2', date: 'Tue · 09:00 AM', title: 'Floral Design & Silhouette Review', location: 'Westlands Suite', completed: false },
    { id: 'ms3', date: '14 Nov 2026', title: 'Bridal Shower · Champagne & Pearls', location: 'Karen Country Club', completed: true },
    { id: 'ms4', date: user.weddingDate || '12 Dec 2026', title: 'Official Wedding Ceremony', location: user.venue || 'Karen Blixen Coffee Garden, Nairobi', completed: false },
  ];
  const [milestones, setMilestones] = useState<TimelineMilestone[]>(() => {
    try {
      const saved = localStorage.getItem(timelineStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_MILESTONES;
  });
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');
  const [newMilestoneLocation, setNewMilestoneLocation] = useState('');

  const persistMilestonesLocal = (next: TimelineMilestone[]) => {
    setMilestones(next);
    try {
      localStorage.setItem(timelineStorageKey, JSON.stringify(next));
    } catch {}
  };

  useEffect(() => {
    let active = true;
    if (getStoredToken()) {
      apiGetMilestones().then((rows) => {
        if (active && Array.isArray(rows) && rows.length > 0) {
          persistMilestonesLocal(rows);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [timelineStorageKey, syncVersion]);

  const handleToggleMilestone = async (id: string) => {
    persistMilestonesLocal(milestones.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m)));
    if (getStoredToken()) {
      await apiToggleMilestone(id);
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    const tempId = 'ms_' + Date.now();
    const dateLabel = newMilestoneDate.trim() || 'Upcoming';
    const titleLabel = newMilestoneTitle.trim();
    const locLabel = newMilestoneLocation.trim() || 'Nairobi';
    const item: TimelineMilestone = {
      id: tempId,
      date: dateLabel,
      title: titleLabel,
      location: locLabel,
      completed: false,
    };
    persistMilestonesLocal([item, ...milestones]);
    setNewMilestoneTitle('');
    setNewMilestoneDate('');
    setNewMilestoneLocation('');
    showNotice('Milestone added to your wedding timeline');

    if (getStoredToken()) {
      const saved = await apiAddMilestone({ date: dateLabel, title: titleLabel, location: locLabel });
      if (saved) {
        setMilestones((prev) => {
          const updated = prev.map((m) => (m.id === tempId ? saved : m));
          try {
            localStorage.setItem(timelineStorageKey, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
    }
  };

  const handleDeleteMilestone = async (id: string) => {
    persistMilestonesLocal(milestones.filter((m) => m.id !== id));
    if (getStoredToken()) {
      await apiDeleteMilestone(id);
    }
  };

  const handleAutoGenerateTimeline = async () => {
    if (getStoredToken()) {
      const res = await apiAutoGenerateTimeline();
      if (res?.milestones) {
        persistMilestonesLocal(res.milestones);
        showNotice(
          res.added > 0
            ? `Auto-generated ${res.added} timeline milestone(s) for ${profileWeddingDate}`
            : `Timeline synced with ${profileWeddingDate}`
        );
        return;
      }
    }
    showNotice('Wedding timeline synced!');
  };

  const attendingCount = guests.filter((g) => g.status === 'Attending').reduce((acc, g) => acc + g.party, 0);
  const awaitingCount = guests.filter((g) => g.status === 'Awaiting').reduce((acc, g) => acc + g.party, 0);
  const pendingMilestoneCount = milestones.filter((m) => !m.completed).length;

  const firstName = user.name.split(' ')[0] || 'Alexandra';

  // Live Wedding Countdown (derived dynamically from weddingDate)
  const daysLeftLabel = useMemo(() => {
    const parsed = new Date(profileWeddingDate);
    if (Number.isNaN(parsed.getTime())) return 'Upcoming';
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfWedding = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    const diffDays = Math.round((startOfWedding.getTime() - startOfToday.getTime()) / 86400000);
    if (diffDays > 1) return `${diffDays} days left`;
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === 0) return 'Wedding Day!';
    return `${Math.abs(diffDays)} days since`;
  }, [profileWeddingDate]);

  // Wedding Budget Planner State (persisted via SQLite API + localStorage fallback)
  const DEFAULT_BUDGET_ITEMS: BudgetItem[] = [
    { id: 'b1', name: 'Catering & Reception', category: 'Venue & Catering', unitPrice: 150, quantity: 120, allocated: 18000, spent: 6000, status: 'Deposit' },
    { id: 'b2', name: 'Venue Hire', category: 'Venue & Catering', unitPrice: 4500, quantity: 1, allocated: 4500, spent: 2500, status: 'Deposit' },
    { id: 'b3', name: 'Couture Gown & Veil', category: 'Attire', unitPrice: 6500, quantity: 1, allocated: 6500, spent: 6500, status: 'Paid' },
    { id: 'b4', name: 'Photography & Video', category: 'Media', unitPrice: 4800, quantity: 1, allocated: 4800, spent: 1500, status: 'Deposit' },
    { id: 'b5', name: 'Florals & Decor', category: 'Decor', unitPrice: 4200, quantity: 1, allocated: 4200, spent: 1200, status: 'Deposit' },
    { id: 'b6', name: 'Jewelry & Rings', category: 'Accessories', unitPrice: 3200, quantity: 1, allocated: 3200, spent: 3200, status: 'Paid' },
    { id: 'b7', name: 'Music & MC', category: 'Entertainment', unitPrice: 2200, quantity: 1, allocated: 2200, spent: 0, status: 'Pending' },
    { id: 'b8', name: 'Invitations & Cake', category: 'Stationery & Cake', unitPrice: 1800, quantity: 1, allocated: 1800, spent: 500, status: 'Deposit' },
  ];

  const budgetStorageKey = `aura_budget_${user.email}`;
  const [targetBudget, setTargetBudget] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(budgetStorageKey);
      if (saved) return JSON.parse(saved).targetBudget ?? 45200;
    } catch {}
    return 45200;
  });

  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>(() => {
    try {
      const saved = localStorage.getItem(budgetStorageKey);
      if (saved) return JSON.parse(saved).items ?? DEFAULT_BUDGET_ITEMS;
    } catch {}
    return DEFAULT_BUDGET_ITEMS;
  });

  useEffect(() => {
    let active = true;
    apiGetBudget().then((data) => {
      if (active && data) {
        setTargetBudget(data.targetBudget);
        setBudgetItems(data.items);
        try {
          localStorage.setItem(budgetStorageKey, JSON.stringify(data));
        } catch {}
      }
    });
    return () => {
      active = false;
    };
  }, [user.email, budgetStorageKey, syncVersion]);

  const persistBudgetLocal = (nextTarget: number, nextItems: BudgetItem[]) => {
    try {
      localStorage.setItem(budgetStorageKey, JSON.stringify({ targetBudget: nextTarget, items: nextItems }));
    } catch {}
  };

  const handleUpdateTargetBudget = async (val: number) => {
    setTargetBudget(val);
    persistBudgetLocal(val, budgetItems);
    await apiUpdateTargetBudget(val);
    setCopyFeedback('Target budget updated');
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  const handleAddBudgetItem = async (item: { name: string; category: string; unitPrice: number; quantity: number; spent: number }) => {
    const allocated = item.unitPrice * item.quantity;
    const status: BudgetItem['status'] = item.spent >= allocated && allocated > 0 ? 'Paid' : item.spent > 0 ? 'Deposit' : 'Pending';
    const tempItem: BudgetItem = {
      id: 'b_' + Date.now(),
      name: item.name,
      category: item.category,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      allocated,
      spent: item.spent,
      status,
    };
    const next = [...budgetItems, tempItem];
    setBudgetItems(next);
    persistBudgetLocal(targetBudget, next);

    const saved = await apiAddBudgetItem({ ...item, status });
    if (saved) {
      setBudgetItems((prev) => {
        const updated = prev.map((x) => (x.id === tempItem.id ? saved : x));
        persistBudgetLocal(targetBudget, updated);
        return updated;
      });
    }
  };

  const handleUpdateBudgetItem = async (id: string, updates: Partial<BudgetItem>) => {
    const targetItem = budgetItems.find((i) => i.id === id);
    if (!targetItem) return;

    const unitPrice = updates.unitPrice !== undefined ? updates.unitPrice : targetItem.unitPrice;
    const quantity = updates.quantity !== undefined ? updates.quantity : targetItem.quantity;
    const allocated = unitPrice * quantity;
    const spent = updates.spent !== undefined ? updates.spent : targetItem.spent;
    const status: BudgetItem['status'] = updates.status
      ? updates.status
      : spent >= allocated && allocated > 0
      ? 'Paid'
      : spent > 0
      ? 'Deposit'
      : 'Pending';

    const updatedItemPayload: Partial<BudgetItem> = { ...updates, unitPrice, quantity, spent, status };

    setBudgetItems((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, ...updates, unitPrice, quantity, allocated, spent, status } : item
      );
      persistBudgetLocal(targetBudget, next);
      return next;
    });

    await apiUpdateBudgetItem(id, updatedItemPayload);
  };

  const handleDeleteBudgetItem = async (id: string) => {
    const next = budgetItems.filter((i) => i.id !== id);
    setBudgetItems(next);
    persistBudgetLocal(targetBudget, next);
    await apiDeleteBudgetItem(id);
  };

  const handleApplyCalculatorBudget = async (
    newTarget: number,
    newItems: Array<{ name: string; category: string; unitPrice: number; quantity: number }>
  ) => {
    const localItems: BudgetItem[] = newItems.map((it, idx) => ({
      id: `b_calc_${Date.now()}_${idx}`,
      name: it.name,
      category: it.category,
      unitPrice: it.unitPrice,
      quantity: it.quantity,
      allocated: it.unitPrice * it.quantity,
      spent: 0,
      status: 'Pending',
    }));
    setTargetBudget(newTarget);
    setBudgetItems(localItems);
    persistBudgetLocal(newTarget, localItems);

    const serverRes = await apiApplyCalculatorBudget(newTarget, newItems);
    if (serverRes) {
      setTargetBudget(serverRes.targetBudget);
      setBudgetItems(serverRes.items);
      persistBudgetLocal(serverRes.targetBudget, serverRes.items);
    }
    setCopyFeedback('Estimated budget applied to your planner!');
    setTimeout(() => setCopyFeedback(null), 3000);
  };

  const totalBudgetEstimated = useMemo(() => budgetItems.reduce((acc, i) => acc + i.allocated, 0), [budgetItems]);
  const totalBudgetPaid = useMemo(() => budgetItems.reduce((acc, i) => acc + i.spent, 0), [budgetItems]);
  const budgetCommittedPct = targetBudget > 0 ? Math.min(100, Math.round((totalBudgetEstimated / targetBudget) * 100)) : 0;

  // Dynamic Wedding Readiness Progress (%) computed from real modules
  const completionPct = useMemo(() => {
    const msTotal = milestones.length || 1;
    const msDone = milestones.filter((m) => m.completed).length;
    const milestoneScore = (msDone / msTotal) * 40;

    const settledCount = budgetItems.filter((i) => i.status === 'Paid' || i.status === 'Deposit').length;
    const budgetScore = budgetItems.length > 0 ? (settledCount / budgetItems.length) * 30 : 15;

    const respondedGuests = guests.filter((g) => g.status !== 'Awaiting').length;
    const rsvpScore = guests.length > 0 ? (respondedGuests / guests.length) * 20 : 10;

    const vendorScore = Math.min(1, automation.bookedVendorIds.length / 4) * 10;
    return Math.min(100, Math.max(15, Math.round(milestoneScore + budgetScore + rsvpScore + vendorScore)));
  }, [milestones, budgetItems, guests, automation.bookedVendorIds]);

  const upcomingMilestones = useMemo(() => {
    const pending = milestones.filter((m) => !m.completed);
    return (pending.length > 0 ? pending : milestones).slice(0, 3);
  }, [milestones]);

  // One-click automation handlers
  const handleRunFullAutoPilot = async () => {
    if (getStoredToken()) {
      const res = await apiRunFullAutoPilot();
      if (res) {
        if (res.automation) {
          setAutomation(res.automation);
          try {
            localStorage.setItem(autoStorageKey, JSON.stringify(res.automation));
          } catch {}
        }
        if (Array.isArray(res.milestones)) persistMilestonesLocal(res.milestones);
        if (res.budget) {
          setTargetBudget(res.budget.targetBudget);
          setBudgetItems(res.budget.items);
          persistBudgetLocal(res.budget.targetBudget, res.budget.items);
        }
        if (Array.isArray(res.threads)) persistThreadsLocal(res.threads);
        showNotice(`Auto-Pilot synced timeline, budget, RSVPs & honeymoon (${res.summary.recommendedResort})!`);
        return res.summary;
      }
    }
    showNotice('Wedding Auto-Pilot synced!');
    return {
      milestonesAdded: 2,
      budgetItemsScaled: 2,
      rsvpRemindersSent: awaitingCount,
      recommendedResort: 'Alfajiri Villas',
      bookedVendorCount: automation.bookedVendorIds.length,
    };
  };

  const handleAutoSyncBudgetGuests = async () => {
    if (getStoredToken()) {
      const res = await apiAutoSyncBudget();
      if (res?.budget) {
        setTargetBudget(res.budget.targetBudget);
        setBudgetItems(res.budget.items);
        persistBudgetLocal(res.budget.targetBudget, res.budget.items);
        showNotice(`Synced catering & guest items to ${res.totalGuests} guests`);
        return;
      }
    }
    showNotice('Budget synced with guest count');
  };

  const handleAutoSendRsvpReminders = async () => {
    if (getStoredToken()) {
      const res = await apiAutoSendRsvpReminders();
      const freshMsgs = await apiGetMessages();
      if (freshMsgs?.threads) persistThreadsLocal(freshMsgs.threads);
      if (res) {
        showNotice(
          res.sentCount > 0
            ? `Sent automated RSVP reminders to ${res.sentCount} guest(s) in Messages`
            : 'All awaiting guests already received reminders'
        );
        return;
      }
    }
    showNotice('RSVP reminders dispatched to awaiting guests');
  };

  const handleAutoMatchHoneymoon = async () => {
    if (getStoredToken()) {
      const res = await apiAutoMatchHoneymoon();
      const [freshBudget, freshMsgs] = await Promise.all([apiGetBudget(), apiGetMessages()]);
      if (freshBudget) {
        setTargetBudget(freshBudget.targetBudget);
        setBudgetItems(freshBudget.items);
        persistBudgetLocal(freshBudget.targetBudget, freshBudget.items);
      }
      if (freshMsgs?.threads) persistThreadsLocal(freshMsgs.threads);
      if (res) {
        handleUpdateAutomation({ bookedVendorIds: res.bookedVendorIds });
        showNotice(`Auto-matched ${res.recommendedResort} to your budget & messaged concierge`);
        return;
      }
    }
    showNotice('Auto-matched top Kenya honeymoon resort to your budget');
  };

  const topOverviewCategories = useMemo(() => {
    const grouped: Record<string, number> = {};
    budgetItems.forEach((i) => {
      grouped[i.category] = (grouped[i.category] || 0) + i.allocated;
    });
    const colors = ['bar-gold', 'bar-blue', 'bar-pink'];
    return Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, val], idx) => ({
        name,
        allocated: val,
        pct: totalBudgetEstimated > 0 ? Math.round((val / totalBudgetEstimated) * 100) : 0,
        colorClass: colors[idx % colors.length],
      }));
  }, [budgetItems, totalBudgetEstimated]);

  const pieGradient = useMemo(() => {
    const p1 = topOverviewCategories[0]?.pct ?? 45;
    const p2 = topOverviewCategories[1]?.pct ?? 30;
    const stop1 = Math.min(100, p1);
    const stop2 = Math.min(100, p1 + p2);
    return `conic-gradient(#C89D35 0% ${stop1}%, #60A5FA ${stop1}% ${stop2}%, #F472B6 ${stop2}% 100%)`;
  }, [topOverviewCategories]);

  const currentVendors = useMemo(() => {
    const start = (vendorPage - 1) * 4;
    return ALL_VENDORS.slice(start, start + 4);
  }, [vendorPage]);

  const handleSelectTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setSelectedVendor(null);
  };

  return (
    <div className="dash-container">
      {/* LEFT SIDEBAR */}
      <aside className="dash-sidebar">
        <div className="dash-logo-box" onClick={onBackToStore} title="Return to Boutique">
          <div className="dash-logo-title">AURA BRIDAL</div>
          <div className="dash-logo-subtitle">Nairobi</div>
        </div>

        <nav className="dash-nav-list">
          <button
            className={`dash-nav-btn ${activeTab === 'dashboard' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('dashboard')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Dashboard</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'budget' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('budget')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            <span>Budget Planner</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'vendors' || selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('vendors')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span>Vendors</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'invitations' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('invitations')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <span>Invitations</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'honeymoon' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('honeymoon')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="M4.93 4.93l1.41 1.41" />
              <path d="M17.66 17.66l1.41 1.41" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="M6.34 17.66l-1.41 1.41" />
              <path d="M19.07 4.93l-1.41 1.41" />
            </svg>
            <span>Honeymoon</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'schedule' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('schedule')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Calendar</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'messages' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('messages')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Messages</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'setting' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('setting')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Settings</span>
          </button>

          <button
            className={`dash-nav-btn ${activeTab === 'profile' && !selectedVendor ? 'active' : ''}`}
            onClick={() => handleSelectTab('profile')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Profile</span>
          </button>
        </nav>

        <div className="dash-sidebar-footer">
          <button type="button" className="dash-store-btn" onClick={onBackToStore}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M19 12H5" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Boutique</span>
          </button>
          <button type="button" className="dash-logout-btn" onClick={onLogout}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="dash-main">
        {selectedVendor ? (
          <VendorProfilePage
            vendor={selectedVendor}
            onBack={() => setSelectedVendor(null)}
            onMessage={async (vendorName) => {
              await handleCreateOrOpenThread({
                contactName: vendorName,
                contactRole: selectedVendor.category,
                avatarColor: '#059669',
                avatarUrl: selectedVendor.image,
                initialGreeting: `Hello ${firstName}! Thank you for reaching out to ${vendorName}. How can we help bring your wedding vision to life?`,
              });
              setSelectedVendor(null);
              setActiveTab('messages');
              showNotice(`Opened chat with ${vendorName}`);
            }}
            onBook={() => {
              const bookedId = selectedVendor.id;
              if (!automation.bookedVendorIds.includes(bookedId)) {
                handleUpdateAutomation({
                  bookedVendorIds: [...automation.bookedVendorIds, bookedId],
                });
              }
              setSelectedVendor(null);
              onOpenBooking();
            }}
          />
        ) : (
          <>
        {copyFeedback && (
          <div className="dash-alert-toast">
            ✓ {copyFeedback}
          </div>
        )}

        {/* TAB 1: AESTHETIC & COLORFUL INVITATIONS SUITE */}
        {activeTab === 'invitations' && (
          <InvitationsSuite
            firstName={firstName}
            partnerName={profilePartner}
            weddingDate={profileWeddingDate}
            venue={profileVenue}
            guests={guests}
            onAddGuest={handleAddGuestRsvp}
            onUpdateGuestStatus={handleUpdateGuestStatus}
            onDeleteGuest={handleDeleteGuestRsvp}
            onAutoRemindAwaiting={handleAutoSendRsvpReminders}
            onToast={showNotice}
          />
        )}

        {/* TAB: DASHBOARD (Simple, Editorial, Well-Arranged Overview) */}
        {activeTab === 'dashboard' && (
          <>
            {/* Clean Editorial Header */}
            <header className="dash-header">
              <div>
                <h1 className="dash-welcome">Welcome back, {firstName}</h1>
              </div>

              <div className="dash-header-right">
                <button
                  type="button"
                  onClick={() => setIsAutoPilotOpen(true)}
                  className="dash-autopilot-btn"
                  title="Configure & run wedding automation"
                >
                  <span className="dash-autopilot-dot" aria-hidden="true" />
                  <span>Auto-Pilot</span>
                </button>

                <div className="dash-progress-wrap">
                  <div className="dash-progress-labels">
                    <span>{daysLeftLabel}</span>
                    <span className="dash-progress-complete">{completionPct}% complete</span>
                  </div>
                  <div className="dash-progress-bar">
                    <div className="dash-progress-fill" style={{ width: `${completionPct}%` }}></div>
                  </div>
                </div>

                <button
                  type="button"
                  className="dash-user-badge"
                  onClick={() => handleSelectTab('profile')}
                  title="View & Edit Profile"
                >
                  <div className="dash-avatar-circle" style={{ overflow: 'hidden' }}>
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      user.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="dash-user-name">{user.name}</div>
                    <div className="dash-user-role">{user.role || 'Bride'} &middot; Nairobi</div>
                  </div>
                </button>
              </div>
            </header>

            {/* Unified 4-Metric Hairline Strip */}
            <section className="dash-kpi-strip" aria-label="Wedding summary metrics">
              <button type="button" className="dash-kpi-cell" onClick={() => handleSelectTab('budget')}>
                <div className="dash-stat-label">Total Budget</div>
                <div className="dash-stat-value">${Math.round(targetBudget).toLocaleString()}</div>
                <div className="dash-stat-sub dash-stat-sub-green">${Math.round(totalBudgetPaid).toLocaleString()} paid</div>
              </button>

              <button type="button" className="dash-kpi-cell" onClick={() => handleSelectTab('vendors')}>
                <div className="dash-stat-label">Booked Salons &amp; Vendors</div>
                <div className="dash-stat-value">{String(automation.bookedVendorIds.length).padStart(2, '0')}</div>
                <div className="dash-stat-sub">{ALL_VENDORS.length} curated partners</div>
              </button>

              <button type="button" className="dash-kpi-cell" onClick={() => handleSelectTab('schedule')}>
                <div className="dash-stat-label">Pending Tasks</div>
                <div className="dash-stat-value">{String(pendingMilestoneCount).padStart(2, '0')}</div>
                <div className="dash-stat-sub">Next: {milestones.find((m) => !m.completed)?.title.split(' ').slice(0, 2).join(' ') || 'All done'}</div>
              </button>

              <button type="button" className="dash-kpi-cell" onClick={() => handleSelectTab('invitations')}>
                <div className="dash-stat-label">Confirmed Guests</div>
                <div className="dash-stat-value">{attendingCount} / {attendingCount + awaitingCount}</div>
                <div className="dash-stat-sub dash-stat-sub-green">RSVP live tracker</div>
              </button>
            </section>

            {/* Clean Invitation Shortcut Strip */}
            <div className="dash-invite-strip" onClick={() => handleSelectTab('invitations')}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1A202C' }}>
                  Digital Invitations &amp; RSVP Tracker
                </div>
                <div style={{ fontSize: '12px', color: '#718096', marginTop: '2px' }}>
                  Manage your Bridal Shower &amp; Wedding invitation cards and guest responses.
                </div>
              </div>
              <button type="button" className="dash-clean-btn">
                View Cards &rarr;
              </button>
            </div>

            {/* 2-Column Workspace: Budget Tracker (with Pie Chart) & Schedule */}
            <div className="dash-overview-grid">
              {/* Budget Tracker with Pie Graph */}
              <div className="dash-card-box" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="dash-box-header">
                  <h2 className="dash-box-title">Budget Tracker</h2>
                  <button type="button" className="dash-link-more" onClick={() => handleSelectTab('budget')}>
                    Open Planner &rarr;
                  </button>
                </div>

                <div className="dash-budget-split" style={{ margin: 'auto 0' }}>
                  <div className="dash-donut-wrap">
                    <div className="dash-donut-visual" style={{ background: pieGradient }}>
                      <div className="dash-donut-center">
                        <span className="dash-donut-val">{budgetCommittedPct}%</span>
                        <span className="dash-donut-sub">Committed</span>
                      </div>
                    </div>
                  </div>

                  <div className="dash-bar-row" style={{ flex: 1, minWidth: 0 }}>
                    {topOverviewCategories.map((cat) => (
                      <div key={cat.name} className="dash-bar-item">
                        <div className="dash-bar-desc">
                          <span>{cat.name}</span>
                          <span>${Math.round(cat.allocated).toLocaleString()} &middot; {cat.pct}%</span>
                        </div>
                        <div className="dash-bar-track">
                          <div className={`dash-bar-fill ${cat.colorClass}`} style={{ width: `${cat.pct}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Upcoming Schedule */}
              <div className="dash-card-box" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="dash-box-header">
                  <h2 className="dash-box-title">Schedule</h2>
                  <button type="button" className="dash-link-more" onClick={() => handleSelectTab('schedule')}>
                    Full Calendar &rarr;
                  </button>
                </div>
                <div className="dash-schedule-list" style={{ flexGrow: 1 }}>
                  {upcomingMilestones.map((m) => (
                    <div
                      key={m.id}
                      className="dash-schedule-item"
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleSelectTab('schedule')}
                    >
                      <div className="dash-schedule-time">{m.date}</div>
                      <div>
                        <div className="dash-schedule-name">{m.title}</div>
                        <div className="dash-schedule-type">{m.location}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="dash-gold-btn btn-full"
                  style={{ marginTop: '14px' }}
                  onClick={onOpenBooking}
                >
                  Book Private Atelier Fitting
                </button>
              </div>
            </div>

            {/* Recommended Vendors */}
            <section className="dash-section" style={{ marginBottom: 0 }}>
              <div className="dash-section-header">
                <div>
                  <h2 className="dash-section-title">Recommended Vendors ({ALL_VENDORS.length})</h2>
                </div>
                <button type="button" className="dash-link-more" onClick={() => handleSelectTab('vendors')}>
                  Explore all &rarr;
                </button>
              </div>

              <div className="dash-vendor-grid-4">
                {currentVendors.map((vendor) => (
                  <div key={vendor.id} className="dash-vendor-card">
                    <VendorCardImage src={vendor.image} alt={vendor.name} />
                    <div className="dash-vendor-body">
                      <div className="dash-vendor-meta">
                        {vendor.category} &middot; {vendor.location}
                      </div>
                      <h3 className="dash-vendor-name">{vendor.name}</h3>
                      <div className="dash-vendor-price">{vendor.price}</div>
                      <button
                        type="button"
                        className="dash-clean-btn btn-full"
                        onClick={() => setSelectedVendor(vendor)}
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="dash-pagination">
                <button
                  type="button"
                  className="dash-page-nav-btn"
                  disabled={vendorPage === 1}
                  onClick={() => setVendorPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                {[1, 2].map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`dash-page-num-btn ${vendorPage === num ? 'active' : ''}`}
                    onClick={() => setVendorPage(num)}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  className="dash-page-nav-btn"
                  disabled={vendorPage === 2}
                  onClick={() => setVendorPage((p) => Math.min(2, p + 1))}
                >
                  Next
                </button>
              </div>
            </section>
          </>
        )}

        {/* TAB: KENYA LUXURY HONEYMOON RESORTS */}
        {activeTab === 'honeymoon' && (
          <HoneymoonExplorer
            onToast={showNotice}
            onMessageConcierge={async (hotel: HoneymoonHotel, nights: number, isResident: boolean) => {
              const rate = isResident ? hotel.residentRateUsd : hotel.nightlyRateUsd;
              const threadId = await handleCreateOrOpenThread({
                contactName: `${hotel.name} Concierge`,
                contactRole: hotel.location,
                avatarColor: '#059669',
                avatarUrl: hotel.image,
                initialGreeting: `Jambo ${firstName}! Welcome to ${hotel.name} in ${hotel.location}. Our ${nights}-night honeymoon package includes: ${hotel.honeymoonPerk}.`,
              });
              await handleSendChatMessage(threadId, {
                type: 'image',
                imageData: hotel.image,
                text: `Hi! We would love to inquire about a ${nights}-night honeymoon stay (${isResident ? 'EA Resident' : 'International'} rate ~$${rate}/night) around ${profileWeddingDate}.`,
              });
              setActiveTab('messages');
              showNotice(`Started chat with ${hotel.name} Concierge`);
            }}
            onAddBudgetEstimate={async (hotel: HoneymoonHotel, nights: number, totalCost: number) => {
              await handleAddBudgetItem({
                name: `Honeymoon · ${hotel.name} (${nights} nights)`,
                category: 'Honeymoon',
                unitPrice: Math.round(totalCost / nights),
                quantity: nights,
                spent: 0,
              });
              showNotice(`Added ${hotel.name} ($${totalCost.toLocaleString()}) to Budget Planner`);
            }}
            onAutoMatchBest={handleAutoMatchHoneymoon}
          />
        )}

        {/* TAB: BUDGET */}
        {activeTab === 'budget' && (
          <WeddingBudgetPlanner
            targetBudget={targetBudget}
            items={budgetItems}
            guestHeadcount={attendingCount + awaitingCount}
            onUpdateTargetBudget={handleUpdateTargetBudget}
            onAddItem={handleAddBudgetItem}
            onUpdateItem={handleUpdateBudgetItem}
            onDeleteItem={handleDeleteBudgetItem}
            onApplyCalculator={handleApplyCalculatorBudget}
            onAutoSyncGuests={handleAutoSyncBudgetGuests}
          />
        )}

        {/* TAB: SCHEDULE & TIMELINE (Interactive) */}
        {activeTab === 'schedule' && (
          <section className="dash-section">
            <div className="dash-section-header">
              <div>
                <h2 className="dash-section-title">Calendar &amp; Timeline</h2>
                <p className="dash-section-subtitle">Check off milestones and auto-generate countdown tasks</p>
              </div>
              <button type="button" className="dash-gold-btn" onClick={handleAutoGenerateTimeline}>
                Auto-Generate Timeline
              </button>
            </div>

            <div className="dash-card-box" style={{ marginBottom: '20px' }}>
              <form onSubmit={handleAddMilestone} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '18px', paddingBottom: '16px', borderBottom: '1px solid #EDF2F7' }}>
                <input
                  type="text"
                  placeholder="Milestone or appointment title..."
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  className="dash-input"
                  style={{ flex: 2, minWidth: '180px' }}
                  required
                />
                <input
                  type="text"
                  placeholder="Date / Time (e.g. 20 Nov · 3 PM)"
                  value={newMilestoneDate}
                  onChange={(e) => setNewMilestoneDate(e.target.value)}
                  className="dash-input"
                  style={{ flex: 1, minWidth: '150px' }}
                />
                <input
                  type="text"
                  placeholder="Location"
                  value={newMilestoneLocation}
                  onChange={(e) => setNewMilestoneLocation(e.target.value)}
                  className="dash-input"
                  style={{ flex: 1, minWidth: '130px' }}
                />
                <button type="submit" className="dash-gold-btn">
                  + Add Milestone
                </button>
              </form>

              <div className="dash-schedule-list">
                {milestones.map((m) => (
                  <div key={m.id} className="dash-schedule-item" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={m.completed}
                        onChange={() => handleToggleMilestone(m.id)}
                        style={{ width: '16px', height: '16px', accentColor: '#059669', cursor: 'pointer' }}
                        aria-label={`Mark ${m.title} complete`}
                      />
                      <div className="dash-schedule-time" style={{ textDecoration: m.completed ? 'line-through' : 'none', opacity: m.completed ? 0.5 : 1 }}>
                        {m.date}
                      </div>
                      <div className="dash-schedule-body" style={{ opacity: m.completed ? 0.55 : 1 }}>
                        <div className="dash-schedule-name" style={{ textDecoration: m.completed ? 'line-through' : 'none' }}>
                          {m.title}
                        </div>
                        <div className="dash-schedule-type">{m.location}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="invite-remove-btn"
                      onClick={() => handleDeleteMilestone(m.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TAB: VENDORS */}
        {activeTab === 'vendors' && (
          <section className="dash-section">
            <div className="dash-section-header">
              <div>
                <h2 className="dash-section-title">Wedding Vendors Directory</h2>
                <p className="dash-section-subtitle">Curated photographers, florists, caterers, and private suites</p>
              </div>
              <button className="dash-gold-btn" onClick={onOpenBooking}>
                + Inquire Vendor
              </button>
            </div>
            <div className="dash-vendor-grid-4">
              {ALL_VENDORS.map((v) => (
                <div key={v.id} className="dash-vendor-card">
                  <VendorCardImage src={v.image} alt={v.name} />
                  <div className="dash-vendor-body">
                    <div className="dash-vendor-meta">{v.category} &middot; {v.location}</div>
                    <h3 className="dash-vendor-name">{v.name}</h3>
                    <div className="dash-vendor-price">{v.price} &middot; {v.match}</div>
                    <button
                      type="button"
                      className="dash-clean-btn btn-full"
                      onClick={() => setSelectedVendor(v)}
                    >
                      View Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB: MESSAGES (WhatsApp-Style Interactive Messenger with Photo Sharing) */}
        {activeTab === 'messages' && (
          <WhatsAppMessenger
            currentUserName={user.name}
            threads={threads}
            activeThreadId={activeThreadId}
            directory={directoryUsers}
            typingThreadId={typingThreadId}
            onSelectThread={handleSelectChatThread}
            onSendMessage={handleSendChatMessage}
            onCreateThread={async (contact) => {
              await handleCreateOrOpenThread(contact);
            }}
            onDeleteMessage={handleDeleteChatMessage}
            onToast={showNotice}
          />
        )}

        {/* TAB: SETTING (Interactive Editable Preferences + Automation Rules) */}
        {activeTab === 'setting' && (
          <section className="dash-section">
            <div className="dash-section-header">
              <div>
                <h2 className="dash-section-title">Wedding Settings &amp; Automation</h2>
                <p className="dash-section-subtitle">Edit wedding details and manage automatic syncing across all tabs</p>
              </div>
              <button type="button" className="dash-gold-btn" onClick={() => setIsAutoPilotOpen(true)}>
                Open Auto-Pilot
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="dash-card-box" style={{ padding: '26px', maxWidth: '640px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4A5568', marginBottom: '6px' }}>Wedding Date</label>
                    <input
                      type="text"
                      value={profileWeddingDate}
                      onChange={(e) => setProfileWeddingDate(e.target.value)}
                      className="dash-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4A5568', marginBottom: '6px' }}>Partner&apos;s Name</label>
                    <input
                      type="text"
                      value={profilePartner}
                      onChange={(e) => setProfilePartner(e.target.value)}
                      className="dash-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4A5568', marginBottom: '6px' }}>Ceremony Venue</label>
                  <input
                    type="text"
                    value={profileVenue}
                    onChange={(e) => setProfileVenue(e.target.value)}
                    className="dash-input"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4A5568', marginBottom: '6px' }}>Target Guest Capacity</label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={settingCapacity}
                    onChange={(e) => setSettingCapacity(e.target.value)}
                    className="dash-input"
                    style={{ width: '100%' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: '1px solid #EDF2F7' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#2D3748', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={automation.autoTimeline}
                      onChange={(e) => handleUpdateAutomation({ autoTimeline: e.target.checked })}
                      style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                    />
                    <span>Auto-generate &amp; sync Calendar timeline when wedding date or venue changes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#2D3748', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={automation.autoSyncBudget}
                      onChange={(e) => handleUpdateAutomation({ autoSyncBudget: e.target.checked })}
                      style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                    />
                    <span>Auto-scale Catering &amp; Stationery budget whenever RSVPs update</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#2D3748', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={automation.autoConciergeReplies}
                      onChange={(e) => handleUpdateAutomation({ autoConciergeReplies: e.target.checked })}
                      style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                    />
                    <span>Enable instant automated vendor &amp; resort concierge replies in Messages</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#2D3748', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={automation.autoStoreSync}
                      onChange={(e) => handleUpdateAutomation({ autoStoreSync: e.target.checked })}
                      style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                    />
                    <span>Automatically log Boutique purchases &amp; salon bookings to Budget and Calendar</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#2D3748', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={settingRsvpNotify && settingFittingRemind}
                      onChange={(e) => {
                        setSettingRsvpNotify(e.target.checked);
                        setSettingFittingRemind(e.target.checked);
                        handleUpdateAutomation({ autoRsvpReminders: e.target.checked });
                      }}
                      style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                    />
                    <span>Auto-draft RSVP reminders and 24-hour fitting notifications</span>
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="dash-gold-btn">
                    Save &amp; Sync All
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}

        {/* TAB: PROFILE */}
        {activeTab === 'profile' && (
          <section className="dash-section">
            <div className="dash-section-header">
              <div>
                <h2 className="dash-section-title">Bride Profile &amp; Photo</h2>
                <p className="dash-section-subtitle">Upload your photo and customize your atelier profile</p>
              </div>
            </div>

            <div className="dash-card-box" style={{ padding: '32px 28px', maxWidth: '640px' }}>
              {saveSuccess && (
                <div style={{ backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                  <span>Profile and photo updated successfully!</span>
                </div>
              )}

              {/* Photo Upload Area */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '24px', paddingBottom: '24px', borderBottom: '1px solid #EDF2F7', marginBottom: '24px' }}>
                <div style={{ position: 'relative' }}>
                  <div
                    style={{
                      width: '88px',
                      height: '88px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      backgroundColor: '#FAF5EE',
                      border: '3px solid #C89D35',
                      boxShadow: '0 4px 14px rgba(200, 157, 53, 0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '32px',
                      fontWeight: 600,
                      color: '#C89D35',
                    }}
                  >
                    {profileAvatar ? (
                      <img
                        src={profileAvatar}
                        alt={profileName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      profileName.charAt(0).toUpperCase()
                    )}
                  </div>

                  {/* Hidden file input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageFileChange}
                    style={{ display: 'none' }}
                  />

                  {/* Camera overlay button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      backgroundColor: '#C89D35',
                      color: '#FFF',
                      border: '2px solid #FFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                    title="Upload new photo"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </button>
                </div>

                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#1A202C', margin: '0 0 4px' }}>
                    {profileName}
                  </h3>
                  <p style={{ fontSize: '13px', color: '#718096', margin: '0 0 12px' }}>
                    Click below to upload a profile photo from your device.
                  </p>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="dash-gold-btn"
                      style={{ padding: '7px 14px', fontSize: '12px' }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                      <span>Upload Photo</span>
                    </button>

                    {profileAvatar && (
                      <button
                        type="button"
                        className="dash-clean-btn"
                        style={{ padding: '7px 12px', fontSize: '12px', color: '#E53E3E' }}
                        onClick={() => {
                          setProfileAvatar(undefined);
                          if (onUpdateUser) {
                            onUpdateUser({
                              ...user,
                              avatarUrl: undefined,
                            });
                          }
                        }}
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick sample bridal portraits to select from */}
              <div style={{ marginBottom: '24px' }}>
                <button
                  type="button"
                  onClick={() => setShowCuratedAvatars((prev) => !prev)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'none',
                    border: 'none',
                    padding: '4px 0',
                    cursor: 'pointer',
                    color: '#718096',
                    fontSize: '12px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    marginBottom: showCuratedAvatars ? '12px' : '0',
                    transition: 'color 0.2s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#C89D35')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#718096')}
                >
                  <span>Choose a curated atelier avatar</span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: showCuratedAvatars ? 'rotate(90deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                    }}
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>

                {showCuratedAvatars && (
                  <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
                    {[
                      { label: 'Paris Bride', img: '/images/real-wedding-paris.jpg' },
                      { label: 'Ravello Bride', img: '/images/real-wedding-ravello.jpg' },
                      { label: 'Veil Bride', img: '/images/bridal-veil.jpg' },
                      { label: 'Silk Gown', img: '/images/gown-vivienne.jpg' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setProfileAvatar(preset.img);
                          if (onUpdateUser) {
                            onUpdateUser({
                              ...user,
                              avatarUrl: preset.img,
                            });
                          }
                          setSaveSuccess(true);
                          setTimeout(() => setSaveSuccess(false), 3000);
                        }}
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '50%',
                          overflow: 'hidden',
                          padding: 0,
                          border: profileAvatar === preset.img ? '2.5px solid #C89D35' : '1px solid #E2E8F0',
                          cursor: 'pointer',
                          transition: 'transform 0.15s ease',
                        }}
                        title={preset.label}
                      >
                        <img src={preset.img} alt={preset.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile Details Edit Form */}
              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#4A5568', textTransform: 'uppercase', marginBottom: '6px' }}>Full Name</label>
                    <input
                      type="text"
                      className="dash-input"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#4A5568', textTransform: 'uppercase', marginBottom: '6px' }}>Role</label>
                    <input
                      type="text"
                      className="dash-input"
                      value={profileRole}
                      onChange={(e) => setProfileRole(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#4A5568', textTransform: 'uppercase', marginBottom: '6px' }}>Email Address</label>
                    <input
                      type="email"
                      className="dash-input"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#4A5568', textTransform: 'uppercase', marginBottom: '6px' }}>Partner's Name</label>
                    <input
                      type="text"
                      className="dash-input"
                      value={profilePartner}
                      onChange={(e) => setProfilePartner(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#4A5568', textTransform: 'uppercase', marginBottom: '6px' }}>Wedding Date</label>
                    <input
                      type="text"
                      className="dash-input"
                      value={profileWeddingDate}
                      onChange={(e) => setProfileWeddingDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#4A5568', textTransform: 'uppercase', marginBottom: '6px' }}>Ceremony Venue / City</label>
                    <input
                      type="text"
                      className="dash-input"
                      value={profileVenue}
                      onChange={(e) => setProfileVenue(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                  <button type="submit" className="dash-gold-btn" style={{ padding: '10px 24px', fontSize: '13.5px' }}>
                    Save Profile Changes
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}
          </>
        )}
      </main>

      <AutoPilotModal
        isOpen={isAutoPilotOpen}
        onClose={() => setIsAutoPilotOpen(false)}
        settings={automation}
        onUpdateSettings={handleUpdateAutomation}
        onRunFullAutoPilot={handleRunFullAutoPilot}
      />
    </div>
  );
};
