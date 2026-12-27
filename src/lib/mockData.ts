import { Article } from "@/types/news";

export const getTrendingKeywords = (articles: Article[]): string[] => {
  // 이슈 기반 트렌딩 추출
  const issueCount: Record<string, { count: number; title: string }> = {};
  
  articles.forEach(article => {
    if (article.issue_id && article.issue_title) {
      if (!issueCount[article.issue_id]) {
        issueCount[article.issue_id] = { count: 0, title: article.issue_title };
      }
      issueCount[article.issue_id].count++;
    }
  });

  // 이슈가 있는 경우 이슈 제목을 트렌딩으로 사용
  const issueKeywords = Object.entries(issueCount)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 10)
    .map(([_, value]) => value.title);

  if (issueKeywords.length > 0) {
    return issueKeywords;
  }

  // 이슈가 없는 경우 기존 키워드 기반 방식 사용
  const keywordCount: Record<string, number> = {};
  
  articles.forEach(article => {
    article.keywords.forEach(keyword => {
      keywordCount[keyword] = (keywordCount[keyword] || 0) + 1;
    });
  });

  const titleWords = articles
    .flatMap(a => a.title.split(/\s+/))
    .filter(word => word.length >= 2);
  
  titleWords.forEach(word => {
    keywordCount[word] = (keywordCount[word] || 0) + 1;
  });

  return Object.entries(keywordCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([keyword]) => keyword);
};

export const groupArticlesByKeyword = (
  articles: Article[],
  keyword: string
): { left: Article[]; center: Article[]; right: Article[] } => {
  // 먼저 이슈 제목으로 매칭 시도
  const issueArticles = articles.filter(article => 
    article.issue_title === keyword
  );

  // 이슈로 매칭된 경우 이슈 기반 그룹화
  if (issueArticles.length > 0) {
    const left = issueArticles.filter(
      (a) => a.ideology === "LEFT" || a.ideology === "CENTER_LEFT"
    );
    const center = issueArticles.filter((a) => a.ideology === "CENTER");
    const right = issueArticles.filter(
      (a) => a.ideology === "RIGHT" || a.ideology === "CENTER_RIGHT"
    );
    
    return { left, center, right };
  }

  // 이슈 매칭 실패 시 기존 키워드 기반 방식
  const keywordArticles = articles.filter(
    (article) =>
      article.keywords.some((k) =>
        k.toLowerCase().includes(keyword.toLowerCase())
      ) || article.title.toLowerCase().includes(keyword.toLowerCase())
  );

  const left = keywordArticles.filter(
    (a) => a.ideology === "LEFT" || a.ideology === "CENTER_LEFT"
  );
  const center = keywordArticles.filter((a) => a.ideology === "CENTER");
  const right = keywordArticles.filter(
    (a) => a.ideology === "RIGHT" || a.ideology === "CENTER_RIGHT"
  );

  return { left, center, right };
};

