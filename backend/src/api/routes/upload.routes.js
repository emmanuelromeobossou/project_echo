const express = require('express')
const multer = require('multer')
const { PutObjectCommand } = require('@aws-sdk/client-s3')
const auth = require('../middleware/auth.middleware')
const s3 = require('../../storage/s3')

const router = express.Router()
const upload = multer({ limits: { fileSize: 100 * 1024 * 1024 } })

router.post('/', auth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'missing_file' })
    const key = `clips/${req.user.userId}/${Date.now()}-${req.file.originalname}`

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype
      })
    )

    const url = `${process.env.S3_PUBLIC_URL}/${key}`
    res.status(201).json({ url, key, type: req.file.mimetype, size: req.file.size })
  } catch (err) {
    next(err)
  }
})

module.exports = router
