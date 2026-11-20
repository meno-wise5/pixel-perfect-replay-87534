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
      daily_checkins: {
        Row: {
          created_at: string
          energy_level: number
          entry_date: string
          id: string
          mood: string
          notes: string | null
          sleep_quality: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          energy_level: number
          entry_date: string
          id?: string
          mood: string
          notes?: string | null
          sleep_quality: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          energy_level?: number
          entry_date?: string
          id?: string
          mood?: string
          notes?: string | null
          sleep_quality?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      doctor_visit_summaries: {
        Row: {
          created_at: string
          end_date: string
          generated_at: string
          id: string
          module_status: Json
          start_date: string
          summary: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date: string
          generated_at?: string
          id?: string
          module_status?: Json
          start_date: string
          summary: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          generated_at?: string
          id?: string
          module_status?: Json
          start_date?: string
          summary?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_visit_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      health_reports: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          id: string
          processing_status: string
          report_category: string | null
          report_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          id?: string
          processing_status?: string
          report_category?: string | null
          report_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number
          file_type?: string
          id?: string
          processing_status?: string
          report_category?: string | null
          report_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_plans: {
        Row: {
          created_at: string
          id: string
          plan_content: Json
          preference_id: string | null
          review_status: string
          source_references: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          plan_content: Json
          preference_id?: string | null
          review_status?: string
          source_references?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          plan_content?: Json
          preference_id?: string | null
          review_status?: string
          source_references?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_plans_preference_id_fkey"
            columns: ["preference_id"]
            isOneToOne: false
            referencedRelation: "nutrition_preferences"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_preferences: {
        Row: {
          activity_level: string
          age: number | null
          age_group: string | null
          allergies: string[]
          allergy_other: string
          budget_band: string
          country: string
          created_at: string
          cuisine_regions: string[]
          diet_other: string
          diet_type: string
          disliked_foods: string[]
          favourite_foods: string[]
          glass_size_ml: number
          health_conditions: string[]
          health_information_consent: boolean
          health_other: string
          height_cm: number | null
          hydration_goal: number | null
          id: string
          max_prep_time_min: number
          meals_per_day: number
          nutrition_goals: string[]
          region: string
          state: string
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        Insert: {
          activity_level: string
          age?: number | null
          age_group?: string | null
          allergies?: string[]
          allergy_other?: string
          budget_band: string
          country: string
          created_at?: string
          cuisine_regions?: string[]
          diet_other?: string
          diet_type: string
          disliked_foods?: string[]
          favourite_foods?: string[]
          glass_size_ml?: number
          health_conditions?: string[]
          health_information_consent?: boolean
          health_other?: string
          height_cm?: number | null
          hydration_goal?: number | null
          id?: string
          max_prep_time_min: number
          meals_per_day: number
          nutrition_goals?: string[]
          region?: string
          state?: string
          updated_at?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          activity_level?: string
          age?: number | null
          age_group?: string | null
          allergies?: string[]
          allergy_other?: string
          budget_band?: string
          country?: string
          created_at?: string
          cuisine_regions?: string[]
          diet_other?: string
          diet_type?: string
          disliked_foods?: string[]
          favourite_foods?: string[]
          glass_size_ml?: number
          health_conditions?: string[]
          health_information_consent?: boolean
          health_other?: string
          height_cm?: number | null
          hydration_goal?: number | null
          id?: string
          max_prep_time_min?: number
          meals_per_day?: number
          nutrition_goals?: string[]
          region?: string
          state?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      period_entries: {
        Row: {
          created_at: string
          entry_date: string
          flow: string
          id: string
          notes: string
          pain: string
          period_start: boolean
          symptoms: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entry_date: string
          flow?: string
          id?: string
          notes?: string
          pain?: string
          period_start?: boolean
          symptoms?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entry_date?: string
          flow?: string
          id?: string
          notes?: string
          pain?: string
          period_start?: boolean
          symptoms?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          life_stage: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          life_stage?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          life_stage?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      quest_completions: {
        Row: {
          completed_at: string
          created_at: string
          id: string
          quest_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          created_at?: string
          id?: string
          quest_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          created_at?: string
          id?: string
          quest_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      symptom_entries: {
        Row: {
          context: string
          created_at: string
          delivered_at: string | null
          delivery_error: string | null
          delivery_status: string
          duration_minutes: number | null
          entry_date: string
          findings_matched: boolean | null
          findings_summary: string | null
          id: string
          notes: string | null
          severity: number
          symptom: string
          updated_at: string
          user_id: string
        }
        Insert: {
          context?: string
          created_at?: string
          delivered_at?: string | null
          delivery_error?: string | null
          delivery_status?: string
          duration_minutes?: number | null
          entry_date: string
          findings_matched?: boolean | null
          findings_summary?: string | null
          id?: string
          notes?: string | null
          severity: number
          symptom: string
          updated_at?: string
          user_id: string
        }
        Update: {
          context?: string
          created_at?: string
          delivered_at?: string | null
          delivery_error?: string | null
          delivery_status?: string
          duration_minutes?: number | null
          entry_date?: string
          findings_matched?: boolean | null
          findings_summary?: string | null
          id?: string
          notes?: string | null
          severity?: number
          symptom?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wellness_ai_consents: {
        Row: {
          consent_timestamp: string
          consent_version: string
          created_at: string
          granted: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          consent_timestamp?: string
          consent_version: string
          created_at?: string
          granted?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          consent_timestamp?: string
          consent_version?: string
          created_at?: string
          granted?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wellness_summaries: {
        Row: {
          ai_consent: boolean
          created_at: string
          doctor_summary_id: string | null
          evaluation: Json | null
          id: string
          report_ids: Json
          request_id: string
          updated_at: string
          user_comments: string
          user_id: string
          wellness_content: Json
        }
        Insert: {
          ai_consent?: boolean
          created_at?: string
          doctor_summary_id?: string | null
          evaluation?: Json | null
          id?: string
          report_ids: Json
          request_id: string
          updated_at?: string
          user_comments?: string
          user_id: string
          wellness_content: Json
        }
        Update: {
          ai_consent?: boolean
          created_at?: string
          doctor_summary_id?: string | null
          evaluation?: Json | null
          id?: string
          report_ids?: Json
          request_id?: string
          updated_at?: string
          user_comments?: string
          user_id?: string
          wellness_content?: Json
        }
        Relationships: [
          {
            foreignKeyName: "wellness_summaries_doctor_summary_id_fkey"
            columns: ["doctor_summary_id"]
            isOneToOne: false
            referencedRelation: "doctor_visit_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wellness_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
