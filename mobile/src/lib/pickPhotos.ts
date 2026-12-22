import * as ImagePicker from 'expo-image-picker';

import type { PhotoInfo } from '@shared/photos';

export interface PickedPhoto extends PhotoInfo {
  uri: string;
}

/** Opens the photo library. Returns an empty list when the user cancels. */
export async function pickPhotos({ multiple = false } = {}): Promise<PickedPhoto[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: multiple,
    quality: 0.8,
  });
  if (result.canceled) return [];
  return Promise.all(
    result.assets.map(async (a) => ({
      uri: a.uri,
      name: a.fileName ?? a.uri.split('/').pop() ?? 'photo.jpg',
      type: a.mimeType ?? '',
      size: a.fileSize ?? (await readPhoto(a)).byteLength,
    })),
  );
}

/** The photo's bytes. Supabase uploads on React Native need an ArrayBuffer, not a Blob. */
export const readPhoto = async (p: { uri: string }) => (await fetch(p.uri)).arrayBuffer();
