/**
 * Amazonアソシエイト設定・リンク生成ヘルパー。
 *
 * 【運用手順】
 * 1. 下の `AMAZON_ASSOCIATE_TAG` をご自身のトラッキングID（例: 'my-id-22'）に書き換えてください。
 *    アプリ内の全 Amazon リンクへ `?tag=...`（または `&tag=...`）が自動付与されます。
 * 2. 検索URLではなく特定の商品ページへ直接遷移させたい場合は、
 *    `MATERIAL_AMAZON_LINKS` の該当教材に `directUrl` を設定してください。
 */
export const AMAZON_ASSOCIATE_TAG = 'keiryoshinavi-22';

/**
 * 景品表示法（ステマ規制）および Amazonアソシエイト・プログラム運営規約に準拠した必須表記。
 */
export const AMAZON_PR_DISCLOSURE =
  '※本サイトはプロモーションを含みます。Amazonのアソシエイトとして、当サイトは適格販売により収入を得ています。';

/**
 * プライバシー配慮・外部リンクに関する補足表記。
 */
export const AMAZON_PRIVACY_NOTE =
  '教材リンク経由で Amazon.co.jp へ移動した際は、成果計測等のため第三者配信事業者により Cookie が利用される場合があります。なお、本アプリの学習進捗・診断結果はお使いのブラウザ（localStorage）内にのみ保存され、外部サーバーへ送信されることはありません。';

export interface AmazonMaterialLinkConfig {
  /** Amazon.co.jp 検索用キーワード（directUrl 未指定時に使用） */
  searchKeyword: string;
  /** 個別商品URLへ差し替える場合のみ指定（例: 'https://www.amazon.co.jp/dp/XXXXXXXXXX'） */
  directUrl?: string;
}

/**
 * 教材ID（StudyMaterial.id）ごとの Amazon リンク定義。
 * リンク切れ・架空URLを防ぐため、デフォルトは Amazon.co.jp のキーワード検索URLを生成します。
 */
export const MATERIAL_AMAZON_LINKS: Record<string, AmazonMaterialLinkConfig> = {
  'mat-math-physics-basic': {
    searchKeyword: '高校物理 数学 やり直し 入門 参考書',
  },
  'mat-ikki-guide': {
    searchKeyword: '一般計量士 基礎知識 物理 数学 テキスト',
  },
  'mat-qc-stat': {
    searchKeyword: 'QC検定 2級 3級 統計 品質管理 テキスト',
  },
  'mat-keishitsu-text': {
    searchKeyword: '一般計量士 計量器概論 質量 計量 参考書',
  },
  'mat-houki-text': {
    searchKeyword: '計量士 計量関係法規 計量法 問題集',
  },
  'mat-past-exam-official': {
    searchKeyword: '一般計量士 国家試験問題 解答と解説',
  },
  'mat-intensive-drill': {
    searchKeyword: '一般計量士 国家試験 過去問 問題集',
  },
};

const AMAZON_JP_ORIGIN = 'https://www.amazon.co.jp';

/**
 * 教材IDからアソシエイトタグ付きの安全な Amazon.co.jp URL を生成する。
 * `directUrl` が指定されている場合は既存クエリを保持したまま `tag` を付与する。
 */
export function buildAmazonAffiliateUrl(
  materialId: string,
  fallbackTitle: string
): { url: string; isDirectProduct: boolean } {
  const entry = MATERIAL_AMAZON_LINKS[materialId];
  const tag = AMAZON_ASSOCIATE_TAG.trim();

  if (entry?.directUrl) {
    try {
      const parsed = new URL(entry.directUrl);
      if (parsed.protocol === 'https:' && parsed.hostname.endsWith('amazon.co.jp')) {
        if (tag) {
          parsed.searchParams.set('tag', tag);
        }
        return { url: parsed.toString(), isDirectProduct: true };
      }
    } catch {
      // 不正なURL文字列の場合は安全に検索URLへフォールバック
    }
  }

  const keyword = entry?.searchKeyword?.trim() || fallbackTitle.trim();
  const searchUrl = new URL('/s', AMAZON_JP_ORIGIN);
  searchUrl.searchParams.set('k', keyword);
  if (tag) {
    searchUrl.searchParams.set('tag', tag);
  }
  return { url: searchUrl.toString(), isDirectProduct: false };
}
