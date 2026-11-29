jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (key: string) => store[key] || null),
    setItem: jest.fn(async (key: string, val: string) => {
      store[key] = val;
    }),
    removeItem: jest.fn(async (key: string) => {
      delete store[key];
    }),
    clear: jest.fn(async () => {
      store = {};
    }),
  };
});

import { queueService } from '../../src/services/queue';

describe('queueService', () => {
  beforeEach(async () => {
    await queueService.clearQueue();
  });

  it('enqueues an offline action and persists it', async () => {
    const item = await queueService.enqueue({
      type: 'session',
      payload: { sessionId: 'test-123' },
    });
    expect(item.id).toBeDefined();
    expect(item.type).toBe('session');

    const queue = await queueService.getQueue();
    expect(queue.length).toBe(1);
    expect(queue[0].payload.sessionId).toBe('test-123');
  });

  it('dequeues an action upon successful sync', async () => {
    const item = await queueService.enqueue({
      type: 'feedback',
      payload: { text: 'Hello' },
    });
    await queueService.dequeue(item.id);

    const queue = await queueService.getQueue();
    expect(queue.length).toBe(0);
  });
});
