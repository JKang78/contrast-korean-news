import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { keyword, allKeywords, articles } = await req.json();

    if (!keyword) {
      return new Response(
        JSON.stringify({ error: 'Keyword is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      console.error('OPENAI_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 현재 키워드와 관련된 기사 샘플 준비
    const relatedArticles = articles.slice(0, 10).map((a: any) => ({
      title: a.title,
      keywords: a.keywords
    }));

    // AI 프롬프트 구성
    const systemPrompt = `당신은 뉴스 키워드 분석 전문가입니다. 
주어진 키워드와 관련 기사를 분석하여, 사용자가 관심을 가질만한 연관 키워드 5개를 추천해주세요.
추천 키워드는 반드시 제공된 키워드 목록에서만 선택해야 합니다.`;

    const userPrompt = `현재 키워드: "${keyword}"

관련 기사 샘플:
${relatedArticles.map((a: any, i: number) => `${i + 1}. ${a.title}`).join('\n')}

사용 가능한 키워드 목록:
${allKeywords.filter((k: string) => k !== keyword).slice(0, 50).join(', ')}

위 정보를 바탕으로, "${keyword}"와 가장 관련성이 높은 키워드 5개를 추천해주세요.
응답은 반드시 JSON 형식으로만 작성하고, 다른 설명은 포함하지 마세요.`;

    console.log('Calling OpenAI for keyword:', keyword);

    const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'recommend_keywords',
              description: '관련 키워드를 추천합니다',
              parameters: {
                type: 'object',
                properties: {
                  recommendations: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        keyword: { type: 'string', description: '추천 키워드' },
                        reason: { type: 'string', description: '추천 이유 (한 문장)' },
                        relevance: { type: 'number', description: '관련도 점수 (1-10)' }
                      },
                      required: ['keyword', 'reason', 'relevance'],
                      additionalProperties: false
                    },
                    minItems: 5,
                    maxItems: 5
                  }
                },
                required: ['recommendations'],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'recommend_keywords' } },
        max_completion_tokens: 1000
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI Gateway error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'AI 서비스 요청 한도 초과. 잠시 후 다시 시도해주세요.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI 서비스 크레딧 부족. 관리자에게 문의하세요.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ error: 'AI 서비스 오류가 발생했습니다.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await aiResponse.json();
    console.log('AI Response received');

    // Tool call 결과 추출
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      console.error('No tool call in response');
      return new Response(
        JSON.stringify({ error: 'AI 응답 파싱 실패' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const recommendations = JSON.parse(toolCall.function.arguments).recommendations;

    return new Response(
      JSON.stringify({ recommendations }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in suggest-keywords function:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
