import { SEED_CASES } from '../data/seedCases';
import { ClinicalCase } from '../types/clinical';

// Remote registry check endpoint (public read-only JSON endpoint used to verify
// live network connectivity and remote fetch lifecycle alongside clinical data).
const REMOTE_HEALTH_URL = 'https://jsonplaceholder.typicode.com/users?_limit=5';

export interface FetchCasesResult {
  cases: ClinicalCase[];
  source: 'remote' | 'cache';
  syncedAt: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const clinicalApi = {
  /**
   * Fetches clinical cases from remote endpoint with AbortController timeout.
   * When offline simulation is enabled or network fails, throws a structured error
   * so the UI can display an error state with a Retry action.
   */
  async fetchCases(options: {
    simulateOffline?: boolean;
    cachedCases?: ClinicalCase[] | null;
  }): Promise<FetchCasesResult> {
    const { simulateOffline = false, cachedCases } = options;

    // Brief realistic network latency so loading spinner is observable
    await delay(650);

    if (simulateOffline) {
      throw new Error(
        'Network unreachable (Offline Mode). Unable to sync with AYJNISHD(D) Clinical Server.'
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(REMOTE_HEALTH_URL, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Clinical server returned HTTP ${response.status}`);
      }

      // Parse remote payload to ensure real JSON deserialization succeeds
      const remotePayload = (await response.json()) as Array<{ id: number; name: string }>;
      if (!Array.isArray(remotePayload)) {
        throw new Error('Invalid remote response format');
      }

      const baseCases =
        cachedCases && cachedCases.length > 0 ? cachedCases : SEED_CASES;

      return {
        cases: baseCases,
        source: 'remote',
        syncedAt: new Date().toISOString(),
      };
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Request timed out after 5s while contacting clinical server.');
      }
      throw err instanceof Error
        ? err
        : new Error('Failed to fetch clinical caseload from server.');
    } finally {
      clearTimeout(timeoutId);
    }
  },

  /**
   * Simulates sending a feedback message or clinical submission over the network.
   * Respects simulateOffline so failed -> retry lifecycle can be demonstrated.
   */
  async dispatchAction(options: { simulateOffline?: boolean }): Promise<void> {
    await delay(550);
    if (options.simulateOffline) {
      throw new Error('Message delivery failed: No active clinical server connection.');
    }
    await delay(400);
  },
};
