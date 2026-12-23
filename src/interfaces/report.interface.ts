export type ReportTargetType =
  "USER" | "USER_ARTICLE" | "GROUP" | "GROUP_ARTICLE";
export type ReportReason =
  | "SPAM"
  | "HARASSMENT"
  | "VIOLENCE"
  | "SEXUAL_CONTENT"
  | "FAKE_ACCOUNT"
  | "OTHER";

export interface IReportCreate {
  targetType: ReportTargetType;
  /** Id of the Java backend. */
  targetId: number;
  reason: ReportReason;
  /** 500 characters at most. */
  note?: string;
}
