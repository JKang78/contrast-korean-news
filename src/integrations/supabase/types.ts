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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      article_feedback: {
        Row: {
          article_id: string
          created_at: string
          id: string
          suggested_ideology: string | null
          suggested_score: number | null
          user_comment: string | null
        }
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          suggested_ideology?: string | null
          suggested_score?: number | null
          user_comment?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          suggested_ideology?: string | null
          suggested_score?: number | null
          user_comment?: string | null
        }
        Relationships: []
      }
      article_views: {
        Row: {
          article_id: string
          created_at: string
          id: string
          user_id: string | null
        }
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      articles: {
        Row: {
          a_side_summary: string | null
          b_side_summary: string | null
          bias: string | null
          created_at: string
          id: string
          ideology: string
          issue_id: string | null
          issue_summary: string | null
          issue_title: string | null
          keywords: string[]
          lead: string
          published_at: string
          score: number
          source_id: string
          thumbnail: string | null
          title: string
          topic: string
          updated_at: string
          url: string
        }
        Insert: {
          a_side_summary?: string | null
          b_side_summary?: string | null
          bias?: string | null
          created_at?: string
          id?: string
          ideology: string
          issue_id?: string | null
          issue_summary?: string | null
          issue_title?: string | null
          keywords?: string[]
          lead: string
          published_at: string
          score: number
          source_id: string
          thumbnail?: string | null
          title: string
          topic: string
          updated_at?: string
          url: string
        }
        Update: {
          a_side_summary?: string | null
          b_side_summary?: string | null
          bias?: string | null
          created_at?: string
          id?: string
          ideology?: string
          issue_id?: string | null
          issue_summary?: string | null
          issue_title?: string | null
          keywords?: string[]
          lead?: string
          published_at?: string
          score?: number
          source_id?: string
          thumbnail?: string | null
          title?: string
          topic?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      blindspot_issues: {
        Row: {
          center_coverage_count: number | null
          detected_at: string | null
          id: string
          issue_id: string
          issue_title: string
          last_updated: string | null
          left_coverage_count: number | null
          missing_spectrum: string | null
          right_coverage_count: number | null
        }
        Insert: {
          center_coverage_count?: number | null
          detected_at?: string | null
          id?: string
          issue_id: string
          issue_title: string
          last_updated?: string | null
          left_coverage_count?: number | null
          missing_spectrum?: string | null
          right_coverage_count?: number | null
        }
        Update: {
          center_coverage_count?: number | null
          detected_at?: string | null
          id?: string
          issue_id?: string
          issue_title?: string
          last_updated?: string | null
          left_coverage_count?: number | null
          missing_spectrum?: string | null
          right_coverage_count?: number | null
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          article_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_issues: {
        Row: {
          article_count: number | null
          first_detected_at: string
          id: string
          keywords: string[] | null
          last_updated_at: string
          primary_topic: string | null
          summary: string | null
          title: string
        }
        Insert: {
          article_count?: number | null
          first_detected_at?: string
          id: string
          keywords?: string[] | null
          last_updated_at?: string
          primary_topic?: string | null
          summary?: string | null
          title: string
        }
        Update: {
          article_count?: number | null
          first_detected_at?: string
          id?: string
          keywords?: string[] | null
          last_updated_at?: string
          primary_topic?: string | null
          summary?: string | null
          title?: string
        }
        Relationships: []
      }
      news_sources: {
        Row: {
          country: string
          coverage_focus: string[] | null
          created_at: string | null
          credibility_rating: string | null
          fact_check_record: Json | null
          factuality_score: number | null
          funding_sources: string[] | null
          id: string
          ideology: string
          name: string
          owner_name: string | null
          owner_type: string | null
          political_affiliation: string | null
          score: number
          updated_at: string | null
        }
        Insert: {
          country: string
          coverage_focus?: string[] | null
          created_at?: string | null
          credibility_rating?: string | null
          fact_check_record?: Json | null
          factuality_score?: number | null
          funding_sources?: string[] | null
          id: string
          ideology: string
          name: string
          owner_name?: string | null
          owner_type?: string | null
          political_affiliation?: string | null
          score: number
          updated_at?: string | null
        }
        Update: {
          country?: string
          coverage_focus?: string[] | null
          created_at?: string | null
          credibility_rating?: string | null
          fact_check_record?: Json | null
          factuality_score?: number | null
          funding_sources?: string[] | null
          id?: string
          ideology?: string
          name?: string
          owner_name?: string | null
          owner_type?: string | null
          political_affiliation?: string | null
          score?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      trending_keywords_external: {
        Row: {
          created_at: string
          id: string
          keyword: string
          rank: number
          source: string
        }
        Insert: {
          created_at?: string
          id?: string
          keyword: string
          rank: number
          source: string
        }
        Update: {
          created_at?: string
          id?: string
          keyword?: string
          rank?: number
          source?: string
        }
        Relationships: []
      }
      user_filter_preferences: {
        Row: {
          created_at: string | null
          excluded_sources: string[] | null
          hide_read_articles: boolean | null
          id: string
          included_sources: string[] | null
          min_factuality_score: number | null
          preferred_topics: string[] | null
          show_blindspot_only: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          excluded_sources?: string[] | null
          hide_read_articles?: boolean | null
          id?: string
          included_sources?: string[] | null
          min_factuality_score?: number | null
          preferred_topics?: string[] | null
          show_blindspot_only?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          excluded_sources?: string[] | null
          hide_read_articles?: boolean | null
          id?: string
          included_sources?: string[] | null
          min_factuality_score?: number | null
          preferred_topics?: string[] | null
          show_blindspot_only?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_keywords: {
        Row: {
          created_at: string
          id: string
          keyword: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          keyword: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          keyword?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_keywords_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reading_history: {
        Row: {
          article_id: string
          completed: boolean | null
          id: string
          read_at: string | null
          reading_duration_seconds: number | null
          source_ideology: string
          source_score: number
          topic: string | null
          user_id: string | null
        }
        Insert: {
          article_id: string
          completed?: boolean | null
          id?: string
          read_at?: string | null
          reading_duration_seconds?: number | null
          source_ideology: string
          source_score: number
          topic?: string | null
          user_id?: string | null
        }
        Update: {
          article_id?: string
          completed?: boolean | null
          id?: string
          read_at?: string | null
          reading_duration_seconds?: number | null
          source_ideology?: string
          source_score?: number
          topic?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_search_history: {
        Row: {
          created_at: string
          id: string
          keyword: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          keyword: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          keyword?: string
          user_id?: string | null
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
