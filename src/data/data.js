export function previewUri(uri) {
    return uri && !uri.startsWith('file://') && !uri.startsWith('http')
    ? `file://${uri}`
    : uri;
};

export function base64Convertion(bytes) {
  // Uint8Array a Base64 para renderizarlo
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }

  return btoa(binary);
}