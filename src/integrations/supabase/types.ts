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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      broker_leads: {
        Row: {
          age: number | null
          applicants: number
          buyer_type: string
          cash_after: number
          comfort_level: string
          created_at: string
          deposit: number
          deposit_pct: number
          email: string
          full_name: string
          household_income_band: string | null
          id: string
          interest_rate: number
          lbtt: number
          ltv: number
          max_mortgage: number
          max_property: number
          monthly_payment: number
          monthly_take_home: number
          overbid_pct: number
          phone: string
          region: string
          salary1: number
          salary2: number
          term: number
          total_commitments: number
          user_id: string | null
        }
        Insert: {
          age?: number | null
          applicants?: number
          buyer_type?: string
          cash_after?: number
          comfort_level?: string
          created_at?: string
          deposit?: number
          deposit_pct?: number
          email: string
          full_name: string
          household_income_band?: string | null
          id?: string
          interest_rate?: number
          lbtt?: number
          ltv?: number
          max_mortgage?: number
          max_property?: number
          monthly_payment?: number
          monthly_take_home?: number
          overbid_pct?: number
          phone: string
          region?: string
          salary1?: number
          salary2?: number
          term?: number
          total_commitments?: number
          user_id?: string | null
        }
        Update: {
          age?: number | null
          applicants?: number
          buyer_type?: string
          cash_after?: number
          comfort_level?: string
          created_at?: string
          deposit?: number
          deposit_pct?: number
          email?: string
          full_name?: string
          household_income_band?: string | null
          id?: string
          interest_rate?: number
          lbtt?: number
          ltv?: number
          max_mortgage?: number
          max_property?: number
          monthly_payment?: number
          monthly_take_home?: number
          overbid_pct?: number
          phone?: string
          region?: string
          salary1?: number
          salary2?: number
          term?: number
          total_commitments?: number
          user_id?: string | null
        }
        Relationships: []
      }
      mortgage_leads: {
        Row: {
          affordability_rating: string | null
          created_at: string
          deposit: number | null
          email: string
          first_name: string
          id: string
          interest_rate: number | null
          monthly_payment: number | null
          price_range: string
          property_price: number | null
          source_page: string | null
          term: number | null
          total_repayment: number | null
        }
        Insert: {
          affordability_rating?: string | null
          created_at?: string
          deposit?: number | null
          email: string
          first_name: string
          id?: string
          interest_rate?: number | null
          monthly_payment?: number | null
          price_range: string
          property_price?: number | null
          source_page?: string | null
          term?: number | null
          total_repayment?: number | null
        }
        Update: {
          affordability_rating?: string | null
          created_at?: string
          deposit?: number | null
          email?: string
          first_name?: string
          id?: string
          interest_rate?: number | null
          monthly_payment?: number | null
          price_range?: string
          property_price?: number | null
          source_page?: string | null
          term?: number | null
          total_repayment?: number | null
        }
        Relationships: []
      }
      saved_quotes: {
        Row: {
          applicants: number
          buyer_type: string
          cash_buffer: number
          comfort_level: string
          created_at: string
          deposit: number
          id: string
          lbtt: number
          max_property: number
          monthly_payment: number
          monthly_take_home: number
          salary1: number
          salary2: number
          updated_at: string
          user_id: string
        }
        Insert: {
          applicants?: number
          buyer_type?: string
          cash_buffer?: number
          comfort_level?: string
          created_at?: string
          deposit?: number
          id?: string
          lbtt?: number
          max_property?: number
          monthly_payment?: number
          monthly_take_home?: number
          salary1?: number
          salary2?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          applicants?: number
          buyer_type?: string
          cash_buffer?: number
          comfort_level?: string
          created_at?: string
          deposit?: number
          id?: string
          lbtt?: number
          max_property?: number
          monthly_payment?: number
          monthly_take_home?: number
          salary1?: number
          salary2?: number
          updated_at?: string
          user_id?: string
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
  public: {
    Enums: {},
  },
} as const
