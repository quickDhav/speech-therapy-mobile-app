import {
  AudioModule,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import type { AudioPlayer, AudioRecorder } from 'expo-audio';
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
  recordingInstance: null as AudioRecorder | null,
  playerInstance: null as AudioPlayer | null,

  async requestAudioPermission(): Promise<boolean> {
    try {
      const response = await requestRecordingPermissionsAsync();
      return response.granted;
    } catch {
      return false;
    }
  },

  async startRecording(): Promise<void> {
    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    });
    const recorder = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
    await recorder.prepareToRecordAsync();
    recorder.record();
    this.recordingInstance = recorder;
  },

  async stopRecording(): Promise<AudioRecordingAttachment | null> {
    if (!this.recordingInstance) return null;
    try {
      const durationMs = Math.round((this.recordingInstance.currentTime ?? 0) * 1000);
      await this.recordingInstance.stop();
      const uri = this.recordingInstance.uri;
      this.recordingInstance = null;

      if (!uri) return null;

      return {
        id: `audio-${Date.now()}`,
        tempUri: uri,
        fileName: `speech_sample_${Date.now()}.m4a`,
        durationMs,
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
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
    const player = new AudioModule.AudioPlayer({ uri }, 250, false, 0, false);
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        onFinish?.();
      }
    });
    player.play();
    this.playerInstance = player;
  },

  async stopSound(): Promise<void> {
    if (this.playerInstance) {
      try {
        this.playerInstance.pause();
        this.playerInstance.remove();
      } catch {}
      this.playerInstance = null;
    }
  },
};
