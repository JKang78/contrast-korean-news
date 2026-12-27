import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type LiveRefreshOptions = {
  intervalMs?: number;
  autoStart?: boolean;
};

export const useLiveArticleRefresh = (
  onSuccess?: () => Promise<void> | void,
  options?: LiveRefreshOptions,
) => {
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const inflightRef = useRef<Promise<void> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const intervalMs = options?.intervalMs ?? 5 * 60 * 1000;
  const autoStart = options?.autoStart ?? false;

  const trigger = useCallback(async () => {
    if (inflightRef.current) return inflightRef.current;

    setRefreshing(true);

    const run = supabase.functions
      .invoke('collect-rss')
      .then(async ({ error }) => {
        if (error) {
          console.error('Live refresh failed', error);
          toast({
            title: '라이브 수집 실패',
            description: '최신 기사를 가져오지 못했습니다.',
            variant: 'destructive',
          });
          return;
        }
        if (onSuccess) {
          await onSuccess();
        }
      })
      .finally(() => {
        inflightRef.current = null;
        setRefreshing(false);
      });

    inflightRef.current = run;
    return run;
  }, [onSuccess, toast]);

  useEffect(() => {
    if (!autoStart) return;
    trigger();
    intervalRef.current = setInterval(() => {
      trigger();
    }, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoStart, intervalMs, trigger]);

  return { refreshing, trigger };
};
