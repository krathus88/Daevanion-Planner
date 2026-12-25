export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      boss_reports: {
        Row: {
          boss_id: string
          killed_at: string | null
          reported_at: string
          reported_by: string | null
          server: string
          spawn_at: string | null
        }
        ComputedFields: never
        Insert: {
          boss_id: string
          killed_at?: string | null
          reported_at?: string
          reported_by?: string | null
          server: string
          spawn_at?: string | null
        }
        Update: {
          boss_id?: string
          killed_at?: string | null
          reported_at?: string
          reported_by?: string | null
          server?: string
          spawn_at?: string | null
        }
        Relationships: []
      }
      corridor_holds: {
        Row: {
          artifacts: NonNullable<Json>
          artifacts_at: string
          reported_at: string
          reported_by: string | null
          server: number
          siege_end: string
        }
        ComputedFields: never
        Insert: {
          artifacts: NonNullable<Json>
          artifacts_at: string
          reported_at?: string
          reported_by?: string | null
          server: number
          siege_end: string
        }
        Update: {
          artifacts?: NonNullable<Json>
          artifacts_at?: string
          reported_at?: string
          reported_by?: string | null
          server?: number
          siege_end?: string
        }
        Relationships: []
      }
      crafting_prices: {
        Row: {
          item_id: number
          price: number
          server: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          item_id: number
          price: number
          server: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          item_id?: number
          price?: number
          server?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      members: {
        Row: {
          added_at: string
          can_report: boolean
          discord_id: string
          name: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          can_report?: boolean
          discord_id: string
          name?: string | null
          user_id?: string | null
        }
        Update: {
          added_at?: string
          can_report?: boolean
          discord_id?: string
          name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      tracker_shares: {
        Row: {
          answered_at: string | null
          hidden: string[]
          offered: boolean
          owner_id: string
          requested_at: string
          status: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          hidden?: string[]
          offered?: boolean
          owner_id: string
          requested_at?: string
          status?: string
          viewer_id: string
        }
        Update: {
          answered_at?: string | null
          hidden?: string[]
          offered?: boolean
          owner_id?: string
          requested_at?: string
          status?: string
          viewer_id?: string
        }
        Relationships: []
      }
      tracker_views: {
        Row: {
          owner_id: string
          updated_at: string
          value: NonNullable<Json>
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          owner_id: string
          updated_at?: string
          value: NonNullable<Json>
          viewer_id: string
        }
        Update: {
          owner_id?: string
          updated_at?: string
          value?: NonNullable<Json>
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracker_views_owner_id_viewer_id_fkey"
            columns: ["owner_id", "viewer_id"]
            isOneToOne: true
            referencedRelation: "tracker_shares"
            referencedColumns: ["owner_id", "viewer_id"]
          },
        ]
      }
      user_data: {
        Row: {
          key: string
          updated_at: string
          user_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          user_id?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          user_id?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_tracker_share: {
        Args: { p_both?: boolean; p_viewer: string }
        Returns: undefined
      }
      build_tracker_view: {
        Args: { p_hidden: string[]; p_owner: string }
        Returns: Json
      }
      hook_allow_reporters_only: { Args: { event: Json }; Returns: Json }
      is_reporter: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_tracker_shares: {
        Args: Record<PropertyKey, never>
        Returns: {
          hidden: string[]
          offered: boolean
          other_discord_id: string
          other_name: string
          owner_id: string
          requested_at: string
          status: string
          viewer_id: string
        }[]
      }
      refresh_tracker_views: {
        Args: { p_owner: string; p_viewer?: string }
        Returns: undefined
      }
      request_tracker_share: {
        Args: { p_discord_id: string; p_offer?: boolean }
        Returns: string
      }
      share_tracker_back: { Args: { p_other: string }; Returns: undefined }
      tracker_game_row: { Args: { v: Json }; Returns: Json }
      tracker_pick: { Args: { keep: string[]; obj: Json }; Returns: Json }
      whitelist_access_token: { Args: { event: Json }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
