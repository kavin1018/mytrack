import CryptoJS from 'crypto-js';

const SECRET_KEY = process.env.NEXT_PUBLIC_SECRET_KEY;

export const setEncryptedItem = (key: string, value: any) => {
  if (!SECRET_KEY) {
    console.error('Encryption error: SECRET_KEY is missing or undefined.');
    return;
  }
  const stringValue = JSON.stringify(value);
  const encrypted = CryptoJS.AES.encrypt(stringValue, SECRET_KEY).toString();
  localStorage.setItem(key, encrypted);
};

export const getDecryptedItem = (key: string) => {
  if (!SECRET_KEY) {
    console.error('Decryption error: SECRET_KEY is missing or undefined.');
    return null;
  }
  const encrypted = localStorage.getItem(key);
  if (!encrypted) return null;

  try {
    const bytes = CryptoJS.AES.decrypt(encrypted, SECRET_KEY);
    const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedData);
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
};

export const clearSecureStorage = () => {
  localStorage.removeItem('userRoleData');
  localStorage.removeItem('currentRole');
  localStorage.removeItem('notificationData');
};
