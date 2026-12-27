export const BIAS_BUCKETS = ['좌파', '중도좌파', '중도', '중도우파', '우파', 'unknown'] as const;
export type BiasBucket = typeof BIAS_BUCKETS[number];

type StrictBiasBucket = Exclude<BiasBucket, 'unknown'>;

export const BIAS_DOMAIN_MAP: Record<StrictBiasBucket, string[]> = {
  좌파: [
    'hani.co.kr',
    'khan.co.kr',
    'ohmynews.com',
    'pressian.com',
    'vop.co.kr',
    'nocutnews.co.kr',
  ],
  중도좌파: [
    'mbc.co.kr',
    'kbs.co.kr',
    'ytn.co.kr',
    'jtbc.co.kr',
    'newstapa.org',
  ],
  중도: [
    'hankookilbo.com',
    'seoul.co.kr',
    'newsis.com',
    'yna.co.kr',
    'heraldcorp.com',
    'mt.co.kr',
  ],
  중도우파: [
    'mk.co.kr',
    'hankyung.com',
    'sbs.co.kr',
    'fnnews.com',
    'asiae.co.kr',
  ],
  우파: [
    'chosun.com',
    'joongang.co.kr',
    'donga.com',
    'segye.com',
    'munhwa.com',
    'kmib.co.kr',
    'tvchosun.com',
    'channela.co.kr',
  ],
};

const DOMAIN_LOOKUP = new Map<string, BiasBucket>();

for (const [bucket, domains] of Object.entries(BIAS_DOMAIN_MAP) as [StrictBiasBucket, string[]][]) {
  domains.forEach((domain) => {
    DOMAIN_LOOKUP.set(normalizeDomain(domain), bucket);
  });
}

const ALIAS_LOOKUP = new Map<string, BiasBucket>([
  ['hani', '좌파'],
  ['khan', '좌파'],
  ['ohmynews', '좌파'],
  ['pressian', '좌파'],
  ['vop', '좌파'],
  ['nocutnews', '좌파'],
  ['mbc', '중도좌파'],
  ['kbs', '중도좌파'],
  ['ytn', '중도좌파'],
  ['jtbc', '중도좌파'],
  ['newstapa', '중도좌파'],
  ['hankookilbo', '중도'],
  ['seoul', '중도'],
  ['newsis', '중도'],
  ['yna', '중도'],
  ['yonhap', '중도'],
  ['mt', '중도'],
  ['moneytoday', '중도'],
  ['mk', '중도우파'],
  ['hankyung', '중도우파'],
  ['sbs', '중도우파'],
  ['fnnews', '중도우파'],
  ['asiae', '중도우파'],
  ['chosun', '우파'],
  ['joongang', '우파'],
  ['donga', '우파'],
  ['segye', '우파'],
  ['munhwa', '우파'],
  ['kmib', '우파'],
  ['kukmin', '우파'],
  ['tvchosun', '우파'],
  ['channela', '우파'],
]);

export function normalizeDomain(value?: string | null): string {
  if (!value) return '';
  let working = value.trim().toLowerCase();
  if (!working) return '';

  try {
    if (!working.startsWith('http')) {
      working = `https://${working}`;
    }
    const url = new URL(working);
    working = url.hostname;
  } catch (_) {
    working = working.split('/')[0];
  }

  if (working.startsWith('www.')) {
    working = working.substring(4);
  }
  return working;
}

export function lookupBias(identifier?: string | null): BiasBucket {
  const domain = normalizeDomain(identifier);
  if (domain && DOMAIN_LOOKUP.has(domain)) {
    return DOMAIN_LOOKUP.get(domain)!;
  }

  if (identifier) {
    const cleaned = identifier.replace(/https?:\/\//gi, '').replace(/www\./gi, '').toLowerCase();
    for (const [alias, bucket] of ALIAS_LOOKUP.entries()) {
      if (cleaned.includes(alias)) {
        return bucket;
      }
    }
  }

  return 'unknown';
}

export function lookupBiasForArticle(options: {
  url?: string | null;
  publisher?: string | null;
  sourceId?: string | null;
  baseUrl?: string | null;
}): BiasBucket {
  const tried = [options.url, options.baseUrl, options.publisher, options.sourceId];
  for (const value of tried) {
    const bias = lookupBias(value);
    if (bias !== 'unknown') {
      return bias;
    }
  }
  return 'unknown';
}
