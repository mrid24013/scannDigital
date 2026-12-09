import { File, Paths } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import { getInfoAsync, uploadAsync, FileSystemUploadType } from 'expo-file-system/legacy';

import { base64Convertion } from '../data/data';

// Llamadas al servidor.
const BASE_URL = process.env.EXPO_PUBLIC_API_URL;
const DOCUMENTS_URL = `${BASE_URL}/api/documents/`;
const CATEGORIES_URL = `${BASE_URL}/api/categories/`;

// General formatting

function authHeaders(token, isJson) {
  return {
    ...(isJson && { 'Content-Type': 'application/json' }),
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}
  
async function parseResponse(response) {
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.detail || 'Error del servidor');;
  }

  return data;
}

// Document Actions

export async function loadDocuments(token, { category = 'all' } = {}) {
  const params = new URLSearchParams();
  if (category !== 'all') params.append('category', String(category));
  params.append('search', '');

  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${DOCUMENTS_URL}${query}`, {
    method: 'GET',
    headers: authHeaders(token, true),
  });
  const data = await parseResponse(response);
  return Array.isArray(data) ? data : data?.results ?? [];
}

export async function updateDocument(token, id, payload) {
  const response = await fetch(`${DOCUMENTS_URL}${id}/`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });
  return await parseResponse(response);
}

export async function deleteDocument(token, id) {
  const response = await fetch(`${DOCUMENTS_URL}${id}/`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  return await parseResponse(response);
}

//Category Actions

export async function createCategory(token, payload) {
  const response = await fetch(CATEGORIES_URL, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });
  return await parseResponse(response);
}

export async function loadCategories(token) {
  const response = await fetch(CATEGORIES_URL, {
    method: 'GET',
    headers: authHeaders(token, true),
  });

  const data = await parseResponse(response);
  return Array.isArray(data) ? data : data?.results ?? [];
}

export async function updateCategory(token, id, payload) {
  const response = await fetch(`${CATEGORIES_URL}${id}/`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });
  return await parseResponse(response);
}

export async function deleteCategory(token, id) {
  const response = await fetch(`${CATEGORIES_URL}${id}/`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  return await parseResponse(response);
}

// PDF Actions

export async function downloadAndOpenPdf(token, id, fileName) {
  const response = await fetch(`${DOCUMENTS_URL}${id}/file/`, {
    headers: authHeaders(token, false),
  });

  if (!response.ok) {
    throw new Error('No se pudo descargar el PDF protegido.');
  }

  const bytes = await response.bytes();
  const safeName = fileName;
  const localFile = new File(Paths.cache, safeName);
  localFile.write(bytes);

  if (await isAvailableAsync()) {
    await shareAsync(localFile.uri, {
      mimeType: 'application/pdf',
      dialogTitle: safeName,
    });
  }
  return localFile.uri;
}

export async function fetchProtectedPdfData(token, id, title) {
  const localFile = new File(Paths.cache, `${title}.pdf`);
  const response = await fetch(`${DOCUMENTS_URL}${id}/file/`, {
    headers: authHeaders(token, false),
  });

  if (!response.ok) {
    throw new Error('No se pudo descargar el PDF protegido.');
  }

  const bytes = await response.bytes();
  localFile.write(bytes);

  return {
    localUri: localFile.uri,
    base64: base64Convertion(bytes)
  };
}

export async function uploadPdfDocument(token, { pdfUri, title, categoryId }) {
  const fileInfo = await getInfoAsync(pdfUri);

  if (!fileInfo.exists) {
    throw new Error('Error en el PDF generado.');
  }

  const parameters = {
    title,
    page_count: String(1),
    ...(categoryId && { category: String(categoryId) }),
  };

  const result = await uploadAsync(DOCUMENTS_URL, pdfUri, {
    httpMethod: 'POST',
    uploadType: FileSystemUploadType.MULTIPART,
    fieldName: 'file',
    mimeType: 'application/pdf',
    parameters,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (result.status < 200 || result.status >= 300) {
      throw new Error(`${result.status}`);
  }

  let data = null;
  try {
    data = result.body ? JSON.parse(result.body) : null;
  } catch {
    data = result.status ? JSON.parse(result.status) : null;
  }

  return data;
}