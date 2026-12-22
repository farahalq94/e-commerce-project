// Generated from the Supabase "gym-tracker" project schema. Regenerate after changing tables.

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
      bookings: {
        Row: {
          attendee_email: string
          attendee_name: string
          booked_at: string
          class_id: string
          coach: string
          date: string
          id: string
          payment_id: string | null
          price: number
          session_id: string
          time: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attendee_email: string
          attendee_name: string
          booked_at?: string
          class_id: string
          coach?: string
          date: string
          id?: string
          payment_id?: string | null
          price?: number
          session_id: string
          time: string
          user_id?: string
        }
        Update: {
          attendee_email?: string
          attendee_name?: string
          booked_at?: string
          class_id?: string
          coach?: string
          date?: string
          id?: string
          payment_id?: string | null
          price?: number
          session_id?: string
          time?: string
          user_id?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          added_at: string
          class_id: string
          coach: string
          date: string
          session_id: string
          time: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          class_id: string
          coach?: string
          date: string
          session_id: string
          time: string
          user_id?: string
        }
        Update: {
          added_at?: string
          class_id?: string
          coach?: string
          date?: string
          session_id?: string
          time?: string
          user_id?: string
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount: number
          class_id: string
          created_at: string
          currency: string
          date: string
          id: string
          payment_id: string
          reason: string
          refunded_at: string | null
          session_id: string
          time: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          class_id: string
          created_at?: string
          currency: string
          date: string
          id?: string
          payment_id: string
          reason: string
          refunded_at?: string | null
          session_id: string
          time: string
        }
        Update: {
          amount?: number
          class_id?: string
          created_at?: string
          currency?: string
          date?: string
          id?: string
          payment_id?: string
          reason?: string
          refunded_at?: string | null
          session_id?: string
          time?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          rest_seconds: number
          unit: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          rest_seconds?: number
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          rest_seconds?: number
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          attendee_email: string
          attendee_name: string
          created_at: string
          currency: string
          id: string
          live_mode: boolean | null
          paid_at: string | null
          sessions: Json
          status: string
          tap_charge_id: string | null
          tap_status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          attendee_email: string
          attendee_name: string
          created_at?: string
          currency: string
          id?: string
          live_mode?: boolean | null
          paid_at?: string | null
          sessions: Json
          status?: string
          tap_charge_id?: string | null
          tap_status?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number
          attendee_email?: string
          attendee_name?: string
          created_at?: string
          currency?: string
          id?: string
          live_mode?: boolean | null
          paid_at?: string | null
          sessions?: Json
          status?: string
          tap_charge_id?: string | null
          tap_status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          role: Database["public"]["Enums"]["app_role"]
          role_changed_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
          role_changed_at?: string | null
          user_id: string
        }
        Update: {
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      workout_log: {
        Row: {
          created_at: string
          exercise: string
          id: number
          is_bodyweight: boolean
          muscle_group: string
          photo_url: string | null
          reps: number
          sets: number
          weight_kg: number
          workout_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise: string
          id?: never
          is_bodyweight?: boolean
          muscle_group: string
          photo_url?: string | null
          reps: number
          sets: number
          weight_kg?: number
          workout_date: string
        }
        Update: {
          created_at?: string
          exercise?: string
          id?: never
          is_bodyweight?: boolean
          muscle_group?: string
          photo_url?: string | null
          reps?: number
          sets?: number
          weight_kg?: number
          workout_date?: string
        }
        Relationships: []
      }
      workouts: {
        Row: {
          created_at: string
          date: string
          exercises: NonNullable<Json>
          id: string
          name: string
          notes: string
          timer_elapsed_ms: number
          timer_started_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          exercises?: NonNullable<Json>
          id?: string
          name?: string
          notes?: string
          timer_elapsed_ms?: number
          timer_started_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          exercises?: NonNullable<Json>
          id?: string
          name?: string
          notes?: string
          timer_elapsed_ms?: number
          timer_started_at?: string | null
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
      app_role: "member" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  T extends keyof DefaultSchema["Tables"],
> = DefaultSchema["Tables"][T]["Row"]

export type TablesInsert<
  T extends keyof DefaultSchema["Tables"],
> = DefaultSchema["Tables"][T]["Insert"]
