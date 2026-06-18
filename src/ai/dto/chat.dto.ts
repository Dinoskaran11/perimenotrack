export class ChatMessage {
  role!: string;
  content!: string;
}

export class ChatDto {
  message!: string;
  history?: ChatMessage[];
}
