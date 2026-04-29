require('dotenv').config()

const express = require('express')
const { createServer } = require('http')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')

const { setupWebSocket } = require('./websocket')
const authRoutes = require('./api/routes/auth.routes')
const clipboardRoutes = require('./api/routes/clipboard.routes')
const deviceRoutes = require('./api/routes/device.routes')
const uploadRoutes = require('./api/routes/upload.routes')
const accountRoutes = require('./api/routes/account.routes')
const adminRoutes = require('./api/routes/admin.routes')
const diagnosticsRoutes = require('./api/routes/diagnostics.routes')
const errorHandler = require('./api/middleware/error.middleware')
const localeMiddleware = require('./api/middleware/locale.middleware')

const app = express()
const httpServer = createServer(app)

// Behind Nginx / Let's Encrypt terminator → trust one proxy hop so req.ip,
// req.protocol and express-rate-limit read X-Forwarded-For correctly.
const trustProxy = process.env.TRUST_PROXY || (process.env.NODE_ENV === 'production' ? '1' : 'false')
app.set('trust proxy', trustProxy === 'true' ? true : trustProxy === 'false' ? false : Number(trustProxy) || trustProxy)

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)

app.use(helmet())
app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : true,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language']
}))
app.use(express.json({ limit: '10mb' }))
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use(localeMiddleware)

app.get('/health', (req, res) => res.json({ status: req.t('status.ok'), ts: Date.now() }))

app.use('/api/auth', authRoutes)
app.use('/api/clipboard', clipboardRoutes)
app.use('/api/devices', deviceRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/diagnostics', diagnosticsRoutes)

app.use(errorHandler)

setupWebSocket(httpServer, { allowedOrigins })

const PORT = process.env.PORT || 3000
httpServer.listen(PORT, () => {
  console.log(`[echo] API + WebSocket listening on :${PORT}`)
})

module.exports = { app, httpServer }
