import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { lookupBiasForArticle, BiasBucket } from '../_shared/biasMap.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Source {
  id: string;
  name: string;
  rss: string;
  baseUrl: string;
  defaultIdeology: 'LEFT' | 'CENTER_LEFT' | 'CENTER' | 'CENTER_RIGHT' | 'RIGHT';
  defaultScore: number;
  country: 'KR' | 'GLOBAL';
}

const SOURCES: Source[] = [
  // 구글 뉴스 (중도) - 여러 언론사 통합
  { id: 'google-news-kr', name: '구글뉴스', rss: 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko', baseUrl: 'https://news.google.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'google-news-politics', name: '구글뉴스-정치', rss: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtdHZHZ0pMVWlnQVAB?hl=ko&gl=KR&ceid=KR%3Ako', baseUrl: 'https://news.google.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'google-news-business', name: '구글뉴스-경제', rss: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGxtMXdTQW1kdkdnSkxVaWdBUAE?hl=ko&gl=KR&ceid=KR%3Ako', baseUrl: 'https://news.google.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'google-news-tech', name: '구글뉴스-기술', rss: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtdHZHZ0pMVWlnQVAB?hl=ko&gl=KR&ceid=KR%3Ako', baseUrl: 'https://news.google.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'google-news-world', name: '구글뉴스-국제', rss: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FtdHZHZ0pMVWlnQVAB?hl=ko&gl=KR&ceid=KR%3Ako', baseUrl: 'https://news.google.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },

  // 네이버 뉴스 섹션 (중도)
  { id: 'naver-politics', name: '네이버-정치', rss: 'https://news.naver.com/rss/section/100.xml', baseUrl: 'https://news.naver.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'naver-economy', name: '네이버-경제', rss: 'https://news.naver.com/rss/section/101.xml', baseUrl: 'https://news.naver.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'naver-society', name: '네이버-사회', rss: 'https://news.naver.com/rss/section/102.xml', baseUrl: 'https://news.naver.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'naver-culture', name: '네이버-문화', rss: 'https://news.naver.com/rss/section/103.xml', baseUrl: 'https://news.naver.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'naver-world', name: '네이버-세계', rss: 'https://news.naver.com/rss/section/104.xml', baseUrl: 'https://news.naver.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'naver-it', name: '네이버-IT과학', rss: 'https://news.naver.com/rss/section/105.xml', baseUrl: 'https://news.naver.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },

  // 진보 (1-2점) - 13개
  { id: 'hankyoreh', name: '한겨레', rss: 'https://www.hani.co.kr/rss/', baseUrl: 'https://www.hani.co.kr', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  { id: 'khan', name: '경향신문', rss: 'https://www.khan.co.kr/rss/rssdata/kh_news.xml', baseUrl: 'https://www.khan.co.kr', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  { id: 'ohmynews', name: '오마이뉴스', rss: 'http://rss.ohmynews.com/rss/top_news.xml', baseUrl: 'http://www.ohmynews.com', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  { id: 'pressian', name: '프레시안', rss: 'https://www.pressian.com/data/rss/news.xml', baseUrl: 'https://www.pressian.com', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  { id: 'sisain', name: '시사IN', rss: 'https://www.sisain.co.kr/news/articleList.html?sc_serial_code=RSS', baseUrl: 'https://www.sisain.co.kr', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  { id: 'nocutnews', name: '노컷뉴스', rss: 'https://www.nocutnews.co.kr/news/rss.aspx', baseUrl: 'https://www.nocutnews.co.kr', defaultIdeology: 'LEFT', defaultScore: 2, country: 'KR' },
  { id: 'newscham', name: '참세상', rss: 'http://www.newscham.net/news/rss.php', baseUrl: 'http://www.newscham.net', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  { id: 'dailyseop', name: '데일리서프라이즈', rss: 'https://www.dailyseop.com/rss/allArticle.xml', baseUrl: 'https://www.dailyseop.com', defaultIdeology: 'LEFT', defaultScore: 2, country: 'KR' },
  { id: 'ildaro', name: '일다', rss: 'http://www.ildaro.com/rss/allArticle.xml', baseUrl: 'http://www.ildaro.com', defaultIdeology: 'LEFT', defaultScore: 2, country: 'KR' },
  { id: 'vop', name: '민중의소리', rss: 'http://www.vop.co.kr/rss/allArticle.xml', baseUrl: 'http://www.vop.co.kr', defaultIdeology: 'LEFT', defaultScore: 1, country: 'KR' },
  
  // 중도진보 (3-4점) - 8개
  { id: 'hankook', name: '한국일보', rss: 'https://www.hankookilbo.com/News/GoodNews', baseUrl: 'https://www.hankookilbo.com', defaultIdeology: 'CENTER_LEFT', defaultScore: 3, country: 'KR' },
  { id: 'mediatoday', name: '미디어오늘', rss: 'http://www.mediatoday.co.kr/rss/allArticle.xml', baseUrl: 'http://www.mediatoday.co.kr', defaultIdeology: 'CENTER_LEFT', defaultScore: 3, country: 'KR' },
  { id: 'newstapa', name: '뉴스타파', rss: 'https://newstapa.org/feed', baseUrl: 'https://newstapa.org', defaultIdeology: 'CENTER_LEFT', defaultScore: 3, country: 'KR' },
  
  // 중도 (5점) - 11개
  { id: 'jtbc', name: 'JTBC', rss: 'https://fs.jtbc.co.kr/RSS/newsflash.xml', baseUrl: 'https://news.jtbc.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'ytn', name: 'YTN', rss: 'https://www.ytn.co.kr/_ln/0101_xml.xml', baseUrl: 'https://www.ytn.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'sbs', name: 'SBS', rss: 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01', baseUrl: 'https://news.sbs.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'kbs', name: 'KBS', rss: 'https://news.kbs.co.kr/rss/news/news_politics.xml', baseUrl: 'https://news.kbs.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'mbc', name: 'MBC', rss: 'https://imnews.imbc.com/rss/news/news_00.xml', baseUrl: 'https://imnews.imbc.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'newsis', name: '뉴시스', rss: 'https://www.newsis.com/RSS/sokbo.xml', baseUrl: 'https://www.newsis.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'yonhap', name: '연합뉴스', rss: 'https://www.yna.co.kr/rss/news.xml', baseUrl: 'https://www.yna.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'edaily', name: '이데일리', rss: 'https://www.edaily.co.kr/rss/rss.asp', baseUrl: 'https://www.edaily.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'moneytoday', name: '머니투데이', rss: 'https://rss.mt.co.kr/mt_news.xml', baseUrl: 'https://news.mt.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'asiae', name: '아시아경제', rss: 'https://rss.asiae.co.kr/RSS/newspaper.xml', baseUrl: 'https://www.asiae.co.kr', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  { id: 'fnnews', name: '파이낸셜뉴스', rss: 'https://www.fnnews.com/rss/news_all.xml', baseUrl: 'https://www.fnnews.com', defaultIdeology: 'CENTER', defaultScore: 5, country: 'KR' },
  
  // 중도보수 (6-7점) - 8개
  { id: 'joongang', name: '중앙일보', rss: 'https://rss.joins.com/joins_news_list.xml', baseUrl: 'https://www.joongang.co.kr', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  { id: 'munhwa', name: '문화일보', rss: 'http://www.munhwa.com/news/rss_news.xml', baseUrl: 'http://www.munhwa.com', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  { id: 'kukmin', name: '국민일보', rss: 'http://rss.kmib.co.kr/data/kmibRssAll.xml', baseUrl: 'http://www.kmib.co.kr', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  { id: 'seoul', name: '서울신문', rss: 'https://www.seoul.co.kr/rss/0101.xml', baseUrl: 'https://www.seoul.co.kr', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  { id: 'sedaily', name: '서울경제', rss: 'https://www.sedaily.com/RSS/S00.xml', baseUrl: 'https://www.sedaily.com', defaultIdeology: 'CENTER_RIGHT', defaultScore: 7, country: 'KR' },
  { id: 'hankyung', name: '한국경제', rss: 'https://www.hankyung.com/feed/', baseUrl: 'https://www.hankyung.com', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  { id: 'mk', name: '매일경제', rss: 'https://www.mk.co.kr/rss/30000001/', baseUrl: 'https://www.mk.co.kr', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  { id: 'etnews', name: '전자신문', rss: 'https://www.etnews.com/news/rss.xml', baseUrl: 'https://www.etnews.com', defaultIdeology: 'CENTER_RIGHT', defaultScore: 6, country: 'KR' },
  
  // 보수 (8-9점) - 10개
  { id: 'chosun', name: '조선일보', rss: 'https://www.chosun.com/arc/outboundfeeds/rss/?outputType=xml', baseUrl: 'https://www.chosun.com', defaultIdeology: 'RIGHT', defaultScore: 8, country: 'KR' },
  { id: 'donga', name: '동아일보', rss: 'https://www.donga.com/news/article/all/rss', baseUrl: 'https://www.donga.com', defaultIdeology: 'RIGHT', defaultScore: 8, country: 'KR' },
  { id: 'wowkorea', name: 'WOW코리아', rss: 'http://www.wowkorea.jp/news/Korea/rss_newslist.asp', baseUrl: 'http://www.wowkorea.jp', defaultIdeology: 'RIGHT', defaultScore: 8, country: 'KR' },
  { id: 'joseilbo', name: '조세일보', rss: 'http://www.joseilbo.com/rss/allArticle.xml', baseUrl: 'http://www.joseilbo.com', defaultIdeology: 'RIGHT', defaultScore: 7, country: 'KR' },
  { id: 'pennmike', name: '펜앤드마이크', rss: 'http://www.pennmike.com/rss/allArticle.xml', baseUrl: 'http://www.pennmike.com', defaultIdeology: 'RIGHT', defaultScore: 9, country: 'KR' },
  { id: 'newdaily', name: '뉴데일리', rss: 'http://www.newdaily.co.kr/rss/allArticle.xml', baseUrl: 'http://www.newdaily.co.kr', defaultIdeology: 'RIGHT', defaultScore: 8, country: 'KR' },
  { id: 'dt', name: '디지털타임스', rss: 'http://www.dt.co.kr/contents/rss/news.xml', baseUrl: 'http://www.dt.co.kr', defaultIdeology: 'RIGHT', defaultScore: 7, country: 'KR' },
  { id: 'segye', name: '세계일보', rss: 'https://www.segye.com/Articles/RSSList', baseUrl: 'https://www.segye.com', defaultIdeology: 'RIGHT', defaultScore: 8, country: 'KR' },
];

const TOPICS = ['정치', '경제', '사회', '국제', 'IT·과학', '문화'] as const;

function mapIdeology(ideology: 'LEFT' | 'CENTER_LEFT' | 'CENTER' | 'CENTER_RIGHT' | 'RIGHT'): 'LEFT' | 'CENTER' | 'RIGHT' {
  if (ideology === 'LEFT' || ideology === 'CENTER_LEFT') return 'LEFT';
  if (ideology === 'CENTER') return 'CENTER';
  if (ideology === 'CENTER_RIGHT' || ideology === 'RIGHT') return 'RIGHT';
  return 'CENTER';
}

function extractKeywords(text: string): string[] {
  const keywords: string[] = [];
  const commonKeywords = ['대통령', '정부', '국회', '국민', '경제', '기업', '북한', '미국', '중국', '일본'];
  
  commonKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      keywords.push(keyword);
    }
  });
  
  return keywords.slice(0, 5);
}

function categorizeTopic(title: string, description: string): string {
  const text = `${title} ${description}`.toLowerCase();
  
  // 스포츠 기사는 필터링
  if (text.match(/야구|축구|농구|배구|골프|올림픽|스포츠|선수|경기/)) return 'SPORTS';
  
  if (text.match(/정치|대통령|국회|정당|선거|의원/)) return '정치';
  if (text.match(/경제|기업|주식|금융|무역|코스피/)) return '경제';
  if (text.match(/사회|사건|범죄|교육|의료|복지/)) return '사회';
  if (text.match(/국제|미국|중국|일본|북한|유럽/)) return '국제';
  if (text.match(/it|과학|기술|인공지능|스마트폰|반도체/)) return 'IT·과학';
  if (text.match(/문화|영화|음악|예술/)) return '문화';
  
  return '사회';
}

// Analyze article using AI with Lovable AI
async function analyzeArticleWithAI(
  title: string, 
  description: string,
  defaultIdeology: string,
  defaultScore: number
): Promise<{
  topic: string;
  keywords: string[];
  adjustedScore: number;
  governmentStance: 'supportive' | 'critical' | 'neutral';
  factOpinionRatio: number;
}> {
  try {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    
    if (!OPENAI_API_KEY) {
      console.log('OPENAI_API_KEY not found, using basic analysis');
      return {
        topic: categorizeTopic(title, description),
        keywords: extractKeywords(`${title} ${description}`),
        adjustedScore: defaultScore,
        governmentStance: 'neutral',
        factOpinionRatio: 50
      };
    }

    const prompt = `다음 기사를 분석해주세요:
제목: ${title}
요약: ${description}

기본 성향 점수: ${defaultScore} (1-9, 1=진보, 9=보수)

다음 항목을 JSON 형식으로 반환해주세요:
1. topic: 주제 분류 (정치, 경제, 사회, 국제, IT·과학, 문화 중 하나)
2. keywords: 핵심 키워드 배열 (최대 3개, 고유명사나 주요 이슈 중심으로. 예: '윤석열', '한동훈', '민주당', '이재명', '탄핵', '부동산', '금리' 등. '기업', '정부', '국회' 같은 일반적인 단어는 제외)
3. scoreAdjustment: 기본 점수 조정값 (-2에서 +2 사이, 기사 내용이 더 진보적이면 음수, 보수적이면 양수)
4. governmentStance: 정부 정책에 대한 태도 (supportive, critical, neutral)
5. factOpinionRatio: 팩트 중심 비율 (0-100, 높을수록 팩트 중심)`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [
          { role: 'system', content: '당신은 뉴스 기사를 분석하는 전문가입니다. 객관적이고 정확한 분석을 제공합니다.' },
          { role: 'user', content: prompt }
        ],
        tools: [{
          type: 'function',
          function: {
            name: 'analyze_article',
            description: '기사를 분석하고 구조화된 결과를 반환합니다.',
            parameters: {
              type: 'object',
              properties: {
                topic: { 
                  type: 'string',
                  enum: ['정치', '경제', '사회', '국제', 'IT·과학', '문화']
                },
                keywords: {
                  type: 'array',
                  items: { type: 'string' },
                  maxItems: 3
                },
                scoreAdjustment: {
                  type: 'number',
                  minimum: -2,
                  maximum: 2
                },
                governmentStance: {
                  type: 'string',
                  enum: ['supportive', 'critical', 'neutral']
                },
                factOpinionRatio: {
                  type: 'number',
                  minimum: 0,
                  maximum: 100
                }
              },
              required: ['topic', 'keywords', 'scoreAdjustment', 'governmentStance', 'factOpinionRatio']
            }
          }
        }],
        tool_choice: { type: 'function', function: { name: 'analyze_article' } },
        max_completion_tokens: 1000
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      const adjustedScore = Math.max(1, Math.min(9, defaultScore + result.scoreAdjustment));
      
      return {
        topic: result.topic,
        keywords: result.keywords,
        adjustedScore,
        governmentStance: result.governmentStance,
        factOpinionRatio: result.factOpinionRatio
      };
    }

    throw new Error('Invalid AI response format');

  } catch (error) {
    console.error('Error in AI analysis:', error);
    return {
      topic: categorizeTopic(title, description),
      keywords: extractKeywords(`${title} ${description}`),
      adjustedScore: defaultScore,
      governmentStance: 'neutral',
      factOpinionRatio: 50
    };
  }
}

function stripHtml(input?: string | null): string {
  if (!input) return '';
  return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function getPerspectivePair(bias: BiasBucket): { a: BiasBucket; b: BiasBucket } {
  switch (bias) {
    case '좌파':
      return { a: '좌파', b: '우파' };
    case '중도좌파':
      return { a: '중도좌파', b: '중도우파' };
    case '중도우파':
      return { a: '중도우파', b: '중도좌파' };
    case '우파':
      return { a: '우파', b: '좌파' };
    case '중도':
      return { a: '좌파', b: '우파' };
    default:
      return { a: '중도', b: '중도' };
  }
}

type SummaryResult = { a: string | null; b: string | null };

async function generatePerspectiveSummaries(params: {
  title: string;
  description: string;
  content?: string;
  bias: BiasBucket;
}): Promise<SummaryResult> {
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    return { a: null, b: null };
  }

  const prompt = `INPUT:
- news_title: ${params.title}
- news_description: ${params.description}
- news_content: ${params.content ?? params.description}
- original_bias: ${params.bias}

TASK:
1. Write a concise 3-4 sentence summary from the SAME political perspective as the original bias (if original bias is '중도', use 좌파 framing). Output this as a_side_summary.
2. Write a concise 3-4 sentence summary from the OPPOSITE political perspective (if original bias is '중도', use 우파 framing). Output this as b_side_summary.
- Always stay grounded in the provided facts.
- Do NOT add new facts; only adjust framing, tone, or emphasis.
- Use natural Korean consistent with typical political framing styles.

OUTPUT JSON:
{
  "a_side_summary": "...",
  "b_side_summary": "..."
}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        response_format: { type: 'json_object' },
        temperature: 0.4,
        messages: [
          { role: 'system', content: '당신은 한국 정치 기사를 다양한 시각으로 요약하는 전문가입니다. JSON 형식으로만 응답하세요.' },
          { role: 'user', content: prompt },
        ],
        max_completion_tokens: 600,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('[summary] OpenAI request failed:', text);
      return { a: null, b: null };
    }

    const completion = await response.json();
    const content = completion?.choices?.[0]?.message?.content;
    if (!content) return { a: null, b: null };

    const parsed = JSON.parse(content);
    return {
      a: typeof parsed.a_side_summary === 'string' ? parsed.a_side_summary : null,
      b: typeof parsed.b_side_summary === 'string' ? parsed.b_side_summary : null,
    };
  } catch (error) {
    console.error('[summary] Failed to generate perspective summaries:', error);
    return { a: null, b: null };
  }
}

async function parseRSS(url: string, source: Source) {
  try {
    const response = await fetch(url);
    const xml = await response.text();
    
    const items: any[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;
    let count = 0;
    const MAX_ITEMS = 30; // 최적화: 더 빠른 수집을 위해 30개로 제한
    
    // 구글 뉴스는 더 많은 AI 분석 할당 (10개), 일반 언론사는 5개
    const AI_ANALYSIS_LIMIT = source.id.startsWith('google-news') ? 10 : 5;
    
    while ((match = itemRegex.exec(xml)) !== null && count < MAX_ITEMS) {
      const item = match[1];
      
      const title = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>|<title>(.*?)<\/title>/)?.[1] || item.match(/<title>(.*?)<\/title>/)?.[1] || '';
      const description = item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>|<description>(.*?)<\/description>/)?.[1] || item.match(/<description>(.*?)<\/description>/)?.[1] || '';
      const link = item.match(/<link>(.*?)<\/link>/)?.[1] || '';
      const pubDate = item.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] || new Date().toISOString();
      
      // 썸네일 이미지 추출 - 여러 방법 시도
      let thumbnail = null;
      const mediaContent = item.match(/<media:content[^>]*url=["'](.*?)["']/i)?.[1];
      const mediaThumbnail = item.match(/<media:thumbnail[^>]*url=["'](.*?)["']/i)?.[1];
      const enclosureMatch = item.match(/<enclosure[^>]*url=["'](.*?)["'][^>]*type=["']image/i)?.[1];
      const imgInDesc = description.match(/<img[^>]*src=["'](https?:\/\/[^"']+)["']/i)?.[1];
      const contentEncoded = item.match(/<content:encoded><!\[CDATA\[(.*?)\]\]><\/content:encoded>/s)?.[1] || '';
      const imgInContent = contentEncoded.match(/<img[^>]*src=["'](https?:\/\/[^"']+)["']/i)?.[1];
      const descInlineImages = extractImagesFromHtml(description, source.baseUrl);
      const contentInlineImages = extractImagesFromHtml(contentEncoded, link || source.baseUrl);
      
      // og:image 메타 태그에서 추출 시도
      const ogImage = description.match(/og:image["'\s]+content=["'](https?:\/\/[^"']+)["']/i)?.[1] || 
                     contentEncoded.match(/og:image["'\s]+content=["'](https?:\/\/[^"']+)["']/i)?.[1];
      
      // 모든 img 태그 찾기 (여러 이미지가 있을 경우 첫 번째 사용)
      const allImagesInDesc = description.match(/<img[^>]*src=["'](https?:\/\/[^"']+)["']/gi);
      const allImagesInContent = contentEncoded.match(/<img[^>]*src=["'](https?:\/\/[^"']+)["']/gi);
      const firstImageDesc = allImagesInDesc?.[0]?.match(/src=["'](https?:\/\/[^"']+)["']/i)?.[1];
      const firstImageContent = allImagesInContent?.[0]?.match(/src=["'](https?:\/\/[^"']+)["']/i)?.[1];

      thumbnail = mediaContent || mediaThumbnail || enclosureMatch || ogImage ||
                 imgInDesc || imgInContent || firstImageDesc || firstImageContent ||
                 descInlineImages[0] || contentInlineImages[0] || null;

      if (!thumbnail && link) {
        const fetchedImage = await fetchArticleImage(link);
        if (fetchedImage) {
          thumbnail = fetchedImage;
        }
      }
      
      if (title && link) {
        const lead = description.replace(/<[^>]*>/g, '').substring(0, 200);
        const articleDate = new Date(pubDate);
        const fiveDaysAgo = new Date();
        fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
        
        // Skip articles older than 5 days
        if (articleDate < fiveDaysAgo) {
          continue;
        }
        
        // 구글 뉴스와 주요 기사에 더 많은 AI 분석 적용
        const shouldUseAI = count < AI_ANALYSIS_LIMIT;
        const analysis = shouldUseAI
          ? await analyzeArticleWithAI(title, description, source.defaultIdeology, source.defaultScore)
          : {
              topic: categorizeTopic(title, description),
              keywords: extractKeywords(`${title} ${description}`),
              adjustedScore: source.defaultScore,
              governmentStance: 'neutral' as const,
              factOpinionRatio: 50
            };
        
        // Rate limit 방지를 위한 딜레이 (AI 분석 시에만, 짧게)
        if (shouldUseAI) {
          await new Promise(resolve => setTimeout(resolve, 50)); // 100ms에서 50ms로 감소
        }
        
        // 스포츠 기사는 제외
        if (analysis.topic === 'SPORTS') {
          continue;
        }
        
        const bias = lookupBiasForArticle({
          url: link,
          baseUrl: source.baseUrl,
          publisher: source.name,
          sourceId: source.id,
        });

        let summaries: SummaryResult = { a: null, b: null };
        if (shouldUseAI) {
          summaries = await generatePerspectiveSummaries({
            title: title.trim(),
            description: stripHtml(description) || lead,
            content: stripHtml(contentEncoded) || lead,
            bias: bias === 'unknown' ? '중도' : bias,
          });
        }

        items.push({
          source_id: source.id,
          title: title.trim(),
          lead: lead.trim() || title.substring(0, 150),
          url: link.trim(),
          published_at: new Date(pubDate).toISOString(),
          topic: analysis.topic,
          ideology: mapIdeology(source.defaultIdeology),
          score: analysis.adjustedScore,
          keywords: analysis.keywords,
          thumbnail,
          bias,
          a_side_summary: summaries.a,
          b_side_summary: summaries.b,
        });
        
        count++;
      }
    }
    
    console.log(`Parsed ${items.length} articles from ${source.name} (${items.filter((_, i) => i < AI_ANALYSIS_LIMIT).length} with AI analysis)`);
    return items;
  } catch (error) {
    console.error(`Error parsing RSS for ${source.name}:`, error);
    return [];
  }
}

function resolveImageUrl(src: string, baseUrl: string): string | null {
  if (!src) return null;
  const decodedSrc = src.replace(/&amp;/g, '&').trim();

  if (decodedSrc.startsWith('data:')) return null;

  if (decodedSrc.startsWith('//')) {
    return `https:${decodedSrc}`;
  }

  if (decodedSrc.startsWith('http://') || decodedSrc.startsWith('https://')) {
    return decodedSrc;
  }

  try {
    return new URL(decodedSrc, baseUrl).toString();
  } catch (_) {
    return null;
  }
}

function isLikelyContentImage(url: string, imgTag: string): boolean {
  const lowerUrl = url.toLowerCase();

  if (!lowerUrl.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/)) {
    return false;
  }

  const excludeKeywords = ['logo', 'icon', 'sprite', 'blank', 'placeholder', 'avatar', 'advert', 'ads'];
  if (excludeKeywords.some(keyword => lowerUrl.includes(keyword))) {
    return false;
  }

  const sizeMatch = imgTag.match(/width=["'](\d+)["']/i);
  const heightMatch = imgTag.match(/height=["'](\d+)["']/i);

  const width = sizeMatch ? parseInt(sizeMatch[1], 10) : null;
  const height = heightMatch ? parseInt(heightMatch[1], 10) : null;

  if ((width && width < 120) || (height && height < 120)) {
    return false;
  }

  return true;
}

function extractImagesFromHtml(html: string, baseUrl: string): string[] {
  const imgTagRegex = /<img\b[^>]*>/gi;
  const candidates: string[] = [];
  let match;

  while ((match = imgTagRegex.exec(html)) !== null) {
    const imgTag = match[0];
    const srcMatch = imgTag.match(/(?:data-src|data-original|data-lazy-src|src)\s*=\s*["']([^"']+)["']/i);
    const src = srcMatch?.[1];

    if (!src) continue;

    const resolvedUrl = resolveImageUrl(src, baseUrl);

    if (resolvedUrl && isLikelyContentImage(resolvedUrl, imgTag)) {
      candidates.push(resolvedUrl);
    }
  }

  return candidates;
}

async function fetchArticleImage(link: string): Promise<string | null> {
  try {
    const response = await fetch(link, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ContrastNewsBot/1.0; +https://contrast.news)',
        'Accept': 'text/html,application/xhtml+xml',
      },
    });

    if (!response.ok) {
      return null;
    }

    const html = await response.text();
    const candidates = extractImagesFromHtml(html, link);

    return candidates[0] || null;
  } catch (error) {
    console.error('Failed to fetch article image:', error);
    return null;
  }
}

// AI로 기사들을 이슈별로 그룹화 (최적화: 비활성화 - 너무 오래 걸림)
async function groupArticlesByIssue(articles: any[]) {
  // 성능 최적화: 이슈 그룹화 기능 비활성화
  // Supabase Edge Function의 600초 timeout을 고려하여 disabled
  // 향후 백그라운드 job으로 이동 권장
  return articles;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting RSS collection...');
    
    let totalCollected = 0;
    let allArticles: any[] = [];
    
    // Step 1: 모든 소스에서 기사 수집 (병렬 처리로 최적화)
    const promises = SOURCES.map(async (source) => {
      console.log(`Collecting from ${source.name}...`);
      return await parseRSS(source.rss, source);
    });
    
    const results = await Promise.all(promises);
    allArticles = results.flat();
    totalCollected = allArticles.length;

    // Step 2: AI 그룹화는 비활성화 (성능 최적화)
    // 향후 별도의 백그라운드 job으로 이동 권장
    console.log('Skipping AI grouping (moved to background job)');

    // Step 3: DB에 저장
    if (allArticles.length > 0) {
      const { error } = await supabase
        .from('articles')
        .upsert(allArticles, { 
          onConflict: 'url',
          ignoreDuplicates: true 
        });
      
      if (error) {
        console.error('Error inserting articles:', error);
      } else {
        console.log(`Successfully saved ${allArticles.length} articles`);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Collected ${totalCollected} articles`,
        sources: SOURCES.length 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in collect-rss function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
