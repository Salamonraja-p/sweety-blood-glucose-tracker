const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { jwtSecret } = require('../config/env');
const auth = require('../middleware/auth');
const authRateLimit = require('../middleware/authRateLimit');

const credentials = z.object({ name: z.string().trim().min(2), email: z.string().email(), password: z.string().min(8) });
const tokenFor = (user) => jwt.sign({ id: user.id, email: user.email }, jwtSecret, { expiresIn: '7d' });
const safeUser = ({ id, name, email, createdAt }) => ({ id, name, email, createdAt });

router.post('/register', authRateLimit, async (req, res, next) => {
  try {
    const input = credentials.parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (exists) return res.status(409).json({ error: 'An account with this email already exists.' });
    const user = await prisma.user.create({ data: { ...input, email: input.email.toLowerCase(), password: await bcrypt.hash(input.password, 12) } });
    res.status(201).json({ user: safeUser(user), token: tokenFor(user) });
  } catch (error) { next(error); }
});

router.post('/login', authRateLimit, async (req, res, next) => {
  try {
    const input = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(input.password, user.password))) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ user: safeUser(user), token: tokenFor(user) });
  } catch (error) { next(error); }
});

router.get('/me', auth, async (req, res, next) => {
  try { const user = await prisma.user.findUnique({ where: { id: req.user.id } }); if (!user) return res.status(401).json({ error: 'Please log in again.' }); res.json({ user: safeUser(user) }); } catch (error) { next(error); }
});

module.exports = router;
