export interface ChatMessage {
  role: string;
  content: string;
}

export interface ChatDto {
  message: string;
  history?: ChatMessage[];
}
