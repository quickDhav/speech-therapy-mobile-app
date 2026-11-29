import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { AudioRecordingAttachment } from '../types/clinical';

const AUDIO_DIR = `${FileSystem.documentDirectory ?? ''}clinical-audio/`;

async function ensureAudioDir(): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(AUDIO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(AUDIO_DIR, { intermediates: true });
  }
}

export const audioService = {
  recordingInstance: null as Audio.Recording | null,
  soundInstance: null as Audio.Sound | null,

  async requestAudioPermission(): Promise<boolean> {
    try {
      const response = await Audio.requestPermissionsAsync();
      return response.granted;
    } catch {
      return false;
    }
  },

  async startRecording(): Promise<void> {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });
    const recording = new Audio.Recording();
    await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
    await recording.startAsync();
    this.recordingInstance = recording;
  },

  async stopRecording(): Promise<AudioRecordingAttachment | null> {
    if (!this.recordingInstance) return null;
    try {
      await this.recordingInstance.stopAndUnloadAsync();
      const uri = this.recordingInstance.getURI();
      const status = await this.recordingInstance.getStatusAsync();
      this.recordingInstance = null;

      if (!uri) return null;

      return {
        id: `audio-${Date.now()}`,
        tempUri: uri,
        fileName: `speech_sample_${Date.now()}.m4a`,
        durationMs: status.durationMillis ?? 0,
        storageState: 'temporary',
        createdAt: new Date().toISOString(),
      };
    } catch {
      this.recordingInstance = null;
      return null;
    }
  },

  async persistAudio(attachment: AudioRecordingAttachment): Promise<AudioRecordingAttachment> {
    let persistedUri = attachment.tempUri;
    try {
      if (FileSystem.documentDirectory) {
        await ensureAudioDir();
        const dest = `${AUDIO_DIR}${attachment.id}_${attachment.fileName}`;
        await FileSystem.copyAsync({
          from: attachment.tempUri,
          to: dest,
        });
        persistedUri = dest;
      }
    } catch (err) {
      console.warn('Could not persist audio file:', err);
    }

    return {
      ...attachment,
      persistedUri,
      storageState: 'persisted',
    };
  },

  async playSound(uri: string, onFinish?: () => void): Promise<void> {
    await this.stopSound();
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true },
      (status) => {
        if (status.isLoaded && status.didJustFinish) {
          onFinish?.();
        }
      }
    );
    this.soundInstance = sound;
  },

  async stopSound(): Promise<void> {
    if (this.soundInstance) {
      try {
        await this.soundInstance.stopAsync();
        await this.soundInstance.unloadAsync();
      } catch {}
      this.soundInstance = null;
    }
  },
};
