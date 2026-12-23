export interface IAnnouncement {
  id: number;
  title: string;
  /** Plain text. */
  content: string;
  level: "INFO" | "WARNING";
}
