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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          created_at: string
          email: string | null
          enrollment_status: "pending" | "active" | "rejected"
          full_name: string
          id: string
          phone: string | null
          role: "student" | "instructor"
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          enrollment_status?: "pending" | "active" | "rejected"
          full_name?: string
          id: string
          phone?: string | null
          role?: "student" | "instructor"
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          enrollment_status?: "pending" | "active" | "rejected"
          full_name?: string
          id?: string
          phone?: string | null
          role?: "student" | "instructor"
          updated_at?: string
        }
        Relationships: []
      }
      modules: {
        Row: { id: string; month_number: number; title: string; description: string; sort_order: number; created_at: string }
        Insert: { id?: string; month_number: number; title: string; description?: string; sort_order?: number; created_at?: string }
        Update: { id?: string; month_number?: number; title?: string; description?: string; sort_order?: number; created_at?: string }
        Relationships: []
      }
      lessons: {
        Row: { id: string; module_id: string; weekend_number: number; title: string; description: string; scheduled_at: string | null; video_path: string | null; available_until: string | null; sort_order: number; created_at: string }
        Insert: { id?: string; module_id: string; weekend_number: number; title: string; description?: string; scheduled_at?: string | null; video_path?: string | null; available_until?: string | null; sort_order?: number; created_at?: string }
        Update: { id?: string; module_id?: string; weekend_number?: number; title?: string; description?: string; scheduled_at?: string | null; video_path?: string | null; available_until?: string | null; sort_order?: number; created_at?: string }
        Relationships: []
      }
      course_resources: {
        Row: { id: string; lesson_id: string; title: string; description: string; resource_type: "reading" | "worksheet"; storage_path: string; created_at: string }
        Insert: { id?: string; lesson_id: string; title: string; description?: string; resource_type: "reading" | "worksheet"; storage_path: string; created_at?: string }
        Update: { id?: string; lesson_id?: string; title?: string; description?: string; resource_type?: "reading" | "worksheet"; storage_path?: string; created_at?: string }
        Relationships: []
      }
      lesson_progress: {
        Row: { student_id: string; lesson_id: string; completed_at: string }
        Insert: { student_id: string; lesson_id: string; completed_at?: string }
        Update: { student_id?: string; lesson_id?: string; completed_at?: string }
        Relationships: []
      }
      quizzes: {
        Row: { id: string; lesson_id: string; title: string; due_at: string | null; published: boolean; created_at: string }
        Insert: { id?: string; lesson_id: string; title: string; due_at?: string | null; published?: boolean; created_at?: string }
        Update: { id?: string; lesson_id?: string; title?: string; due_at?: string | null; published?: boolean; created_at?: string }
        Relationships: []
      }
      quiz_questions: {
        Row: { id: string; quiz_id: string; prompt: string; options: Json; sort_order: number; created_at: string }
        Insert: { id?: string; quiz_id: string; prompt: string; options: Json; sort_order?: number; created_at?: string }
        Update: { id?: string; quiz_id?: string; prompt?: string; options?: Json; sort_order?: number; created_at?: string }
        Relationships: []
      }
      quiz_answer_keys: {
        Row: { question_id: string; correct_option: number; explanation: string }
        Insert: { question_id: string; correct_option: number; explanation?: string }
        Update: { question_id?: string; correct_option?: number; explanation?: string }
        Relationships: []
      }
      quiz_submissions: {
        Row: { id: string; student_id: string; quiz_id: string; answers: Json; score: number; question_count: number; submitted_at: string }
        Insert: { id?: string; student_id: string; quiz_id: string; answers: Json; score: number; question_count: number; submitted_at?: string }
        Update: { id?: string; student_id?: string; quiz_id?: string; answers?: Json; score?: number; question_count?: number; submitted_at?: string }
        Relationships: []
      }
      profile_questions: {
        Row: { id: string; prompt: string; trait: "self_awareness" | "emotional_regulation" | "resilience" | "empathy" | "boundaries"; reverse_scored: boolean; published: boolean; sort_order: number; created_at: string }
        Insert: { id?: string; prompt: string; trait: "self_awareness" | "emotional_regulation" | "resilience" | "empathy" | "boundaries"; reverse_scored?: boolean; published?: boolean; sort_order?: number; created_at?: string }
        Update: { id?: string; prompt?: string; trait?: "self_awareness" | "emotional_regulation" | "resilience" | "empathy" | "boundaries"; reverse_scored?: boolean; published?: boolean; sort_order?: number; created_at?: string }
        Relationships: []
      }
      profile_assessments: {
        Row: { id: string; student_id: string; period_label: string; scores: Json; submitted_at: string }
        Insert: { id?: string; student_id: string; period_label: string; scores: Json; submitted_at?: string }
        Update: { id?: string; student_id?: string; period_label?: string; scores?: Json; submitted_at?: string }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_save_quiz_question: {
        Args: {
          p_question_id: string | null
          p_quiz_id: string
          p_prompt: string
          p_options: Json
          p_correct_option: number
          p_explanation: string
          p_sort_order: number
        }
        Returns: string
      }
      admin_set_enrollment_status: {
        Args: { p_student_id: string; p_status: string }
        Returns: undefined
      }
      submit_course_quiz: {
        Args: { p_quiz_id: string; p_answers: Json }
        Returns: Json
      }
      submit_profile_assessment: {
        Args: { p_period_label: string; p_responses: Json }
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
