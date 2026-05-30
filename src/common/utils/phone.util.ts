/**
 * Phone number utility for normalization and validation
 * Ensures phone numbers are stored in international format (e.g., 6287123456789)
 */

/**
 * Normalize phone number to international format
 * - Removes leading 0 and replaces with country code 62 for Indonesian numbers
 * - Removes non-numeric characters
 * - Validates minimum length
 *
 * @param phone - Raw phone number input
 * @param countryCode - Default country code (default: 62 for Indonesia)
 * @returns Normalized phone number in international format
 * @throws Error if phone number is invalid
 */
export function normalizePhoneNumber(phone: string, countryCode: string = '62'): string {
  if (!phone || typeof phone !== 'string') {
    throw new Error('Phone number is required');
  }

  // Remove all non-numeric characters
  let normalized = phone.replace(/\D/g, '');

  // Remove leading + if present
  normalized = normalized.replace(/^\+/, '');

  // Handle Indonesian numbers
  if (countryCode === '62') {
    // If starts with 0, replace with 62
    if (normalized.startsWith('0')) {
      normalized = '62' + normalized.substring(1);
    }
    // If doesn't start with 62, add it
    else if (!normalized.startsWith('62')) {
      normalized = '62' + normalized;
    }
  }

  // Validate length (Indonesian numbers: 62 + 9-12 digits = 11-14 total)
  if (normalized.length < 10 || normalized.length > 15) {
    throw new Error('Invalid phone number length');
  }

  return normalized;
}

/**
 * Check if phone number is in valid format
 * @param phone - Phone number to validate
 * @returns boolean indicating if phone is valid
 */
export function isValidPhoneNumber(phone: string): boolean {
  try {
    normalizePhoneNumber(phone);
    return true;
  } catch {
    return false;
  }
}

/**
 * Format phone number for display (with + prefix)
 * @param phone - Normalized phone number
 * @returns Formatted phone number with + prefix
 */
export function formatPhoneForDisplay(phone: string): string {
  if (!phone) return '';
  return phone.startsWith('+') ? phone : `+${phone}`;
}
