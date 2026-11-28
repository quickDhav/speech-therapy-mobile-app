import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Linking } from 'react-native';
import { MediaAttachment } from '../types/clinical';

export type PermissionOutcome = 'granted' | 'denied' | 'revoked';

export interface MediaPickResult {
  outcome: PermissionOutcome;
  cancelled?: boolean;
  attachment?: MediaAttachment;
  message?: string;
}

const MEDIA_DIR = `${FileSystem.documentDirectory ?? ''}clinical-media/`;

async function ensureMediaDir(): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(MEDIA_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(MEDIA_DIR, { intermediates: true });
  }
}

export const mediaService = {
  /**
   * Requests camera or media library permission and handles granted, denied,
   * and permanently-revoked (canAskAgain: false) outcomes gracefully.
   */
  async pickClinicalMedia(source: 'camera' | 'gallery'): Promise<MediaPickResult> {
    const permResult =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permResult.granted) {
      if (!permResult.canAskAgain) {
        return {
          outcome: 'revoked',
          message: `${
            source === 'camera' ? 'Camera' : 'Photo Library'
          } permission was permanently denied. Please enable it in device Settings to attach clinical evidence.`,
        };
      }
      return {
        outcome: 'denied',
        message: `${
          source === 'camera' ? 'Camera' : 'Photo Library'
        } permission is required to capture or select therapy worksheet photos.`,
      };
    }

    const pickerResult =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.75,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.75,
          });

    if (pickerResult.canceled || !pickerResult.assets?.length) {
      return { outcome: 'granted', cancelled: true };
    }

    const asset = pickerResult.assets[0];
    const fileName =
      asset.fileName || `slt_evidence_${Date.now()}.jpg`;

    // Return a TEMPORARY local reference first so the user can preview it
    // before committing it to persistent app storage.
    return {
      outcome: 'granted',
      attachment: {
        id: `media-${Date.now()}`,
        tempUri: asset.uri,
        fileName,
        storageState: 'temporary',
        createdAt: new Date().toISOString(),
      },
    };
  },

  /**
   * Promotes a temporary picker URI to a persisted file in the app's
   * permanent documentDirectory so it survives cache eviction & app restarts.
   */
  async persistMediaAttachment(
    tempAttachment: MediaAttachment,
    caption?: string
  ): Promise<MediaAttachment> {
    let persistedUri = tempAttachment.tempUri;

    try {
      if (FileSystem.documentDirectory) {
        await ensureMediaDir();
        const destUri = `${MEDIA_DIR}${tempAttachment.id}_${tempAttachment.fileName}`;
        await FileSystem.copyAsync({
          from: tempAttachment.tempUri,
          to: destUri,
        });
        persistedUri = destUri;
      }
    } catch (err) {
      console.warn('Could not copy media to documentDirectory, keeping URI:', err);
    }

    return {
      ...tempAttachment,
      persistedUri,
      storageState: 'persisted',
      caption: caption?.trim() || undefined,
    };
  },

  openAppSettings(): void {
    Linking.openSettings().catch((err) =>
      console.warn('Unable to open settings:', err)
    );
  },
};
