const {
  S3Client,
  ListObjectsV2Command,
  DeleteObjectsCommand
} = require('@aws-sdk/client-s3')

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION || 'us-east-1',
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY
  }
})

// Delete every object under `clips/<userId>/` in batches of 1000 (S3 API cap).
// Used by the account-deletion flow so encrypted blobs don't outlive the DB
// rows, which would violate the privacy policy's retention promise.
async function deleteAllUserBlobs(userId) {
  const bucket = process.env.S3_BUCKET
  if (!bucket) return { deleted: 0, skipped: true }

  const prefix = `clips/${userId}/`
  let totalDeleted = 0
  let continuationToken

  do {
    const listRes = await s3.send(new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      ContinuationToken: continuationToken
    }))

    const objects = (listRes.Contents || []).map((o) => ({ Key: o.Key }))
    if (objects.length > 0) {
      await s3.send(new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: objects, Quiet: true }
      }))
      totalDeleted += objects.length
    }

    continuationToken = listRes.IsTruncated ? listRes.NextContinuationToken : undefined
  } while (continuationToken)

  return { deleted: totalDeleted }
}

module.exports = s3
module.exports.deleteAllUserBlobs = deleteAllUserBlobs
