import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomInt,
} from 'node:crypto'
import { normalizeCode } from '@/lib/verification-shared'

// Omits 0, 1, I, L and O so codes read unambiguously when typed from a label.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 12
const CREDENTIAL_KEY_VERSION = 1
const CIPHER = 'aes-256-gcm'

type VerificationSecrets = {
  pepper: Buffer
  encryptionKey: Buffer
  keyVersion: number
}

function decode32ByteSecret(name: string): Buffer {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is required for secure verification-code operations.`)

  const decoded = Buffer.from(value, 'base64')
  if (decoded.length !== 32) {
    throw new Error(`${name} must be a base64-encoded 32-byte secret. Generate one with: openssl rand -base64 32`)
  }
  return decoded
}

function getEncryptionKey(version: number): Buffer {
  return decode32ByteSecret(`VERIFICATION_CODE_ENCRYPTION_KEY_V${version}`)
}

export function getVerificationSecrets(): VerificationSecrets {
  return {
    pepper: decode32ByteSecret('VERIFICATION_CODE_PEPPER'),
    encryptionKey: getEncryptionKey(CREDENTIAL_KEY_VERSION),
    keyVersion: CREDENTIAL_KEY_VERSION,
  }
}

export function generateVerificationCode(): string {
  return Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('')
}

export function formatVerificationCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code
}

export function normalizeVerificationCode(rawCode: string): string {
  return normalizeCode(rawCode)
}

export function hashVerificationCode(rawCode: string): string {
  const { pepper } = getVerificationSecrets()
  return createHmac('sha256', pepper).update(normalizeVerificationCode(rawCode), 'utf8').digest('hex')
}

export function encryptVerificationCode(rawCode: string): { encrypted: string; keyVersion: number } {
  const { encryptionKey, keyVersion } = getVerificationSecrets()
  const iv = randomBytes(12)
  const cipher = createCipheriv(CIPHER, encryptionKey, iv)
  const ciphertext = Buffer.concat([
    cipher.update(normalizeVerificationCode(rawCode), 'utf8'),
    cipher.final(),
  ])
  const tag = cipher.getAuthTag()
  return {
    encrypted: `v${keyVersion}.${iv.toString('base64url')}.${tag.toString('base64url')}.${ciphertext.toString('base64url')}`,
    keyVersion,
  }
}

export function decryptVerificationCode(encryptedValue: string, keyVersion: number): string {
  const [versionPart, ivPart, tagPart, ciphertextPart] = encryptedValue.split('.')
  if (!versionPart || !ivPart || !tagPart || !ciphertextPart || versionPart !== `v${keyVersion}`) {
    throw new Error('Stored verification credential has an unsupported or invalid encryption format.')
  }

  const key = getEncryptionKey(keyVersion)
  const decipher = createDecipheriv(CIPHER, key, Buffer.from(ivPart, 'base64url'))
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'))
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextPart, 'base64url')),
    decipher.final(),
  ]).toString('utf8')
}

export function createVerificationCredential(rawCode = generateVerificationCode()) {
  const normalizedCode = normalizeVerificationCode(rawCode)
  const hash = hashVerificationCode(normalizedCode)
  const { encrypted, keyVersion } = encryptVerificationCode(normalizedCode)
  return { code: normalizedCode, hash, encrypted, keyVersion }
}
