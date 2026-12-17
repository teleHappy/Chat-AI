export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type ChatRow = {
  owner_id: string; chat_id: string; title: string; created_at: string; updated_at: string;
  revision: number; document: Json; generation: Json | null; deleted: boolean;
};
export type Database = {
  public: {
    Tables: { chats: { Row: ChatRow; Insert: never; Update: never; Relationships: [] } };
    Views: Record<never, never>;
    Functions: {
      write_chat: {
        Args: { p_chat_id: string; p_operation: string; p_revision: number | null;
          p_title: string; p_document: Json; p_attempt: Json | null };
        Returns: Json;
      };
      import_chats: { Args: { p_items: Json }; Returns: string[] };
      delete_chat: { Args: { p_chat_id: string }; Returns: undefined };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
