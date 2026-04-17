const jwt = require('jsonwebtoken')

const SECRET = process.env.JWT_SECRET || 'dev-only-secret-do-not-use-in-prod'
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

function signJWT(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN })
}

function verifyJWT(token) {
  return new Promise((resolve, reject) => {
    jwt.verify(token, SECRET, (err, decoded) => {
      if (err) return reject(err)
      resolve(decoded)
    })
  })
}

module.exports = { signJWT, verifyJWT }
