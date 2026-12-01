import { cacheDirectory, writeAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { printToFileAsync } from 'expo-print';

const OCR_API_KEY = process.env.EXPO_PUBLIC_OCR_KEY;

export async function extractTextFromImage(imageUri) {
    const rawUri =
        imageUri.startsWith('file://') || imageUri.startsWith('content://')
        ? imageUri
        : `file://${imageUri}`;

    // Redimensiona y devuelve base64 directamente desde el manipulador nativo
    const manipulated = await manipulateAsync(
        rawUri,
        [{ resize: { width: 800 } }],
        {
        compress: 0.65,
        format: SaveFormat.JPEG,
        base64: true,
        }
    );

    if (!manipulated.base64) {
        throw new Error('No se pudo procesar la imagen.');
    }

    const formData = new FormData();
    formData.append('base64Image', `data:image/jpeg;base64,${manipulated.base64}`);
    formData.append('apikey', OCR_API_KEY);
    formData.append('language', 'spa');

    const response = await fetch('https://api.ocr.space/parse/image', {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        const rawError = await response.text().catch(() => '');
        throw new Error(`OCR HTTP ${response.status}: ${rawError}`);
    }

    const data = await response.json();

    if (data.IsErroredOnProcessing) {
        const detail = Array.isArray(data.ErrorMessage)
        ? data.ErrorMessage.join(', ')
        : data.ErrorMessage || 'Error al procesar la imagen en OCR.';
        throw new Error(detail);
    }

    const parsedText = data.ParsedResults?.map((r) => r.ParsedText).join('\n') || '';
    return parsedText.trim();
}

export async function convertTextToPdf(text, title) {
    const html = `
        <!DOCTYPE html>
        <html>
            <head>
                <meta charset="utf-8" />
            </head>
            <body>
                <div class="header">
                    <strong>${title}</strong>
                </div>
                <div class="content">${text}</div>
            </body>
        </html>
    `;

    const result = await printToFileAsync({ html, base64: true });
    const cleanName = title.trim();
    const destUri = `${cacheDirectory}${cleanName}_${Date.now()}.pdf`;
  
    await writeAsStringAsync(destUri, result.base64, {
      encoding: EncodingType.Base64,
    });
  
    return destUri;
}