import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Naver 실시간 검색어 (크롤링은 불가능하므로 모의 데이터 또는 API 필요)
async function fetchNaverTrending(): Promise<{ keyword: string; rank: number }[]> {
  // 실제로는 Naver API 또는 웹 스크래핑이 필요합니다
  // 여기서는 뉴스 기사에서 많이 등장하는 키워드를 추출하는 방식으로 대체
  return [];
}

// Google Trends (공식 API 없음, 대안으로 뉴스 키워드 분석)
async function fetchGoogleTrending(): Promise<{ keyword: string; rank: number }[]> {
  // Google Trends API는 공식적으로 제공되지 않습니다
  // 대안: 수집된 기사의 키워드 빈도로 트렌드 파악
  return [];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting trending keyword collection...');

    // 1. 최근 24시간 기사의 키워드 빈도 분석 (자체 트렌딩)
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    const { data: recentArticles } = await supabase
      .from('articles')
      .select('keywords')
      .gte('published_at', oneDayAgo.toISOString());

    // 키워드 빈도 계산
    const keywordCount: Record<string, number> = {};
    recentArticles?.forEach(article => {
      article.keywords?.forEach((keyword: string) => {
        keywordCount[keyword] = (keywordCount[keyword] || 0) + 1;
      });
    });

    // 상위 20개 키워드
    const topKeywords = Object.entries(keywordCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([keyword, count], index) => ({
        keyword,
        rank: index + 1,
        count
      }));

    console.log('Top trending keywords from articles:', topKeywords);

    // 2. 사용자 검색 기록 분석 (최근 24시간)
    const { data: searchHistory } = await supabase
      .from('user_search_history')
      .select('keyword')
      .gte('created_at', oneDayAgo.toISOString());

    const searchCount: Record<string, number> = {};
    searchHistory?.forEach(search => {
      searchCount[search.keyword] = (searchCount[search.keyword] || 0) + 1;
    });

    const topSearches = Object.entries(searchCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    console.log('Top user searches:', topSearches);

    // 3. 기사 조회수 분석
    const { data: articleViews } = await supabase
      .from('article_views')
      .select('article_id')
      .gte('created_at', oneDayAgo.toISOString());

    const viewCount: Record<string, number> = {};
    articleViews?.forEach(view => {
      viewCount[view.article_id] = (viewCount[view.article_id] || 0) + 1;
    });

    const topViewedArticleIds = Object.entries(viewCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id]) => id);

    // 조회수가 높은 기사의 키워드 추출
    if (topViewedArticleIds.length > 0) {
      const { data: topViewedArticles } = await supabase
        .from('articles')
        .select('keywords')
        .in('id', topViewedArticleIds);

      const viewedKeywords: Record<string, number> = {};
      topViewedArticles?.forEach(article => {
        article.keywords?.forEach((keyword: string) => {
          viewedKeywords[keyword] = (viewedKeywords[keyword] || 0) + 1;
        });
      });

      console.log('Keywords from most viewed articles:', viewedKeywords);
    }

    // 외부 트렌딩 키워드 수집 (향후 확장 가능)
    // const naverTrends = await fetchNaverTrending();
    // const googleTrends = await fetchGoogleTrending();

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Trending analysis completed',
        data: {
          articleKeywords: topKeywords,
          userSearches: topSearches,
          topViewedArticles: topViewedArticleIds.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in collect-trending function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
