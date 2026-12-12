import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchLiveMarketBoard,
  LiveBoardRecord,
  LiveBoardResponse,
} from '@/services/marketService';

export type BoardConnectionStatus =
  | 'loading'
  | 'connected'
  | 'cached'
  | 'offline'
  | 'unconfigured'
  | 'unavailable';

const REFRESH_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export function useLiveMarketPrices() {
  const [records, setRecords] = useState<LiveBoardRecord[]>([]);
  const [meta, setMeta] = useState<Omit<LiveBoardResponse, 'records'> | null>(null);
  const [status, setStatus] = useState<BoardConnectionStatus>('loading');
  const [statusMessage, setStatusMessage] = useState<string>('Connecting to AGMARKNET...');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async (forceRefresh = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRefreshing(true);

    const outcome = await fetchLiveMarketBoard(
      { state: 'Karnataka', limit: 200, force_refresh: forceRefresh },
      controller.signal
    );

    if (controller.signal.aborted) return;
    setIsRefreshing(false);

    if (outcome.ok) {
      const { records: recs, ...rest } = outcome.data;
      setRecords(recs);
      setMeta(rest);
      setStatus(rest.cached ? 'cached' : 'connected');
      setStatusMessage(
        rest.cached
          ? `Cached Data — Report date ${rest.latest_report_date ?? 'N/A'}`
          : 'Connected — Latest reports available'
      );
      return;
    }

    if (outcome.reason === 'canceled') return;
    const errReason = outcome.reason;

    setRecords((prev) => {
      if (prev.length > 0) {
        setStatus('cached');
        setStatusMessage(`Cached Data — Offline fallback (${outcome.message})`);
      } else {
        setStatus(errReason);
        setStatusMessage(outcome.message);
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    void load(false);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void load(false);
      }
    }, REFRESH_INTERVAL_MS);
    return () => {
      window.clearInterval(id);
      abortRef.current?.abort();
    };
  }, [load]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return {
    records,
    meta,
    status,
    statusMessage,
    isRefreshing,
    refresh,
  };
}
