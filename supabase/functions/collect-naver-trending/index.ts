import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// 네이버 검색 API를 사용하여 키워드 인기도 측정
async function fetchNaverTrendingKeywords(): Promise<{ keyword: string; rank: number; count: number }[]> {
  const NAVER_CLIENT_ID = Deno.env.get('NAVER_CLIENT_ID');
  const NAVER_CLIENT_SECRET = Deno.env.get('NAVER_CLIENT_SECRET');

  if (!NAVER_CLIENT_ID || !NAVER_CLIENT_SECRET) {
    console.log('Naver API credentials not found');
    return [];
  }

  // 주요 이슈 키워드들 (정치, 경제, 사회 분야)
  const seedKeywords = [
    '대통령', '정부', '국회', '선거', '정치',
    '경제', '주식', '부동산', '금리', '환율',
    '코로나', '기업', '노동', '교육', '의료',
    '북한', '미국', '중국', '일본', '외교',
    '법원', '검찰', '경찰', '사건', '사고'
  ];

  const keywordCounts: { keyword: string; count: number }[] = [];

  // 각 키워드의 최근 뉴스 검색 결과 수를 가져옴
  for (const keyword of seedKeywords) {
    try {
      const url = `https://openapi.naver.com/v1/search/news.json?query=${encodeURIComponent(keyword)}&display=1&sort=date`;
      
      const response = await fetch(url, {
        headers: {
          'X-Naver-Client-Id': NAVER_CLIENT_ID,
          'X-Naver-Client-Secret': NAVER_CLIENT_SECRET,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.total > 0) {
          keywordCounts.push({
            keyword,
            count: data.total,
          });
        }
      }

      // API 호출 제한을 고려하여 약간의 딜레이
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Error fetching Naver data for keyword ${keyword}:`, error);
    }
  }

  // 검색 결과가 많은 순으로 정렬
  const trending = keywordCounts
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
    .map((item, index) => ({
      keyword: item.keyword,
      rank: index + 1,
      count: item.count
    }));

  console.log('Naver trending keywords:', trending);
  return trending;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting Naver trending collection...');

    // 네이버 트렌딩 키워드 수집
    const naverTrending = await fetchNaverTrendingKeywords();

    if (naverTrending.length > 0) {
      // 기존 네이버 트렌딩 데이터 삭제 (최신 데이터만 유지)
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      await supabase
        .from('trending_keywords_external')
        .delete()
        .eq('source', 'naver')
        .lt('created_at', oneDayAgo.toISOString());

      // 새로운 트렌딩 데이터 저장
      const insertData = naverTrending.map(item => ({
        keyword: item.keyword,
        source: 'naver',
        rank: item.rank,
      }));

      const { error: insertError } = await supabase
        .from('trending_keywords_external')
        .insert(insertData);

      if (insertError) {
        console.error('Error inserting Naver trending data:', insertError);
      } else {
        console.log(`Inserted ${naverTrending.length} Naver trending keywords`);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Naver trending collection completed',
        data: {
          naverTrending: naverTrending.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in collect-naver-trending function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
