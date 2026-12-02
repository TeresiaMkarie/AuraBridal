import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createServer as createViteServer } from 'vite';
import {
  initDatabase,
  findUserByEmail,
  findUserById,
  createUser,
  updateUserProfile,
  getUserRsvps,
  addUserRsvp,
  deleteUserRsvp,
  updateRsvpStatus,
  getUserBudget,
  updateUserTargetBudget,
  addUserBudgetItem,
  updateUserBudgetItem,
  deleteUserBudgetItem,
  replaceUserBudgetFromEstimate,
  getUserChatThreads,
  listDirectoryUsers,
  createOrGetChatThread,
  sendChatMessage,
  markThreadRead,
  deleteChatMessage,
} from './src/server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize SQLite database
initDatabase();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'aura_bridal_atelier_couture_secret_2026';

app.use(cors());
app.use(express.json({ limit: '20mb' }));

// Helper to generate JWT token
function generateToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
}

// Authentication Middleware
interface AuthenticatedRequest extends Request {
  userId?: string;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ================= API ROUTES =================

// Register new user
app.post('/api/auth/register', (req: Request, res: Response) => {
  try {
    const { email, password, name, role, weddingDate } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const newUser = createUser({
      email,
      password,
      name,
      role: role || 'Bride',
      weddingDate: weddingDate || '12 December 2026',
    });

    const token = generateToken(newUser.id);
    return res.status(201).json({ user: newUser, token });
  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Failed to create account. Please try again.' });
  }
});

// Login user
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userRow = findUserByEmail(email);
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValidPassword = bcrypt.compareSync(password, userRow.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = findUserById(userRow.id);
    const token = generateToken(userRow.id);

    return res.json({ user, token });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Get current authenticated user
app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = findUserById(req.userId!);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// Update user profile (name, wedding date, photo, etc.)
app.put('/api/user/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, role, weddingDate, partnerName, venue, avatarUrl } = req.body;
    const updatedUser = updateUserProfile(req.userId!, {
      name,
      email,
      role,
      weddingDate,
      partnerName,
      venue,
      avatarUrl,
    });

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({ user: updatedUser });
  } catch (error: any) {
    console.error('Update profile error:', error);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Get user's RSVPs
app.get('/api/user/rsvps', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const rsvps = getUserRsvps(req.userId!);
    return res.json({ rsvps });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch RSVPs' });
  }
});

// Add user RSVP
app.post('/api/user/rsvps', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, party, event, status } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Guest name is required' });
    }
    const rsvp = addUserRsvp(req.userId!, { name, party, event, status });
    return res.status(201).json({ rsvp });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to add guest RSVP' });
  }
});

// Delete RSVP
app.delete('/api/user/rsvps/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    deleteUserRsvp(req.userId!, req.params.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to delete RSVP' });
  }
});

// Update RSVP Status
app.patch('/api/user/rsvps/:id/status', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body;
    const rsvp = updateRsvpStatus(req.userId!, req.params.id, status);
    return res.json({ rsvp });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update RSVP status' });
  }
});

// ================= BUDGET PLANNER ROUTES =================

app.get('/api/user/budget', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const budget = getUserBudget(req.userId!);
    return res.json(budget);
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to load wedding budget' });
  }
});

app.put('/api/user/budget/target', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { targetBudget } = req.body;
    const updated = updateUserTargetBudget(req.userId!, Number(targetBudget));
    return res.json({ targetBudget: updated });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update target budget' });
  }
});

app.post('/api/user/budget/items', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, category, unitPrice, quantity, spent, status } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Item name is required' });
    }
    const item = addUserBudgetItem(req.userId!, {
      name: String(name),
      category: String(category || 'Other'),
      unitPrice: Number(unitPrice || 0),
      quantity: Number(quantity || 1),
      spent: Number(spent || 0),
      status,
    });
    return res.status(201).json({ item });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to add budget item' });
  }
});

app.put('/api/user/budget/items/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const item = updateUserBudgetItem(req.userId!, req.params.id, req.body);
    if (!item) {
      return res.status(404).json({ error: 'Budget item not found' });
    }
    return res.json({ item });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update budget item' });
  }
});

app.delete('/api/user/budget/items/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    deleteUserBudgetItem(req.userId!, req.params.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to delete budget item' });
  }
});

app.post('/api/user/budget/apply-calculator', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { targetBudget, items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'Invalid calculator items' });
    }
    const result = replaceUserBudgetFromEstimate(req.userId!, Number(targetBudget || 0), items);
    return res.json(result);
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to apply calculated budget' });
  }
});

// ================= WHATSAPP-STYLE MESSAGING ROUTES =================

app.get('/api/user/messages', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const threads = getUserChatThreads(req.userId!);
    const directory = listDirectoryUsers(req.userId!);
    return res.json({ threads, directory });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to load messages' });
  }
});

app.post('/api/user/messages/threads', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { peerUserId, peerEmail, contactName, contactRole, avatarColor, avatarUrl, initialGreeting } = req.body;
    if (!contactName || !String(contactName).trim()) {
      return res.status(400).json({ error: 'Contact name is required' });
    }
    const thread = createOrGetChatThread(req.userId!, {
      peerUserId,
      peerEmail,
      contactName: String(contactName),
      contactRole,
      avatarColor,
      avatarUrl,
      initialGreeting,
    });
    return res.status(201).json({ thread });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to start conversation' });
  }
});

app.post('/api/user/messages/threads/:threadId/send', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { type, text, imageData, replyTo, timeLabel } = req.body;
    if ((!text || !String(text).trim()) && !imageData) {
      return res.status(400).json({ error: 'Message text or photo is required' });
    }
    const message = sendChatMessage(req.userId!, req.params.threadId, {
      type: type === 'image' ? 'image' : 'text',
      text: text ? String(text) : '',
      imageData,
      replyTo,
      timeLabel,
    });
    if (!message) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    return res.status(201).json({ message });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to send message' });
  }
});

app.post('/api/user/messages/threads/:threadId/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    markThreadRead(req.userId!, req.params.threadId);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to mark thread read' });
  }
});

app.delete('/api/user/messages/threads/:threadId/messages/:msgId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    deleteChatMessage(req.userId!, req.params.threadId, req.params.msgId);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to delete message' });
  }
});

// ================= VITE DEV / STATIC SERVING =================
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✨ Aura Bridal Atelier Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
