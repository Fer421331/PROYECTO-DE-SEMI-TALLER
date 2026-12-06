
import { google } from 'googleapis';
import { oauth2Client, cargarTokens } from '../config/googleOAuth.js';
import { Readable } from 'node:stream';

interface ImagenDrive {
  fileId: string;
  url: string;
}

export interface ArchivoImagenDrive {
  fileId: string;
  nombre: string;
  mimeType: string;
  url: string;
}

const drive = google.drive({
  version: 'v3',
  auth: oauth2Client,
});

const verificarAutorizacion = async (): Promise<void> => {
  const autorizado = await cargarTokens();

  if (!autorizado) {
    throw new Error('Google Drive no está autorizado. Visita /auth/google');
  }

  if (!oauth2Client.credentials.refresh_token) {
    throw new Error('No existe un refresh token de Google Drive');
  }
};

// Subir imagen
export const subirImagenDrive = async (
  archivo: Express.Multer.File,
): Promise<ImagenDrive> => {
  await verificarAutorizacion();

  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!folderId) {
    throw new Error('No se ha configurado el ID de la carpeta de Google Drive');
  }

  const respuesta = await drive.files.create({
    requestBody: {
      name: `${Date.now()}-${archivo.originalname}`,
      mimeType: archivo.mimetype,
      parents: [folderId],
    },
    media: {
      mimeType: archivo.mimetype,
      body: Readable.from(archivo.buffer),
    },
    fields: 'id, name',
  });

  const fileId = respuesta.data.id;

  if (!fileId) {
    throw new Error('Google Drive no devolvió el ID de la imagen');
  }

  return {
    fileId,
    url: `https://drive.google.com/file/d/${fileId}/view`,
  };
};

// Listar todas las imágenes de una carpeta de Google Drive
export const listarImagenesCarpetaDrive =
  async (): Promise<ArchivoImagenDrive[]> => {
    await verificarAutorizacion();

    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

    if (!folderId) {
      throw new Error('No se ha configurado el ID de la carpeta de Google Drive');
    }

    const imagenes: ArchivoImagenDrive[] = [];
    let pageToken: string | undefined;

    do {
      const respuesta = await drive.files.list({
        q: `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`,
        pageSize: 1000,
        pageToken,
        orderBy: 'name',
        fields: 'nextPageToken, files(id, name, mimeType, webViewLink)',
      });

      const archivos = respuesta.data.files ?? [];

      for (const archivo of archivos) {
        if (!archivo.id || !archivo.name) continue;

        imagenes.push({
          fileId: archivo.id,
          nombre: archivo.name,
          mimeType: archivo.mimeType ?? 'image/jpeg',
          url: `https://drive.google.com/file/d/${archivo.id}/view`,
        });
      }

      pageToken = respuesta.data.nextPageToken ?? undefined;
    } while (pageToken);

    return imagenes;
  };

// Leer imagen para servirla desde la API
export const obtenerStreamImagenDrive = async (
  fileId: string,
): Promise<{ stream: Readable; mimeType: string }> => {
  await verificarAutorizacion();

  const meta = await drive.files.get({
    fileId,
    fields: 'mimeType',
  });

  const respuesta = await drive.files.get(
    { fileId, alt: 'media' },
    { responseType: 'stream' },
  );

  return {
    stream: respuesta.data as Readable,
    mimeType: meta.data.mimeType ?? 'image/jpeg',
  };
};

// Eliminar imagen
export const eliminarImagenDrive = async (
  fileId: string,
): Promise<void> => {
  await verificarAutorizacion();
  await drive.files.delete({ fileId });
};
