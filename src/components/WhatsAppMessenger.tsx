import React, { useState, useRef, useEffect } from 'react';
import { ChatThreadItem, ChatMessageItem, DirectoryUser } from '../services/api';

interface WhatsAppMessengerProps {
  currentUserName: string;
  threads: ChatThreadItem[];
  activeThreadId: string;
  directory: DirectoryUser[];
  typingThreadId?: string | null;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (
    threadId: string,
    payload: { type: 'text' | 'image'; text: string; imageData?: string; replyTo?: { sender: string; text: string } }
  ) => Promise<void> | void;
  onCreateThread: (contact: {
    peerUserId?: string;
    peerEmail?: string;
    contactName: string;
    contactRole?: string;
    avatarColor?: string;
    avatarUrl?: string;
  }) => Promise<void> | void;
  onDeleteMessage: (threadId: string, msgId: string) => Promise<void> | void;
  onToast: (msg: string) => void;
}

const QUICK_EMOJIS = ['😊', '❤️', '✨', '🥂', '💍', '🌴', '📸', '🙏', '😍', '🔥'];

const GALLERY_SUGGESTIONS = [
  { label: 'Diani Suite', src: '/images/real-wedding-ravello.jpg' },
  { label: 'Gown Fitting', src: '/images/gown-vivienne.jpg' },
  { label: 'Bridal Bouquet', src: '/images/real-wedding-paris.jpg' },
  { label: 'Reception Table', src: '/images/wedding-catering.jpg' },
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const WhatsAppMessenger: React.FC<WhatsAppMessengerProps> = ({
  currentUserName,
  threads,
  activeThreadId,
  directory,
  typingThreadId,
  onSelectThread,
  onSendMessage,
  onCreateThread,
  onDeleteMessage,
  onToast,
}) => {
  const [chatSearch, setChatSearch] = useState('');
  const [draftText, setDraftText] = useState('');
  const [stagedPhoto, setStagedPhoto] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<{ sender: string; text: string } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [customContactName, setCustomContactName] = useState('');
  const [customContactRole, setCustomContactRole] = useState('Wedding Guest');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.id, activeThread?.messages.length]);

  const filteredThreads = threads.filter((t) => {
    const q = chatSearch.trim().toLowerCase();
    const msgs = t.messages || [];
    return (
      !q ||
      t.contact.toLowerCase().includes(q) ||
      t.role.toLowerCase().includes(q) ||
      msgs.some((m) => (m.text || '').toLowerCase().includes(q))
    );
  });

  const handlePhotoFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setStagedPhoto(compressed);
      setShowGalleryPicker(false);
    } catch {
      onToast('Could not read selected image');
    }
    e.target.value = '';
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    if (!draftText.trim() && !stagedPhoto) return;

    await onSendMessage(activeThread.id, {
      type: stagedPhoto ? 'image' : 'text',
      text: draftText.trim(),
      imageData: stagedPhoto || undefined,
      replyTo: replyingTo || undefined,
    });

    setDraftText('');
    setStagedPhoto(null);
    setReplyingTo(null);
    setShowEmojiPicker(false);
  };

  const handleCreateCustomChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customContactName.trim()) return;
    await onCreateThread({
      contactName: customContactName.trim(),
      contactRole: customContactRole.trim() || 'Wedding Contact',
      avatarColor: '#059669',
    });
    setCustomContactName('');
    setShowNewChatModal(false);
    setMobileShowChat(true);
  };

  return (
    <section className="dash-section">
      <div className="dash-section-header" style={{ marginBottom: '16px' }}>
        <div>
          <h2 className="dash-section-title">Messages &amp; Photo Chat</h2>
          <p className="dash-section-subtitle">
            Chat directly with your partner, planners, guests, and resorts with live photo sharing.
          </p>
        </div>
      </div>

      {/* WhatsApp Web Shell */}
      <div className={`wa-shell ${mobileShowChat ? 'wa-mobile-chat-open' : ''}`}>
        {/* Left Conversations Column */}
        <aside className="wa-sidebar">
          <div className="wa-sidebar-header">
            <div className="wa-me-badge">
              <div className="wa-avatar-sm" style={{ backgroundColor: '#059669' }}>
                {currentUserName.charAt(0).toUpperCase()}
              </div>
              <span style={{ fontWeight: 600, fontSize: '13.5px', color: '#1A202C' }}>Chats</span>
            </div>
            <span className="wa-thread-count">{threads.length}</span>
          </div>

          <div className="wa-search-box">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search chats or messages..."
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              className="wa-search-input"
            />
          </div>

          <div className="wa-thread-list">
            {filteredThreads.map((t) => {
              const lastMsg = t.messages[t.messages.length - 1];
              const isActive = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`wa-thread-row ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onSelectThread(t.id);
                    setMobileShowChat(true);
                  }}
                >
                  <div className="wa-avatar" style={{ backgroundColor: t.color }}>
                    {t.avatarUrl ? (
                      <img src={t.avatarUrl} alt={t.contact} className="wa-avatar-img" referrerPolicy="no-referrer" />
                    ) : (
                      t.initial
                    )}
                  </div>

                  <div className="wa-thread-info">
                    <div className="wa-thread-top">
                      <span className="wa-thread-name">{t.contact}</span>
                      <span className="wa-thread-time">{lastMsg?.time || ''}</span>
                    </div>
                    <div className="wa-thread-bottom">
                      <span className="wa-thread-preview">
                        {lastMsg ? (
                          lastMsg.type === 'image' ? (
                            <span>Photo{lastMsg.text ? `: ${lastMsg.text}` : ''}</span>
                          ) : (
                            lastMsg.text
                          )
                        ) : (
                          t.role
                        )}
                      </span>
                      {(t.unreadCount ?? 0) > 0 && (
                        <span className="wa-unread-count">{t.unreadCount}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="wa-sidebar-footer">
            <button
              type="button"
              className="wa-new-chat-icon-btn"
              onClick={() => setShowNewChatModal(true)}
              aria-label="Start new chat"
              title="New chat"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <line x1="20" y1="8" x2="20" y2="14" />
                <line x1="23" y1="11" x2="17" y2="11" />
              </svg>
            </button>
          </div>
        </aside>

        {/* Right Active Conversation */}
        {activeThread ? (
          <div className="wa-chat-pane">
            {/* Chat Header */}
            <div className="wa-chat-header">
              <div className="wa-chat-header-left">
                <button
                  type="button"
                  className="wa-mobile-back"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Back to chat list"
                >
                  &larr;
                </button>
                <div className="wa-avatar" style={{ backgroundColor: activeThread.color, width: '38px', height: '38px' }}>
                  {activeThread.avatarUrl ? (
                    <img src={activeThread.avatarUrl} alt={activeThread.contact} className="wa-avatar-img" referrerPolicy="no-referrer" />
                  ) : (
                    activeThread.initial
                  )}
                </div>
                <div>
                  <div className="wa-chat-contact">{activeThread.contact}</div>
                  <div className="wa-chat-sub">
                    {typingThreadId === activeThread.id ? (
                      <span style={{ color: '#059669', fontWeight: 600 }}>typing...</span>
                    ) : (
                      <>
                        {activeThread.role} &middot; {activeThread.statusText || 'Online'}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="dash-clean-btn"
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => photoInputRef.current?.click()}
              >
                Share Photo
              </button>
            </div>

            {/* Messages Canvas */}
            <div className="wa-messages-canvas">
              <div className="wa-date-divider">
                <span>Today</span>
              </div>

              {activeThread.messages.length === 0 && (
                <div className="wa-empty-chat">
                  Send a message or attach a photo to start chatting with {activeThread.contact}.
                </div>
              )}

              {activeThread.messages.map((msg: ChatMessageItem) => {
                const isMe = msg.sender === 'me';
                return (
                  <div key={msg.id} className={`wa-msg-row ${isMe ? 'me' : 'them'}`}>
                    <div className={`wa-bubble ${isMe ? 'me' : 'them'}`}>
                      {msg.replyTo && (
                        <div className="wa-reply-quote">
                          <div className="wa-reply-sender">{msg.replyTo.sender}</div>
                          <div className="wa-reply-text">{msg.replyTo.text}</div>
                        </div>
                      )}

                      {msg.imageData && (
                        <button
                          type="button"
                          className="wa-photo-trigger"
                          onClick={() => setLightboxImage(msg.imageData!)}
                          title="Click to view full size"
                        >
                          <img
                            src={msg.imageData}
                            alt={msg.text || 'Shared photo'}
                            className="wa-shared-photo"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      )}

                      {msg.text && <div className="wa-bubble-text">{msg.text}</div>}

                      <div className="wa-bubble-meta">
                        <span className="wa-bubble-time">{msg.time}</span>
                        {isMe && (
                          <span className="wa-ticks" title="Delivered">
                            <svg width="14" height="10" viewBox="0 0 18 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="1 6 4.5 9.5 11 2" />
                              <polyline points="6.5 6 10 9.5 16.5 2" />
                            </svg>
                          </span>
                        )}
                      </div>

                      {/* Hover Quick Actions */}
                      <div className="wa-bubble-actions">
                        <button
                          type="button"
                          onClick={() =>
                            setReplyingTo({
                              sender: isMe ? 'You' : activeThread.contact,
                              text: msg.text || (msg.imageData ? 'Photo' : ''),
                            })
                          }
                          title="Reply"
                        >
                          Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(activeThread.id, msg.id)}
                          title="Delete message"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Staged Photo Preview Bar */}
            {stagedPhoto && (
              <div className="wa-staged-bar">
                <img src={stagedPhoto} alt="Ready to send" className="wa-staged-thumb" />
                <div style={{ flex: 1, fontSize: '12.5px', color: '#4A5568' }}>
                  Photo ready to send — add an optional caption below or click Send.
                </div>
                <button
                  type="button"
                  className="invite-remove-btn"
                  onClick={() => setStagedPhoto(null)}
                >
                  Cancel Photo
                </button>
              </div>
            )}

            {/* Reply Quote Bar */}
            {replyingTo && (
              <div className="wa-reply-bar">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#059669' }}>
                    Replying to {replyingTo.sender}
                  </div>
                  <div style={{ fontSize: '12px', color: '#4A5568', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {replyingTo.text}
                  </div>
                </div>
                <button
                  type="button"
                  className="invite-remove-btn"
                  onClick={() => setReplyingTo(null)}
                >
                  &times;
                </button>
              </div>
            )}

            {/* Quick Gallery or Emoji Popover */}
            {showEmojiPicker && (
              <div className="wa-popover-bar">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className="wa-emoji-btn"
                    onClick={() => setDraftText((prev) => prev + em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {showGalleryPicker && (
              <div className="wa-popover-bar" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#4A5568' }}>Quick share:</span>
                  {GALLERY_SUGGESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className="wa-preset-chip"
                      onClick={() => {
                        setStagedPhoto(item.src);
                        setShowGalleryPicker(false);
                      }}
                    >
                      <img src={item.src} alt={item.label} style={{ width: '22px', height: '22px', borderRadius: '4px', objectFit: 'cover' }} />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="dash-clean-btn"
                  style={{ padding: '5px 10px', fontSize: '12px' }}
                  onClick={() => photoInputRef.current?.click()}
                >
                  Upload From Device
                </button>
              </div>
            )}

            {/* WhatsApp-Style Composer */}
            <form onSubmit={handleSendSubmit} className="wa-composer">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoFilesSelected}
                style={{ display: 'none' }}
              />

              <button
                type="button"
                className="wa-icon-btn"
                title="Insert emoji"
                onClick={() => {
                  setShowEmojiPicker((v) => !v);
                  setShowGalleryPicker(false);
                }}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                  <line x1="9" y1="9" x2="9.01" y2="9" />
                  <line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
              </button>

              <button
                type="button"
                className="wa-icon-btn"
                title="Share photo from device or gallery"
                onClick={() => {
                  setShowGalleryPicker((v) => !v);
                  setShowEmojiPicker(false);
                }}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              </button>

              <input
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={stagedPhoto ? 'Add a caption for your photo...' : `Message ${activeThread.contact}...`}
                className="wa-text-input"
              />

              <button type="submit" className="wa-send-btn" aria-label="Send message">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </form>
          </div>
        ) : (
          <div className="wa-chat-pane" style={{ alignItems: 'center', justifyContent: 'center', color: '#718096' }}>
            Select a conversation or start a new chat.
          </div>
        )}
      </div>

      {/* Photo Lightbox */}
      {lightboxImage && (
        <div className="invite-modal-backdrop" onClick={() => setLightboxImage(null)}>
          <div className="wa-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxImage} alt="Shared chat photo" className="wa-lightbox-img" referrerPolicy="no-referrer" />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
              <a
                href={lightboxImage}
                download="aura-chat-photo.jpg"
                className="dash-clean-btn"
                style={{ textDecoration: 'none' }}
              >
                Download
              </a>
              <button type="button" className="dash-gold-btn" onClick={() => setLightboxImage(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Chat Modal (Registered Users + Custom Contact) */}
      {showNewChatModal && (
        <div className="invite-modal-backdrop" onClick={() => setShowNewChatModal(false)}>
          <div className="invite-modal-shell" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="invite-modal-top">
              <div>
                <h3 className="dash-box-title">Start New Conversation</h3>
                <p style={{ fontSize: '12px', color: '#718096', marginTop: '2px' }}>
                  Message a registered member or add a guest, partner, or planner.
                </p>
              </div>
              <button type="button" className="dash-clean-btn" onClick={() => setShowNewChatModal(false)}>
                Close
              </button>
            </div>

            {directory.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div className="invite-editor-label">Registered App Users</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                  {directory.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="wa-directory-item"
                      onClick={async () => {
                        await onCreateThread({
                          peerUserId: u.id,
                          peerEmail: u.email,
                          contactName: u.name,
                          contactRole: u.role,
                          avatarUrl: u.avatarUrl,
                          avatarColor: '#059669',
                        });
                        setShowNewChatModal(false);
                        setMobileShowChat(true);
                      }}
                    >
                      <div className="wa-avatar-sm" style={{ backgroundColor: '#059669' }}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div style={{ textAlign: 'left', flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '13px', color: '#1A202C' }}>{u.name}</div>
                        <div style={{ fontSize: '11.5px', color: '#718096' }}>{u.role} &middot; {u.email}</div>
                      </div>
                      <span style={{ fontSize: '12px', color: '#059669', fontWeight: 600 }}>Message &rarr;</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleCreateCustomChat} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="invite-editor-label" style={{ marginBottom: 0 }}>Or Add Any Contact</div>
              <input
                type="text"
                placeholder="Contact name (e.g. Maid of Honor, Diani Concierge)"
                value={customContactName}
                onChange={(e) => setCustomContactName(e.target.value)}
                className="dash-input"
                required
              />
              <input
                type="text"
                placeholder="Role (e.g. Bridesmaid, Travel Planner)"
                value={customContactRole}
                onChange={(e) => setCustomContactRole(e.target.value)}
                className="dash-input"
              />
              <button type="submit" className="dash-gold-btn">
                Start Chat
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
