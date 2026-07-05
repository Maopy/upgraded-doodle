export interface Account {
  id: string;
  name: string;
  url: string;
  username: string;
  allowInsecureTls: boolean;
  createdAt: string;
}

export interface AccountInput {
  name: string;
  url: string;
  username: string;
  password?: string;
  allowInsecureTls: boolean;
}
