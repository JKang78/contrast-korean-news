import type { BiasBucket } from "@/lib/biasMap";

const biasBadgeClassMap: Record<BiasBucket, string> = {
  좌파: 'border-red-400/50 text-red-200 bg-red-500/10',
  중도좌파: 'border-rose-300/50 text-rose-100 bg-rose-500/10',
  중도: 'border-amber-300/40 text-amber-100 bg-amber-500/10',
  중도우파: 'border-sky-400/40 text-sky-100 bg-sky-500/10',
  우파: 'border-blue-400/60 text-blue-100 bg-blue-500/10',
  unknown: 'border-white/30 text-white/70 bg-white/5',
};

export const getBiasBadgeClass = (bias: BiasBucket) => biasBadgeClassMap[bias] ?? biasBadgeClassMap.unknown;

export const formatBiasLabel = (bias: BiasBucket) => (bias === 'unknown' ? '중립 미확인' : bias);
