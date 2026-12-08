import { Fragment, type ReactNode } from 'react';

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '−',
  '⁺': '+',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

const MATH_TOKEN_REGEX =
  /([A-Za-z]\u0304)|([A-Za-zα-ωΑ-Ω])\s*_\s*([A-Za-z0-9]+)|\bC(pk|p)\b|([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)|([₀₁₂₃₄₅₆₇₈₉]+)/g;

function normalizeSuperscript(raw: string): string {
  return Array.from(raw, (ch) => SUPERSCRIPT_MAP[ch] ?? ch).join('');
}

function normalizeSubscript(raw: string): string {
  return Array.from(raw, (ch) => SUBSCRIPT_MAP[ch] ?? ch).join('');
}

/**
 * 物理量・添字・単位・累乗・平均記号（X̄ 等）を安全な React 要素（sub / sup / overbar）へ整形する。
 * 余分な空白（例: "ρ _a"）も吸収し、スマホのフォント差異によるベースライン崩れを防ぐ。
 */
export function ScientificText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(MATH_TOKEN_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const [
      full,
      overbar,
      underscoreBase,
      underscoreSub,
      cpSub,
      unicodeSup,
      unicodeSub,
    ] = match;

    if (overbar) {
      nodes.push(
        <span key={key++} className="math-overbar">
          {overbar[0]}
        </span>
      );
    } else if (underscoreBase && underscoreSub) {
      nodes.push(
        <Fragment key={key++}>
          {underscoreBase}
          <sub className="math-sub">{underscoreSub}</sub>
        </Fragment>
      );
    } else if (cpSub) {
      nodes.push(
        <Fragment key={key++}>
          C<sub className="math-sub">{cpSub}</sub>
        </Fragment>
      );
    } else if (unicodeSup) {
      nodes.push(
        <sup key={key++} className="math-sup">
          {normalizeSuperscript(unicodeSup)}
        </sup>
      );
    } else if (unicodeSub) {
      nodes.push(
        <sub key={key++} className="math-sub">
          {normalizeSubscript(unicodeSub)}
        </sub>
      );
    } else {
      nodes.push(full);
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
}

export interface ExplanationSection {
  marker?: string;
  label?: string;
  body: string;
}

const SECTION_PREFIX_REGEX = /^([①②③])\s*([^：:]+)[：:]\s*(.*)$/;

/**
 * 改行区切りの解説テキストを「① 結論・根拠」「② 誤答の理由」などの見出し付きブロックへ分割する。
 */
export function parseExplanationSections(
  explanation: string
): ExplanationSection[] {
  return explanation
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const m = line.match(SECTION_PREFIX_REGEX);
      if (m) {
        return {
          marker: m[1],
          label: m[2].trim(),
          body: m[3].trim(),
        };
      }
      return { body: line };
    });
}
