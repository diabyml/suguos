export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      entitlement_definitions: {
        Row: {
          code: string
          created_at: string
          default_boolean: boolean | null
          default_integer: number | null
          description: string
          is_active: boolean
          value_type: Database["public"]["Enums"]["entitlement_value_type"]
        }
        Insert: {
          code: string
          created_at?: string
          default_boolean?: boolean | null
          default_integer?: number | null
          description: string
          is_active?: boolean
          value_type: Database["public"]["Enums"]["entitlement_value_type"]
        }
        Update: {
          code?: string
          created_at?: string
          default_boolean?: boolean | null
          default_integer?: number | null
          description?: string
          is_active?: boolean
          value_type?: Database["public"]["Enums"]["entitlement_value_type"]
        }
        Relationships: []
      }
      plan_entitlements: {
        Row: {
          boolean_value: boolean | null
          created_at: string
          entitlement_code: string
          integer_value: number | null
          plan_version_id: string
        }
        Insert: {
          boolean_value?: boolean | null
          created_at?: string
          entitlement_code: string
          integer_value?: number | null
          plan_version_id: string
        }
        Update: {
          boolean_value?: boolean | null
          created_at?: string
          entitlement_code?: string
          integer_value?: number | null
          plan_version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_entitlements_entitlement_code_fkey"
            columns: ["entitlement_code"]
            isOneToOne: false
            referencedRelation: "entitlement_definitions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "plan_entitlements_plan_version_id_fkey"
            columns: ["plan_version_id"]
            isOneToOne: false
            referencedRelation: "plan_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_prices: {
        Row: {
          amount_minor: number
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          created_at: string
          currency: string
          effective_from: string | null
          effective_to: string | null
          id: string
          is_sellable: boolean
          plan_version_id: string
          provider_price_id: string | null
        }
        Insert: {
          amount_minor: number
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          created_at?: string
          currency: string
          effective_from?: string | null
          effective_to?: string | null
          id?: string
          is_sellable?: boolean
          plan_version_id: string
          provider_price_id?: string | null
        }
        Update: {
          amount_minor?: number
          billing_interval?: Database["public"]["Enums"]["billing_interval"]
          created_at?: string
          currency?: string
          effective_from?: string | null
          effective_to?: string | null
          id?: string
          is_sellable?: boolean
          plan_version_id?: string
          provider_price_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_prices_plan_version_id_fkey"
            columns: ["plan_version_id"]
            isOneToOne: false
            referencedRelation: "plan_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_versions: {
        Row: {
          created_at: string
          effective_from: string | null
          id: string
          plan_id: string
          retired_at: string | null
          status: Database["public"]["Enums"]["plan_version_status"]
          version: number
        }
        Insert: {
          created_at?: string
          effective_from?: string | null
          id?: string
          plan_id: string
          retired_at?: string | null
          status?: Database["public"]["Enums"]["plan_version_status"]
          version: number
        }
        Update: {
          created_at?: string
          effective_from?: string | null
          id?: string
          plan_id?: string
          retired_at?: string | null
          status?: Database["public"]["Enums"]["plan_version_status"]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "plan_versions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          code: string
          created_at: string
          display_name_key: string
          id: string
          is_active: boolean
          is_public: boolean
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          display_name_key: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          display_name_key?: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      billing_interval: "monthly" | "annual"
      entitlement_value_type: "boolean" | "integer"
      plan_version_status: "draft" | "active" | "retired"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      billing_interval: ["monthly", "annual"],
      entitlement_value_type: ["boolean", "integer"],
      plan_version_status: ["draft", "active", "retired"],
    },
  },
} as const

