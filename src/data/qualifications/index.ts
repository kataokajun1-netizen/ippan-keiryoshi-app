import type { QualificationConfig } from '../types';
import { ippanKeiryoshiConfig } from './ippanKeiryoshi';

/**
 * 資格データのレジストリ。
 * 将来的に「環境計量士（濃度・騒音振動）」「浄化槽管理士」などの
 * 設定ファイルを追加するだけで横展開できます。
 */
export const QUALIFICATIONS: QualificationConfig[] = [ippanKeiryoshiConfig];

export const DEFAULT_QUALIFICATION: QualificationConfig = ippanKeiryoshiConfig;

export function getQualificationById(id: string): QualificationConfig {
  return QUALIFICATIONS.find((q) => q.id === id) ?? DEFAULT_QUALIFICATION;
}
