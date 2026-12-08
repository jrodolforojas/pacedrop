type Relationship<Name extends string, Column extends string, Table extends string, OneToOne extends boolean = false> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: OneToOne;
  referencedRelation: Table;
  referencedColumns: ["id"];
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      arrivals: {
        Row: {
          arrived_at: string;
          drop_id: string;
          id: string;
          runner_id: string;
        };
        Insert: {
          arrived_at?: string;
          drop_id: string;
          id?: string;
          runner_id: string;
        };
        Update: {
          arrived_at?: string;
          drop_id?: string;
          id?: string;
          runner_id?: string;
        };
        Relationships: [
          Relationship<"arrivals_drop_id_fkey", "drop_id", "drops">,
          Relationship<"arrivals_runner_id_fkey", "runner_id", "profiles">,
        ];
      };
      certificates: {
        Row: {
          drop_id: string;
          id: string;
          issued_at: string;
          public_code: string;
          runner_id: string;
          tx_hash: string | null;
          vc_id: string | null;
        };
        Insert: {
          drop_id: string;
          id?: string;
          issued_at?: string;
          public_code: string;
          runner_id: string;
          tx_hash?: string | null;
          vc_id?: string | null;
        };
        Update: {
          drop_id?: string;
          id?: string;
          issued_at?: string;
          public_code?: string;
          runner_id?: string;
          tx_hash?: string | null;
          vc_id?: string | null;
        };
        Relationships: [
          Relationship<"certificates_drop_id_fkey", "drop_id", "drops", true>,
          Relationship<"certificates_runner_id_fkey", "runner_id", "profiles">,
        ];
      };
      drops: {
        Row: {
          cafe_id: string;
          closed_at: string | null;
          escrow_contract_id: string;
          id: string;
          paid_at: string | null;
          prize: number;
          published_at: string;
          retained: number;
          route_point: number;
          status: string;
          winner_id: string | null;
        };
        Insert: {
          cafe_id: string;
          closed_at?: string | null;
          escrow_contract_id: string;
          id?: string;
          paid_at?: string | null;
          prize: number;
          published_at?: string;
          retained: number;
          route_point: number;
          status?: string;
          winner_id?: string | null;
        };
        Update: {
          cafe_id?: string;
          closed_at?: string | null;
          escrow_contract_id?: string;
          id?: string;
          paid_at?: string | null;
          prize?: number;
          published_at?: string;
          retained?: number;
          route_point?: number;
          status?: string;
          winner_id?: string | null;
        };
        Relationships: [
          Relationship<"drops_cafe_id_fkey", "cafe_id", "profiles">,
          Relationship<"drops_winner_id_fkey", "winner_id", "profiles">,
        ];
      };
      events: {
        Row: {
          created_at: string;
          drop_id: string | null;
          id: number;
          kind: string;
          message: string;
          tx_hash: string | null;
        };
        Insert: {
          created_at?: string;
          drop_id?: string | null;
          id?: never;
          kind: string;
          message: string;
          tx_hash?: string | null;
        };
        Update: {
          created_at?: string;
          drop_id?: string | null;
          id?: never;
          kind?: string;
          message?: string;
          tx_hash?: string | null;
        };
        Relationships: [Relationship<"events_drop_id_fkey", "drop_id", "drops">];
      };
      profiles: {
        Row: {
          cavos_user_id: string;
          created_at: string;
          id: string;
          name: string;
          role: string;
          stellar_address: string;
        };
        Insert: {
          cavos_user_id: string;
          created_at?: string;
          id?: string;
          name: string;
          role: string;
          stellar_address: string;
        };
        Update: {
          cavos_user_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          role?: string;
          stellar_address?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicTables = Database["public"]["Tables"];

export type Tables<Name extends keyof PublicTables> = PublicTables[Name]["Row"];
export type TablesInsert<Name extends keyof PublicTables> =
  PublicTables[Name]["Insert"];
