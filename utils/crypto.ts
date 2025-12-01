import CryptoJS from 'crypto-js';

/**
 * DES CBC Encryption
 * Matches the logic provided: UTF8 Parse Key/IV -> DES Encrypt (CBC/Pkcs7) -> Base64
 */
export function encryptByDES(message: string, key: string, iv: string): string {
  const keyHex = CryptoJS.enc.Utf8.parse(key);
  const ivHex = CryptoJS.enc.Utf8.parse(iv);
  
  const encrypted = CryptoJS.DES.encrypt(message, keyHex, {
    iv: ivHex,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });
  
  return encrypted.toString();
}

/**
 * Generates the final dynamic parameter string.
 * Returns both the result and the inner payload for debugging.
 */
export function generateDynamicData(originalUrl: string, key: string, iv: string): { encodedResult: string; debugPayload: string; encryptedBase64: string } {
  // Construct the inner query parameter payload as requested
  const innerPayload = `redirectUrl=${encodeURIComponent(originalUrl)}`;
  
  // Encrypt
  const encryptedBase64 = encryptByDES(innerPayload, key, iv);
  
  // URL Encode the result for the final URL param
  return {
    debugPayload: innerPayload,
    encryptedBase64: encryptedBase64,
    encodedResult: encodeURIComponent(encryptedBase64)
  };
}
