import AsyncStorage from '@react-native-async-storage/async-storage';

export interface QueuedAction {
  id: string;
  type: 'session' | 'feedback' | 'plan' | 'report';
  payload: any;
  createdAt: string;
  retryCount: number;
}

const QUEUE_STORAGE_KEY = '@vaanicare/offline_mutation_queue_v1';

export const queueService = {
  async getQueue(): Promise<QueuedAction[]> {
    try {
      const data = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      return data ? (JSON.parse(data) as QueuedAction[]) : [];
    } catch {
      return [];
    }
  },

  async enqueue(action: Omit<QueuedAction, 'id' | 'createdAt' | 'retryCount'>): Promise<QueuedAction> {
    const queue = await this.getQueue();
    const item: QueuedAction = {
      ...action,
      id: `queue-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
      retryCount: 0,
    };
    queue.push(item);
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    return item;
  },

  async dequeue(id: string): Promise<void> {
    const queue = await this.getQueue();
    const filtered = queue.filter((item) => item.id !== id);
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(filtered));
  },

  async incrementRetry(id: string): Promise<void> {
    const queue = await this.getQueue();
    const updated = queue.map((item) =>
      item.id === id ? { ...item, retryCount: item.retryCount + 1 } : item
    );
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(updated));
  },

  async clearQueue(): Promise<void> {
    await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
  },
};