// Mock data for demonstration
export const MOCK_ARTICLES: Article[] = [
  // 국회 예산안 - 진보
  {
    id: "1",
    sourceId: "hankyoreh",
    title: "야당, '민생 예산' 대폭 증액…취약계층 지원 강화",
    lead: "야당이 제출한 수정 예산안에서 복지 분야 예산이 전년 대비 15% 증액되었다. 취약계층 지원과 일자리 창출에 집중 투자할 방침이다.",
    url: "https://www.hani.co.kr/arti/politics/assembly/1000001.html",
    publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&h=450&fit=crop",
    topic: "정치",
    ideology: "LEFT",
    score: 3,
    keywords: ["국회", "예산안", "복지", "민생"],
  },
  {
    id: "2",
    sourceId: "khan",
    title: "복지 예산 확대, 경제 성장의 핵심 동력",
    lead: "전문가들은 복지 지출 증대가 내수 활성화와 경제 성장으로 이어질 것이라고 분석했다.",
    url: "https://www.khan.co.kr/politics/assembly/2000001.html",
    publishedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&h=450&fit=crop",
    topic: "정치",
    ideology: "LEFT",
    score: 3,
    keywords: ["국회", "예산안", "복지", "경제"],
  },
  // 국회 예산안 - 중도
  {
    id: "3",
    sourceId: "jtbc",
    title: "예산안 심사 '진통'…여야 협상 본격화",
    lead: "국회 예산결산특별위원회에서 여야 간 예산안을 둘러싼 공방이 이어지고 있다. 양측 모두 타협점을 찾기 위한 실무 협상을 진행 중이다.",
    url: "https://news.jtbc.co.kr/politics/3000001",
    publishedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&h=450&fit=crop",
    topic: "정치",
    ideology: "CENTER",
    score: 5,
    keywords: ["국회", "예산안", "협상", "정치"],
  },
  // 국회 예산안 - 보수
  {
    id: "4",
    sourceId: "chosun",
    title: "야당 '포퓰리즘 예산안' 논란…재정 건전성 우려",
    lead: "여당은 야당의 예산안이 재정 건전성을 해치는 포퓰리즘 정책이라고 비판했다. 국가 부채 증가와 미래 세대 부담을 지적했다.",
    url: "https://www.chosun.com/politics/assembly/4000001/",
    publishedAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=800&h=450&fit=crop",
    topic: "정치",
    ideology: "RIGHT",
    score: 8,
    keywords: ["국회", "예산안", "재정", "포퓰리즘"],
  },
  {
    id: "5",
    sourceId: "donga",
    title: "무분별한 복지 확대, 국가 경쟁력 저하 우려",
    lead: "경제 전문가들은 과도한 복지 지출이 기업 투자를 위축시키고 국가 경쟁력을 떨어뜨릴 수 있다고 경고했다.",
    url: "https://www.donga.com/news/Politics/5000001",
    publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=450&fit=crop",
    topic: "정치",
    ideology: "RIGHT",
    score: 7,
    keywords: ["국회", "예산안", "경제", "경쟁력"],
  },

  // AI 규제법 - 진보
  {
    id: "6",
    sourceId: "hankyoreh",
    title: "AI 규제법 통과…개인정보 보호 강화",
    lead: "국회가 인공지능 개발과 활용에 대한 윤리 기준을 명시한 법안을 통과시켰다. 개인정보 보호와 알고리즘 투명성이 핵심이다.",
    url: "https://www.hani.co.kr/arti/economy/it/6000001.html",
    publishedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=450&fit=crop",
    topic: "IT·과학",
    ideology: "LEFT",
    score: 2,
    keywords: ["AI", "규제", "개인정보", "법안"],
  },
  // AI 규제법 - 중도
  {
    id: "7",
    sourceId: "jtbc",
    title: "AI 규제법, 혁신과 보호 사이 균형점 찾아야",
    lead: "전문가들은 새로운 AI 규제법이 기술 혁신을 저해하지 않으면서도 시민의 권리를 보호할 수 있는 균형점을 찾아야 한다고 조언했다.",
    url: "https://news.jtbc.co.kr/economy/7000001",
    publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&h=450&fit=crop",
    topic: "IT·과학",
    ideology: "CENTER",
    score: 5,
    keywords: ["AI", "규제", "혁신", "법안"],
  },
  // AI 규제법 - 보수
  {
    id: "8",
    sourceId: "chosun",
    title: "과도한 AI 규제, 산업 경쟁력 약화 초래",
    lead: "업계는 새 규제법이 스타트업과 중소기업의 AI 개발을 제약하고, 글로벌 경쟁에서 뒤처지게 만들 것이라고 우려를 표명했다.",
    url: "https://www.chosun.com/economy/tech/8000001/",
    publishedAt: new Date(Date.now() - 5.5 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=450&fit=crop",
    topic: "IT·과학",
    ideology: "RIGHT",
    score: 8,
    keywords: ["AI", "규제", "산업", "경쟁력"],
  },

  // 최저임금 인상 - 진보
  {
    id: "9",
    sourceId: "khan",
    title: "최저임금 인상, 노동자 삶의 질 개선 기대",
    lead: "내년도 최저임금이 5% 인상되면서 저임금 노동자들의 생활 안정에 도움이 될 것으로 예상된다.",
    url: "https://www.khan.co.kr/economy/labor/9000001.html",
    publishedAt: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&h=450&fit=crop",
    topic: "경제",
    ideology: "LEFT",
    score: 2,
    keywords: ["최저임금", "노동자", "인상", "경제"],
  },
  // 최저임금 인상 - 보수
  {
    id: "10",
    sourceId: "donga",
    title: "최저임금 급격한 인상, 소상공인 부담 가중",
    lead: "자영업자와 소상공인들은 최저임금 인상이 인건비 부담을 늘려 경영난을 심화시킬 것이라고 호소했다.",
    url: "https://www.donga.com/news/Economy/10000001",
    publishedAt: new Date(Date.now() - 7.5 * 60 * 60 * 1000).toISOString(),
    thumbnail: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800&h=450&fit=crop",
    topic: "경제",
    ideology: "RIGHT",
    score: 7,
    keywords: ["최저임금", "소상공인", "인상", "부담"],
  },
];

