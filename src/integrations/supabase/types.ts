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
      app_internal_config: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      assignment_files: {
        Row: {
          assignment_id: string
          comment: string | null
          created_at: string
          file_name: string
          file_path: string
          file_size: number | null
          folder_name: string | null
          id: string
          mime_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          comment?: string | null
          created_at?: string
          file_name: string
          file_path: string
          file_size?: number | null
          folder_name?: string | null
          id?: string
          mime_type?: string | null
          user_id: string
        }
        Update: {
          assignment_id?: string
          comment?: string | null
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          folder_name?: string | null
          id?: string
          mime_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_files_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_files_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_messages: {
        Row: {
          assignment_id: string
          created_at: string
          id: string
          message: string
          reply_to_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          id?: string
          message: string
          reply_to_id?: string | null
          user_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          id?: string
          message?: string
          reply_to_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_messages_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "assignment_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_reminders_sent: {
        Row: {
          assignment_id: string
          sent_at: string
          start_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          sent_at?: string
          start_at: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          sent_at?: string
          start_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_reminders_sent_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          assignment_date: string
          attachment_files: Json | null
          car_id: string | null
          car_ids: string[] | null
          case_number: string | null
          city: string | null
          created_at: string
          department_id: string | null
          description: string | null
          from_time: string
          group_id: string | null
          id: string
          is_demo: boolean
          lat: number | null
          lng: number | null
          location: string
          onedrive_folder_id: string | null
          published: boolean | null
          responsible_user_id: string | null
          route_distance_km: number | null
          route_duration_min: number | null
          sub_department_id: string | null
          title: string
          to_time: string
          type: Database["public"]["Enums"]["assignment_type"] | null
          updated_at: string
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          assignment_date: string
          attachment_files?: Json | null
          car_id?: string | null
          car_ids?: string[] | null
          case_number?: string | null
          city?: string | null
          created_at?: string
          department_id?: string | null
          description?: string | null
          from_time: string
          group_id?: string | null
          id?: string
          is_demo?: boolean
          lat?: number | null
          lng?: number | null
          location: string
          onedrive_folder_id?: string | null
          published?: boolean | null
          responsible_user_id?: string | null
          route_distance_km?: number | null
          route_duration_min?: number | null
          sub_department_id?: string | null
          title: string
          to_time: string
          type?: Database["public"]["Enums"]["assignment_type"] | null
          updated_at?: string
          zip_code?: string | null
        }
        Update: {
          assignment_date?: string
          attachment_files?: Json | null
          car_id?: string | null
          car_ids?: string[] | null
          case_number?: string | null
          city?: string | null
          created_at?: string
          department_id?: string | null
          description?: string | null
          from_time?: string
          group_id?: string | null
          id?: string
          is_demo?: boolean
          lat?: number | null
          lng?: number | null
          location?: string
          onedrive_folder_id?: string | null
          published?: boolean | null
          responsible_user_id?: string | null
          route_distance_km?: number | null
          route_duration_min?: number | null
          sub_department_id?: string | null
          title?: string
          to_time?: string
          type?: Database["public"]["Enums"]["assignment_type"] | null
          updated_at?: string
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assignments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_assignments_car_id"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_assignments_responsible_user_id"
            columns: ["responsible_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments_employees: {
        Row: {
          assignment_id: string
          is_demo: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          is_demo?: boolean
          user_id: string
        }
        Update: {
          assignment_id?: string
          is_demo?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_assignments_employees_assignment_id"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_assignments_employees_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_publish_log: {
        Row: {
          assignments_updated: number
          department_id: string | null
          id: string
          run_at: string
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          assignments_updated?: number
          department_id?: string | null
          id?: string
          run_at?: string
          triggered_by?: string
        }
        Update: {
          assignments_updated?: number
          department_id?: string | null
          id?: string
          run_at?: string
          triggered_by?: string
        }
        Relationships: []
      }
      broadcast_campaigns: {
        Row: {
          created_at: string
          created_by: string
          created_by_name: string
          department_id: string | null
          id: string
          link: string | null
          message: string
          push_failed: number
          push_no_subscription: number
          push_sent: number
          push_skipped_preference: number
          roles: string[]
          title: string
          total_recipients: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          created_by_name?: string
          department_id?: string | null
          id?: string
          link?: string | null
          message: string
          push_failed?: number
          push_no_subscription?: number
          push_sent?: number
          push_skipped_preference?: number
          roles?: string[]
          title: string
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          created_by_name?: string
          department_id?: string | null
          id?: string
          link?: string | null
          message?: string
          push_failed?: number
          push_no_subscription?: number
          push_sent?: number
          push_skipped_preference?: number
          roles?: string[]
          title?: string
          total_recipients?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_campaigns_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      car_fuel_cards: {
        Row: {
          car_id: string
          created_at: string
          fuel_card_code: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          fuel_card_code: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          car_id?: string
          created_at?: string
          fuel_card_code?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "car_fuel_cards_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: true
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
        ]
      }
      car_sub_departments: {
        Row: {
          car_id: string
          created_at: string | null
          id: string
          sub_department_id: string
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string | null
          id?: string
          sub_department_id: string
        }
        Update: {
          car_id?: string
          created_at?: string | null
          id?: string
          sub_department_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_sub_departments_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_sub_departments_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      car_unavailability: {
        Row: {
          car_id: string
          created_at: string
          created_by: string | null
          department_id: string | null
          end_date: string
          id: string
          notes: string | null
          reason: string
          released_at: string | null
          released_by: string | null
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          end_date: string
          id?: string
          notes?: string | null
          reason?: string
          released_at?: string | null
          released_by?: string | null
          start_date: string
          updated_at?: string
        }
        Update: {
          car_id?: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          end_date?: string
          id?: string
          notes?: string | null
          reason?: string
          released_at?: string | null
          released_by?: string | null
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_unavailability_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_unavailability_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      cars: {
        Row: {
          car_number: string
          created_at: string
          department_id: string | null
          fuel_card_code: string | null
          has_trailer_hitch: boolean | null
          id: string
          is_auxiliary: boolean
          is_available: boolean
          is_demo: boolean
          name: string
          notes: string | null
          number_plate: string
          show_in_planner: boolean
          sub_department_id: string | null
          total_weight: number | null
          towing_capacity_with_brakes: number | null
          towing_capacity_without_brakes: number | null
          updated_at: string
          get_car_with_conditional_access: {
            car_number: string
            created_at: string
            fuel_card_code: string
            has_trailer_hitch: boolean
            id: string
            is_available: boolean
            name: string
            notes: string
            number_plate: string
            show_in_planner: boolean
            updated_at: string
          } | null
        }
        ComputedFields: "get_car_with_conditional_access"
        Insert: {
          car_number: string
          created_at?: string
          department_id?: string | null
          fuel_card_code?: string | null
          has_trailer_hitch?: boolean | null
          id?: string
          is_auxiliary?: boolean
          is_available?: boolean
          is_demo?: boolean
          name: string
          notes?: string | null
          number_plate: string
          show_in_planner?: boolean
          sub_department_id?: string | null
          total_weight?: number | null
          towing_capacity_with_brakes?: number | null
          towing_capacity_without_brakes?: number | null
          updated_at?: string
        }
        Update: {
          car_number?: string
          created_at?: string
          department_id?: string | null
          fuel_card_code?: string | null
          has_trailer_hitch?: boolean | null
          id?: string
          is_auxiliary?: boolean
          is_available?: boolean
          is_demo?: boolean
          name?: string
          notes?: string | null
          number_plate?: string
          show_in_planner?: boolean
          sub_department_id?: string | null
          total_weight?: number | null
          towing_capacity_with_brakes?: number | null
          towing_capacity_without_brakes?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cars_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cars_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      case_folder_mappings: {
        Row: {
          case_number: string
          created_at: string
          created_by: string | null
          custom_folder_name: string
          folder_url: string | null
          id: string
          notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_number: string
          created_at?: string
          created_by?: string | null
          custom_folder_name: string
          folder_url?: string | null
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          case_number?: string
          created_at?: string
          created_by?: string | null
          custom_folder_name?: string
          folder_url?: string | null
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      case_onedrive_mappings: {
        Row: {
          case_number: string
          created_at: string | null
          created_by: string | null
          folder_id: string
          folder_url: string
          id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          case_number: string
          created_at?: string | null
          created_by?: string | null
          folder_id: string
          folder_url: string
          id?: string
          updated_at?: string | null
        }
        Update: {
          case_number?: string
          created_at?: string | null
          created_by?: string | null
          folder_id?: string
          folder_url?: string
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      department_settings: {
        Row: {
          created_at: string | null
          department_id: string
          id: string
          setting_key: string
          setting_value: string | null
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          department_id: string
          id?: string
          setting_key: string
          setting_value?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          department_id?: string
          id?: string
          setting_key?: string
          setting_value?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "department_settings_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          chat_enabled: boolean
          created_at: string
          duty_enabled: boolean
          files_enabled: boolean
          id: string
          name: string
          substitute_enabled: boolean
          updated_at: string
          warehouse_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          chat_enabled?: boolean
          created_at?: string
          duty_enabled?: boolean
          files_enabled?: boolean
          id?: string
          name: string
          substitute_enabled?: boolean
          updated_at?: string
          warehouse_enabled?: boolean
        }
        Update: {
          chat_enabled?: boolean
          created_at?: string
          duty_enabled?: boolean
          files_enabled?: boolean
          id?: string
          name?: string
          substitute_enabled?: boolean
          updated_at?: string
          warehouse_enabled?: boolean
        }
        Relationships: []
      }
      duty_swap_requests: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          candidate_ids: string[]
          created_at: string
          department_id: string | null
          duty_id: string
          expires_at: string
          id: string
          requested_by: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          candidate_ids: string[]
          created_at?: string
          department_id?: string | null
          duty_id: string
          expires_at?: string
          id?: string
          requested_by: string
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          candidate_ids?: string[]
          created_at?: string
          department_id?: string | null
          duty_id?: string
          expires_at?: string
          id?: string
          requested_by?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      employee_loans: {
        Row: {
          batch_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          direction: string
          ended_at: string | null
          ended_by: string | null
          ends_on: string
          from_department_id: string
          from_sub_department_id: string | null
          id: string
          note: string | null
          requested_by: string
          starts_on: string
          status: string
          to_department_id: string
          to_sub_department_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          direction: string
          ended_at?: string | null
          ended_by?: string | null
          ends_on: string
          from_department_id: string
          from_sub_department_id?: string | null
          id?: string
          note?: string | null
          requested_by: string
          starts_on: string
          status?: string
          to_department_id: string
          to_sub_department_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          direction?: string
          ended_at?: string | null
          ended_by?: string | null
          ends_on?: string
          from_department_id?: string
          from_sub_department_id?: string | null
          id?: string
          note?: string | null
          requested_by?: string
          starts_on?: string
          status?: string
          to_department_id?: string
          to_sub_department_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_loans_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_ended_by_fkey"
            columns: ["ended_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_from_department_id_fkey"
            columns: ["from_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_from_sub_department_id_fkey"
            columns: ["from_sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_to_department_id_fkey"
            columns: ["to_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_to_sub_department_id_fkey"
            columns: ["to_sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      logs: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          message: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          message?: string
        }
        Relationships: []
      }
      logs_partitioned: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          message: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          message?: string
        }
        Relationships: []
      }
      logs_y2025m07: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          message: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          message?: string
        }
        Relationships: []
      }
      logs_y2025m08: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          message: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          message?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          assignment: boolean
          broadcast: boolean
          created_at: string
          duty: boolean
          sick_day: boolean
          updated_at: string
          user_id: string
          vacation: boolean
        }
        ComputedFields: never
        Insert: {
          assignment?: boolean
          broadcast?: boolean
          created_at?: string
          duty?: boolean
          sick_day?: boolean
          updated_at?: string
          user_id: string
          vacation?: boolean
        }
        Update: {
          assignment?: boolean
          broadcast?: boolean
          created_at?: string
          duty?: boolean
          sick_day?: boolean
          updated_at?: string
          user_id?: string
          vacation?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          broadcast_id: string | null
          created_at: string
          id: string
          is_demo: boolean
          link: string | null
          message: string
          push_attempts: number
          push_last_error: string | null
          push_status: string
          push_updated_at: string | null
          read: boolean
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broadcast_id?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          link?: string | null
          message: string
          push_attempts?: number
          push_last_error?: string | null
          push_status?: string
          push_updated_at?: string | null
          read?: boolean
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          broadcast_id?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          link?: string | null
          message?: string
          push_attempts?: number
          push_last_error?: string | null
          push_status?: string
          push_updated_at?: string | null
          read?: boolean
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "broadcast_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      on_call_duties: {
        Row: {
          created_at: string
          created_by: string
          department_id: string | null
          duty_date: string
          duty_type: Database["public"]["Enums"]["duty_type"]
          employee_id: string | null
          id: string
          is_demo: boolean
          notes: string | null
          sub_department_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          department_id?: string | null
          duty_date: string
          duty_type: Database["public"]["Enums"]["duty_type"]
          employee_id?: string | null
          id?: string
          is_demo?: boolean
          notes?: string | null
          sub_department_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          department_id?: string | null
          duty_date?: string
          duty_type?: Database["public"]["Enums"]["duty_type"]
          employee_id?: string | null
          id?: string
          is_demo?: boolean
          notes?: string | null
          sub_department_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "on_call_duties_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "on_call_duties_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "on_call_duties_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "on_call_duties_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      onedrive_settings: {
        Row: {
          base_sharepoint_url: string
          created_at: string
          folder_naming_pattern: string
          id: string
          is_active: boolean
          main_folder_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_sharepoint_url: string
          created_at?: string
          folder_naming_pattern?: string
          id?: string
          is_active?: boolean
          main_folder_path?: string
          updated_at?: string
        }
        Update: {
          base_sharepoint_url?: string
          created_at?: string
          folder_naming_pattern?: string
          id?: string
          is_active?: boolean
          main_folder_path?: string
          updated_at?: string
        }
        Relationships: []
      }
      p360_config: {
        Row: {
          doc: NonNullable<Json>
          id: number
        }
        ComputedFields: never
        Insert: {
          doc?: NonNullable<Json>
          id?: number
        }
        Update: {
          doc?: NonNullable<Json>
          id?: number
        }
        Relationships: []
      }
      p360_depts: {
        Row: {
          doc: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          doc: NonNullable<Json>
          id: string
        }
        Update: {
          doc?: NonNullable<Json>
          id?: string
        }
        Relationships: []
      }
      p360_link_scenes: {
        Row: {
          doc: NonNullable<Json>
          id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          doc: NonNullable<Json>
          id: string
          token: string
        }
        Update: {
          doc?: NonNullable<Json>
          id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "p360_link_scenes_token_fkey"
            columns: ["token"]
            isOneToOne: false
            referencedRelation: "p360_links"
            referencedColumns: ["token"]
          },
        ]
      }
      p360_link_views: {
        Row: {
          device: string
          id: string
          opened_at: string
          rooms: number
          seconds: number
          seen_at: string
          token: string
        }
        ComputedFields: never
        Insert: {
          device?: string
          id?: string
          opened_at?: string
          rooms?: number
          seconds?: number
          seen_at?: string
          token: string
        }
        Update: {
          device?: string
          id?: string
          opened_at?: string
          rooms?: number
          seconds?: number
          seen_at?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "p360_link_views_token_fkey"
            columns: ["token"]
            isOneToOne: false
            referencedRelation: "p360_links"
            referencedColumns: ["token"]
          },
        ]
      }
      p360_links: {
        Row: {
          created_at: string
          doc: NonNullable<Json>
          token: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc: NonNullable<Json>
          token: string
          tour_id: string
        }
        Update: {
          created_at?: string
          doc?: NonNullable<Json>
          token?: string
          tour_id?: string
        }
        Relationships: []
      }
      p360_locks: {
        Row: {
          by_user: string | null
          holder: string
          tour_id: string
          until: string
        }
        ComputedFields: never
        Insert: {
          by_user?: string | null
          holder: string
          tour_id: string
          until: string
        }
        Update: {
          by_user?: string | null
          holder?: string
          tour_id?: string
          until?: string
        }
        Relationships: []
      }
      p360_prefs: {
        Row: {
          doc: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          doc?: NonNullable<Json>
          user_id?: string
        }
        Update: {
          doc?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      p360_role_map: {
        Row: {
          role: string
          site_role: string
        }
        ComputedFields: never
        Insert: {
          role: string
          site_role: string
        }
        Update: {
          role?: string
          site_role?: string
        }
        Relationships: []
      }
      p360_scenes: {
        Row: {
          doc: NonNullable<Json>
          id: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          doc: NonNullable<Json>
          id: string
          tour_id: string
        }
        Update: {
          doc?: NonNullable<Json>
          id?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "p360_scenes_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "p360_tours"
            referencedColumns: ["id"]
          },
        ]
      }
      p360_shares: {
        Row: {
          at: number | null
          doc: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          at?: never
          doc: NonNullable<Json>
          id: string
        }
        Update: {
          at?: never
          doc?: NonNullable<Json>
          id?: string
        }
        Relationships: []
      }
      p360_staff: {
        Row: {
          created_at: string
          email: string | null
          name: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          name?: string | null
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          name?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      p360_tours: {
        Row: {
          arch: boolean | null
          dept: string | null
          doc: NonNullable<Json>
          id: string
          status: string | null
          updated_at: number | null
        }
        ComputedFields: never
        Insert: {
          arch?: never
          dept?: never
          doc: NonNullable<Json>
          id: string
          status?: never
          updated_at?: never
        }
        Update: {
          arch?: never
          dept?: never
          doc?: NonNullable<Json>
          id?: string
          status?: never
          updated_at?: never
        }
        Relationships: []
      }
      p360_views: {
        Row: {
          at: string
          n: number
          tour_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          n?: number
          tour_id: string
          user_id: string
        }
        Update: {
          at?: string
          n?: number
          tour_id?: string
          user_id?: string
        }
        Relationships: []
      }
      planner_change_log: {
        Row: {
          assignment_id: string | null
          change_details: NonNullable<Json>
          changed_by: string
          changed_by_first_name: string | null
          changed_by_name: string
          created_at: string
          id: string
          operation: string
        }
        ComputedFields: never
        Insert: {
          assignment_id?: string | null
          change_details: NonNullable<Json>
          changed_by: string
          changed_by_first_name?: string | null
          changed_by_name: string
          created_at?: string
          id?: string
          operation: string
        }
        Update: {
          assignment_id?: string | null
          change_details?: NonNullable<Json>
          changed_by?: string
          changed_by_first_name?: string | null
          changed_by_name?: string
          created_at?: string
          id?: string
          operation?: string
        }
        Relationships: [
          {
            foreignKeyName: "planner_change_log_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planner_change_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          expires_at: string | null
          has_asbestos_certificate: boolean | null
          has_drivers_license: boolean | null
          has_forklift_license: boolean
          has_pcb_certificate: boolean
          has_trailer_license: boolean | null
          home_address: string | null
          home_department_id: string | null
          home_postcode: string | null
          id: string
          is_demo: boolean
          is_temporary: boolean | null
          is_visible_in_planning: boolean
          job_title: string | null
          lat: number | null
          lng: number | null
          name: string
          notes: string | null
          on_leave: boolean | null
          phone: string | null
          status: Database["public"]["Enums"]["employee_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          expires_at?: string | null
          has_asbestos_certificate?: boolean | null
          has_drivers_license?: boolean | null
          has_forklift_license?: boolean
          has_pcb_certificate?: boolean
          has_trailer_license?: boolean | null
          home_address?: string | null
          home_department_id?: string | null
          home_postcode?: string | null
          id: string
          is_demo?: boolean
          is_temporary?: boolean | null
          is_visible_in_planning?: boolean
          job_title?: string | null
          lat?: number | null
          lng?: number | null
          name: string
          notes?: string | null
          on_leave?: boolean | null
          phone?: string | null
          status?: Database["public"]["Enums"]["employee_status"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          expires_at?: string | null
          has_asbestos_certificate?: boolean | null
          has_drivers_license?: boolean | null
          has_forklift_license?: boolean
          has_pcb_certificate?: boolean
          has_trailer_license?: boolean | null
          home_address?: string | null
          home_department_id?: string | null
          home_postcode?: string | null
          id?: string
          is_demo?: boolean
          is_temporary?: boolean | null
          is_visible_in_planning?: boolean
          job_title?: string | null
          lat?: number | null
          lng?: number | null
          name?: string
          notes?: string | null
          on_leave?: boolean | null
          phone?: string | null
          status?: Database["public"]["Enums"]["employee_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_home_department_id_fkey"
            columns: ["home_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_error: string | null
          last_seen_at: string
          p256dh: string
          resubscribe_token: string | null
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_error?: string | null
          last_seen_at?: string
          p256dh: string
          resubscribe_token?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_error?: string | null
          last_seen_at?: string
          p256dh?: string
          resubscribe_token?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          created_at: string
          permission: string
          role: Database["public"]["Enums"]["user_role"]
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          permission: string
          role: Database["public"]["Enums"]["user_role"]
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          permission?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_by?: string | null
        }
        Relationships: []
      }
      screen_display_links: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string
          label: string
          revoked_at: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id: string
          label?: string
          revoked_at?: string | null
          token?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string
          label?: string
          revoked_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "screen_display_links_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      sick_days: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          id: string
          sick_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          id?: string
          sick_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          id?: string
          sick_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sick_days_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sick_days_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_departments: {
        Row: {
          created_at: string
          department_id: string
          id: string
          name: string
          updated_at: string
          visible_roles: Database["public"]["Enums"]["user_role"][]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id: string
          id?: string
          name: string
          updated_at?: string
          visible_roles?: Database["public"]["Enums"]["user_role"][]
        }
        Update: {
          created_at?: string
          department_id?: string
          id?: string
          name?: string
          updated_at?: string
          visible_roles?: Database["public"]["Enums"]["user_role"][]
        }
        Relationships: [
          {
            foreignKeyName: "sub_departments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      system_cleanup_tracking: {
        Row: {
          cleanup_type: string
          created_at: string
          id: string
          last_run_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cleanup_type: string
          created_at?: string
          id?: string
          last_run_date: string
          updated_at?: string
        }
        Update: {
          cleanup_type?: string
          created_at?: string
          id?: string
          last_run_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      trainings: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          end_date: string
          id: string
          is_demo: boolean
          notes: string | null
          start_date: string
          sub_department_id: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          end_date: string
          id?: string
          is_demo?: boolean
          notes?: string | null
          start_date: string
          sub_department_id?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          end_date?: string
          id?: string
          is_demo?: boolean
          notes?: string | null
          start_date?: string
          sub_department_id?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_access: {
        Row: {
          created_at: string
          department_id: string
          id: string
          loan_id: string | null
          loan_until: string | null
          sub_department_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id: string
          id?: string
          loan_id?: string | null
          loan_until?: string | null
          sub_department_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          department_id?: string
          id?: string
          loan_id?: string | null
          loan_until?: string | null
          sub_department_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_access_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_access_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "employee_loans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_access_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_permissions: {
        Row: {
          created_at: string
          granted: boolean
          permission: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted: boolean
          permission: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          permission?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vacations: {
        Row: {
          created_at: string
          department_id: string | null
          end_date: string
          end_time: string | null
          id: string
          is_demo: boolean
          is_same_day: boolean | null
          notes: string | null
          reason: string | null
          request_type: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string
          start_time: string | null
          status: Database["public"]["Enums"]["vacation_status"] | null
          sub_department_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id?: string | null
          end_date: string
          end_time?: string | null
          id?: string
          is_demo?: boolean
          is_same_day?: boolean | null
          notes?: string | null
          reason?: string | null
          request_type?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date: string
          start_time?: string | null
          status?: Database["public"]["Enums"]["vacation_status"] | null
          sub_department_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          department_id?: string | null
          end_date?: string
          end_time?: string | null
          id?: string
          is_demo?: boolean
          is_same_day?: boolean | null
          notes?: string | null
          reason?: string | null
          request_type?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string
          start_time?: string | null
          status?: Database["public"]["Enums"]["vacation_status"] | null
          sub_department_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vacations_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vacations_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      warehouse_items: {
        Row: {
          address: string
          case_number: string | null
          created_at: string
          created_by: string | null
          department_id: string | null
          hall: string | null
          id: string
          is_cleaned: string
          is_demo: boolean
          notes: string | null
          quantity: number
          sub_department_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          case_number?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          hall?: string | null
          id?: string
          is_cleaned?: string
          is_demo?: boolean
          notes?: string | null
          quantity?: number
          sub_department_id?: string | null
          updated_at?: string
        }
        Update: {
          address?: string
          case_number?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          hall?: string | null
          id?: string
          is_cleaned?: string
          is_demo?: boolean
          notes?: string | null
          quantity?: number
          sub_department_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "warehouse_items_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warehouse_items_sub_department_id_fkey"
            columns: ["sub_department_id"]
            isOneToOne: false
            referencedRelation: "sub_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      web_vitals_metrics: {
        Row: {
          attribution_detail: string | null
          attribution_target: string | null
          connection_type: string | null
          created_at: string
          department_id: string | null
          device_type: string | null
          id: string
          metric_name: string
          metric_value: number
          rating: string | null
          route: string
          session_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attribution_detail?: string | null
          attribution_target?: string | null
          connection_type?: string | null
          created_at?: string
          department_id?: string | null
          device_type?: string | null
          id?: string
          metric_name: string
          metric_value: number
          rating?: string | null
          route: string
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          attribution_detail?: string | null
          attribution_target?: string | null
          connection_type?: string | null
          created_at?: string
          department_id?: string | null
          device_type?: string | null
          id?: string
          metric_name?: string
          metric_value?: number
          rating?: string | null
          route?: string
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_duty_swap: { Args: { _request_id: string }; Returns: string }
      add_system_log: {
        Args: { p_details?: Json; p_event_type: string; p_message: string }
        Returns: string
      }
      apply_logs_rls_policies: {
        Args: { table_name: string }
        Returns: undefined
      }
      auto_publish_due_assignments: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      base64url_decode: { Args: { data: string }; Returns: string }
      base64url_encode: { Args: { data: string }; Returns: string }
      can_access_assignment: {
        Args: { assignment_id: string }
        Returns: boolean
      }
      can_access_case_data: {
        Args: { case_number_param: string }
        Returns: boolean
      }
      can_access_department_data: {
        Args: { _dept_id: string; _sub_dept_id?: string; _user_id?: string }
        Returns: boolean
      }
      can_access_fuel_codes: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_access_profile_field: {
        Args: { field_name: string; target_user_id: string }
        Returns: boolean
      }
      can_access_vacation: {
        Args: { vacation_user_id: string }
        Returns: boolean
      }
      can_manage_duty_department: {
        Args: { _duty_department_id: string }
        Returns: boolean
      }
      can_review_vacations: {
        Args: { _department_id: string }
        Returns: boolean
      }
      can_user_access_assignment: {
        Args: { assignment_id: string; user_id: string }
        Returns: boolean
      }
      can_view_assignment_optimized: {
        Args: { assignment_id: string; user_id: string }
        Returns: boolean
      }
      can_view_fuel_codes: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_view_fuel_codes_audited: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      cancel_duty_swap: { Args: { _request_id: string }; Returns: string }
      check_data_access_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      check_rate_limit_security: {
        Args: {
          max_attempts?: number
          operation_key: string
          window_minutes?: number
        }
        Returns: boolean
      }
      check_system_health: { Args: Record<PropertyKey, never>; Returns: Json }
      cleanup_demo_data_ttl: { Args: Record<PropertyKey, never>; Returns: Json }
      cleanup_expired_temporary_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_count: number
          deleted_user_ids: string[]
          message: string
        }[]
      }
      cleanup_log_retention: { Args: Record<PropertyKey, never>; Returns: Json }
      cleanup_old_change_logs: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      cleanup_session_data: {
        Args: { baseline_timestamp: string }
        Returns: {
          deleted_assignments: number
          deleted_notifications: number
          deleted_vacations: number
          deleted_warehouse: number
        }[]
      }
      clear_sick_leave_data: { Args: Record<PropertyKey, never>; Returns: Json }
      create_employee_loans: {
        Args: {
          p_ends_on: string
          p_from_department_id: string
          p_from_sub_department_id: string
          p_kind: string
          p_note?: string
          p_starts_on: string
          p_to_department_id: string
          p_to_sub_department_id: string
          p_user_ids: string[]
        }
        Returns: string
      }
      create_logs_partition_for_month: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      debug_auth_info: { Args: Record<PropertyKey, never>; Returns: Json }
      decline_duty_swap: { Args: { _request_id: string }; Returns: string }
      delete_assignment_series: {
        Args: { p_group_id: string }
        Returns: number
      }
      delete_expired_approved_vacations: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_old_rejected_vacations: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      duty_type_label_da: {
        Args: { _duty_type: Database["public"]["Enums"]["duty_type"] }
        Returns: string
      }
      emergency_log_cleanup: { Args: Record<PropertyKey, never>; Returns: Json }
      end_employee_loan: { Args: { p_loan_id: string }; Returns: undefined }
      enhanced_security_monitor: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      ensure_logs_rls_consistency: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      estimate_drive: {
        Args: { p_lat1: number; p_lat2: number; p_lng1: number; p_lng2: number }
        Returns: {
          distance_km: number
          duration_min: number
        }[]
      }
      example_function: { Args: Record<PropertyKey, never>; Returns: Json }
      extend_employee_loan: {
        Args: { p_ends_on: string; p_loan_id: string }
        Returns: undefined
      }
      final_database_optimization: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      generate_database_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_accessible_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          access_level: string
          avatar_url: string
          created_at: string
          email: string
          id: string
          job_title: string
          name: string
          phone: string
          status: Database["public"]["Enums"]["employee_status"]
          updated_at: string
        }[]
      }
      get_auth_jwt: { Args: Record<PropertyKey, never>; Returns: Json }
      get_auth_role: { Args: Record<PropertyKey, never>; Returns: string }
      get_auth_uid: { Args: Record<PropertyKey, never>; Returns: string }
      get_broadcast_recipients: {
        Args: { p_campaign_id: string }
        Returns: {
          created_at: string
          email: string
          name: string
          push_status: string
          read: boolean
          user_id: string
        }[]
      }
      get_car_with_conditional_access: {
        Args: {
          car_row: Omit<
            Database["public"]["Tables"]["cars"]["Row"],
            Database["public"]["Tables"]["cars"]["ComputedFields"]
          >
        }
        Returns: {
          car_number: string
          created_at: string
          fuel_card_code: string
          has_trailer_hitch: boolean
          id: string
          is_available: boolean
          name: string
          notes: string
          number_plate: string
          show_in_planner: boolean
          updated_at: string
        }[]
      }
      get_cars_with_security: {
        Args: Record<PropertyKey, never>
        Returns: {
          car_number: string
          created_at: string
          fuel_card_code: string
          has_trailer_hitch: boolean
          id: string
          is_available: boolean
          name: string
          notes: string
          number_plate: string
          show_in_planner: boolean
          updated_at: string
        }[]
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_demo_cars_with_security: {
        Args: Record<PropertyKey, never>
        Returns: {
          car_number: string
          created_at: string
          fuel_card_code: string
          has_trailer_hitch: boolean
          id: string
          is_available: boolean
          name: string
          notes: string
          number_plate: string
          show_in_planner: boolean
          updated_at: string
        }[]
      }
      get_demo_duties_with_employee: {
        Args: { end_date_param?: string; start_date_param?: string }
        Returns: {
          created_at: string
          created_by: string
          duty_date: string
          duty_type: string
          employee: Json
          employee_id: string
          id: string
          notes: string
          updated_at: string
        }[]
      }
      get_demo_profiles_admin_detailed: {
        Args: { full_access?: boolean }
        Returns: {
          avatar_url: string
          created_at: string
          email: string
          expires_at: string
          id: string
          is_temporary: boolean
          job_title: string
          name: string
          notes: string
          on_leave: boolean
          phone: string
          role: string
          status: Database["public"]["Enums"]["employee_status"]
          updated_at: string
        }[]
      }
      get_demo_vacations: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          end_date: string
          end_time: string
          id: string
          is_same_day: boolean
          notes: string
          reason: string
          request_type: string
          start_date: string
          start_time: string
          status: Database["public"]["Enums"]["vacation_status"]
          updated_at: string
          user_id: string
        }[]
      }
      get_demo_warehouse_items: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          case_number: string
          created_at: string
          created_by: string
          hall: string
          id: string
          is_cleaned: string
          notes: string
          quantity: number
          updated_at: string
        }[]
      }
      get_department_absences: {
        Args: { p_date: string; p_department_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      get_duty_contacts: {
        Args: { _department_id: string }
        Returns: {
          id: string
          name: string
          phone: string
        }[]
      }
      get_enhanced_system_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_day_drive_estimates: {
        Args: { p_date?: string }
        Returns: {
          assignment_id: string
          distance_km: number
          duration_min: number
          from_assignment_id: string
        }[]
      }
      get_profile_detailed: {
        Args: { profile_user_id: string }
        Returns: {
          avatar_url: string
          created_at: string
          email: string
          expires_at: string
          id: string
          is_temporary: boolean
          job_title: string
          name: string
          notes: string
          on_leave: boolean
          phone: string
          role: string
          status: Database["public"]["Enums"]["employee_status"]
          updated_at: string
        }[]
      }
      get_profile_with_role: {
        Args: { profile_id: string }
        Returns: {
          avatar_url: string
          email: string
          id: string
          job_title: string
          name: string
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          status: Database["public"]["Enums"]["employee_status"]
        }[]
      }
      get_profiles_admin_detailed:
        | {
            Args: Record<PropertyKey, never>
            Returns: {
              avatar_url: string
              created_at: string
              email: string
              expires_at: string
              id: string
              is_temporary: boolean
              job_title: string
              name: string
              notes: string
              on_leave: boolean
              phone: string
              status: Database["public"]["Enums"]["employee_status"]
              updated_at: string
            }[]
          }
        | {
            Args: { access_reason?: string; full_access?: boolean }
            Returns: {
              avatar_url: string
              created_at: string
              email: string
              expires_at: string
              id: string
              is_temporary: boolean
              job_title: string
              name: string
              notes: string
              on_leave: boolean
              phone: string
              role: Database["public"]["Enums"]["user_role"]
              status: Database["public"]["Enums"]["employee_status"]
              updated_at: string
            }[]
          }
      get_profiles_basic: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          created_at: string
          email: string
          id: string
          job_title: string
          name: string
          on_leave: boolean
          status: Database["public"]["Enums"]["employee_status"]
          updated_at: string
        }[]
      }
      get_security_events_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          affected_users: number
          event_count: number
          event_type: string
          last_occurrence: string
        }[]
      }
      get_shared_duty_department_ids: {
        Args: { _department_id: string }
        Returns: string[]
      }
      get_user_department_ids: {
        Args: { _user_id?: string }
        Returns: string[]
      }
      get_user_role: {
        Args: { uid: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_user_role_safe: {
        Args: { user_uuid: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_user_sub_department_ids: {
        Args: { _user_id?: string }
        Returns: string[]
      }
      has_role_permission: { Args: { _permission: string }; Returns: boolean }
      hmac_sha256: { Args: { data: string; key: string }; Returns: string }
      increment_broadcast_stats: {
        Args: {
          p_campaign_id: string
          p_failed?: number
          p_no_sub?: number
          p_sent?: number
          p_skipped?: number
        }
        Returns: undefined
      }
      is_admin_from_jwt: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_or_skadeleder: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_admin_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_pending_user: { Args: { _user_id: string }; Returns: boolean }
      is_strong_password: { Args: { password: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id?: string }; Returns: boolean }
      is_user_assigned_to_assignment: {
        Args: { assignment_id: string; user_id: string }
        Returns: boolean
      }
      is_valid_email: { Args: { email: string }; Returns: boolean }
      jwt_verify_hs256: {
        Args: { secret: string; token: string }
        Returns: Json
      }
      list_accessible_assignments_with_team: {
        Args: { p_department_id?: string; p_sub_department_id?: string }
        Returns: {
          assignment_date: string
          car_id: string
          car_ids: string[]
          case_number: string
          created_at: string
          description: string
          from_time: string
          id: string
          lat: number
          lng: number
          location: string
          published: boolean
          responsible_user: Json
          responsible_user_id: string
          sub_department_id: string
          team: Json
          title: string
          to_time: string
          type: Database["public"]["Enums"]["assignment_type"]
          updated_at: string
        }[]
      }
      list_cross_subdept_busy_resources: {
        Args: {
          p_date_from: string
          p_date_to: string
          p_department_id: string
          p_exclude_sub_department_id?: string
        }
        Returns: {
          assignment_date: string
          car_ids: string[]
          case_number: string
          department_name: string
          employee_ids: string[]
          from_time: string
          location: string
          sub_department_id: string
          title: string
          to_time: string
        }[]
      }
      list_demo_assignments_with_team: {
        Args: Record<PropertyKey, never>
        Returns: {
          assignment_cars: Json
          assignment_date: string
          car_id: string
          car_ids: string[]
          case_number: string
          created_at: string
          description: string
          from_time: string
          id: string
          location: string
          published: boolean
          responsible_user_id: string
          team: Json
          title: string
          to_time: string
          type: string
          updated_at: string
        }[]
      }
      list_department_absent_user_ids: {
        Args: { _date?: string; _department_id: string }
        Returns: {
          user_id: string
        }[]
      }
      list_employee_loans: {
        Args: { p_include_closed?: boolean }
        Returns: {
          batch_id: string
          can_manage: boolean
          can_respond: boolean
          created_at: string
          decided_by_name: string
          direction: string
          employee_name: string
          ends_on: string
          from_department_id: string
          from_name: string
          from_sub_department_id: string
          id: string
          note: string
          requested_by: string
          requested_by_name: string
          starts_on: string
          status: string
          to_department_id: string
          to_name: string
          to_sub_department_id: string
          user_id: string
        }[]
      }
      list_loan_manageable_units: {
        Args: Record<PropertyKey, never>
        Returns: {
          department_id: string
          name: string
          sub_department_id: string
        }[]
      }
      list_loanable_employees: {
        Args: { p_department_id: string; p_sub_department_id?: string }
        Returns: {
          id: string
          job_title: string
          name: string
          sub_department_id: string
          sub_department_name: string
        }[]
      }
      list_screen_display_absences: {
        Args: { p_date: string; p_department_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      list_screen_display_absences_by_token: {
        Args: { p_date: string; p_department_id: string; p_token: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      list_screen_display_assignments: {
        Args: {
          p_date?: string
          p_department_id: string
          p_sub_department_id?: string
        }
        Returns: {
          assignment_date: string
          car_id: string
          car_ids: string[]
          cars: Json
          case_number: string
          created_at: string
          description: string
          from_time: string
          id: string
          location: string
          published: boolean
          responsible_user: Json
          responsible_user_id: string
          team: Json
          title: string
          to_time: string
          type: Database["public"]["Enums"]["assignment_type"]
          updated_at: string
        }[]
      }
      list_screen_display_assignments_by_token: {
        Args: {
          p_date?: string
          p_department_id: string
          p_sub_department_id?: string
          p_token: string
        }
        Returns: {
          assignment_date: string
          car_id: string
          car_ids: string[]
          cars: Json
          case_number: string
          created_at: string
          description: string
          from_time: string
          id: string
          location: string
          published: boolean
          responsible_user: Json
          responsible_user_id: string
          team: Json
          title: string
          to_time: string
          type: Database["public"]["Enums"]["assignment_type"]
          updated_at: string
        }[]
      }
      list_screen_display_sub_departments: {
        Args: { p_department_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      list_screen_display_sub_departments_by_token: {
        Args: { p_department_id: string; p_token: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      loan_activate: { Args: { _loan_id: string }; Returns: undefined }
      loan_close: {
        Args: { _by: string; _loan_id: string; _status: string }
        Returns: undefined
      }
      loan_i_manage: { Args: { _dept: string; _sub: string }; Returns: boolean }
      loan_is_member: {
        Args: { _dept: string; _sub: string; _uid: string }
        Returns: boolean
      }
      loan_manages_unit: {
        Args: { _dept: string; _sub: string; _uid: string }
        Returns: boolean
      }
      loan_notify_unit: {
        Args: {
          _dept: string
          _except: string
          _message: string
          _sub: string
          _title: string
        }
        Returns: undefined
      }
      loan_notify_user: {
        Args: { _message: string; _title: string; _uid: string }
        Returns: undefined
      }
      loan_today: { Args: Record<PropertyKey, never>; Returns: string }
      loan_unit_name: { Args: { _dept: string; _sub: string }; Returns: string }
      log_data_access_attempt: {
        Args: {
          access_type: string
          record_id?: string
          success?: boolean
          table_name: string
        }
        Returns: undefined
      }
      log_data_fetch_error_safe: {
        Args: {
          error_message: string
          operation_type: string
          retry_count?: number
          user_id_param?: string
        }
        Returns: undefined
      }
      log_profile_access_attempt: {
        Args: { access_type: string; profile_id: string }
        Returns: undefined
      }
      log_realtime_change_throttled: {
        Args: { operation: string; record_id: string; table_name: string }
        Returns: undefined
      }
      log_security_event: {
        Args: {
          event_details?: Json
          event_message: string
          event_type: string
        }
        Returns: undefined
      }
      log_security_event_optimized: {
        Args: {
          event_details?: Json
          event_message: string
          event_type: string
          severity?: string
        }
        Returns: undefined
      }
      log_security_event_safe: {
        Args: {
          event_details?: Json
          event_message: string
          event_type: string
          severity?: string
        }
        Returns: undefined
      }
      log_vacation_security_event: {
        Args: { details?: Json; event_type: string; vacation_id: string }
        Returns: undefined
      }
      mask_email: { Args: { p_email: string }; Returns: string }
      mask_phone: { Args: { p_phone: string }; Returns: string }
      notify_admins_of_pending_user: {
        Args: { _email: string; _name: string }
        Returns: undefined
      }
      p360_account_ok: { Args: { p_uid: string }; Returns: boolean }
      p360_bump_view: { Args: { p_tour: string }; Returns: undefined }
      p360_can_edit: { Args: Record<PropertyKey, never>; Returns: boolean }
      p360_find_roles: { Args: Record<PropertyKey, never>; Returns: string }
      p360_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      p360_is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      p360_join: { Args: { p_name?: string }; Returns: string }
      p360_lock: {
        Args: { p_holder: string; p_tour: string; p_ttl_ms: number }
        Returns: Json
      }
      p360_rank: { Args: { r: string }; Returns: number }
      p360_role: { Args: Record<PropertyKey, never>; Returns: string }
      p360_role_map_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          role: string
          site_role: string
          users: number
        }[]
      }
      p360_set_role_map: {
        Args: { p_role: string; p_site_role: string }
        Returns: undefined
      }
      p360_set_staff_role: {
        Args: { p_role: string; p_user: string }
        Returns: undefined
      }
      p360_site_roles: {
        Args: Record<PropertyKey, never>
        Returns: {
          site_role: string
          user_id: string
        }[]
      }
      p360_staff_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          effective: string
          email: string
          name: string
          role: string
          site_level: string
          site_roles: string
          user_id: string
        }[]
      }
      perform_database_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      process_employee_loans: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      recalc_broadcast_stats: {
        Args: { p_campaign_id: string }
        Returns: undefined
      }
      refresh_materialized_views: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reset_demo_data: { Args: Record<PropertyKey, never>; Returns: Json }
      respond_employee_loans: {
        Args: { p_accept: boolean; p_loan_ids: string[] }
        Returns: number
      }
      run_automated_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      run_logs_rls_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      sanitize_text_input: {
        Args: { input_text: string; max_length?: number }
        Returns: string
      }
      schedule_maintenance_tasks: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      screen_display_token_ok: {
        Args: { p_department_id: string; p_token: string }
        Returns: boolean
      }
      search_assignments: {
        Args: { dept_id: string; query: string }
        Returns: {
          assignment_date: string
          attachment_files: Json | null
          car_id: string | null
          car_ids: string[] | null
          case_number: string | null
          city: string | null
          created_at: string
          department_id: string | null
          description: string | null
          from_time: string
          group_id: string | null
          id: string
          is_demo: boolean
          lat: number | null
          lng: number | null
          location: string
          onedrive_folder_id: string | null
          published: boolean | null
          responsible_user_id: string | null
          route_distance_km: number | null
          route_duration_min: number | null
          sub_department_id: string | null
          title: string
          to_time: string
          type: Database["public"]["Enums"]["assignment_type"] | null
          updated_at: string
          zip_code: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "assignments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      security_health_check: { Args: Record<PropertyKey, never>; Returns: Json }
      send_assignment_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      swap_duty_employees: {
        Args: {
          p_duty1_id: string
          p_duty2_id: string
          p_employee1_id: string
          p_employee2_id: string
        }
        Returns: undefined
      }
      sync_user_roles_to_jwt: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      test_query_performance: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      update_assignment_series: {
        Args: { p_employee_ids: string[]; p_fields: Json; p_group_id: string }
        Returns: number
      }
      update_car_note: {
        Args: { _car_id: string; _note: string }
        Returns: undefined
      }
      user_has_role: {
        Args: { check_role: Database["public"]["Enums"]["user_role"] }
        Returns: boolean
      }
      validate_data_integrity: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      validate_database_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      validate_email_format_enhanced: {
        Args: { email: string }
        Returns: boolean
      }
      validate_input_security: {
        Args: { input_text: string; input_type: string; max_length?: number }
        Returns: boolean
      }
      verify_complete_fix: { Args: Record<PropertyKey, never>; Returns: Json }
      verify_data_access_fix: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      verify_policy_fix: { Args: Record<PropertyKey, never>; Returns: Json }
      verify_role_assignments: {
        Args: Record<PropertyKey, never>
        Returns: {
          assigned_role: Database["public"]["Enums"]["user_role"]
          is_current_user: boolean
          user_email: string
          user_name: string
        }[]
      }
    }
    Enums: {
      assignment_type: "waterDamage" | "fireDamage" | "mold" | "other"
      duty_type: "skadeleder_vagt" | "kørevagt"
      employee_status: "active" | "inactive" | "on_leave" | "terminated"
      user_role:
        | "administrator"
        | "skadeleder"
        | "servicemedarbejder"
        | "vikar"
        | "super_admin"
        | "fugttekniker"
      vacation_status: "pending" | "approved" | "rejected"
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
    Enums: {
      assignment_type: ["waterDamage", "fireDamage", "mold", "other"],
      duty_type: ["skadeleder_vagt", "kørevagt"],
      employee_status: ["active", "inactive", "on_leave", "terminated"],
      user_role: [
        "administrator",
        "skadeleder",
        "servicemedarbejder",
        "vikar",
        "super_admin",
        "fugttekniker",
      ],
      vacation_status: ["pending", "approved", "rejected"],
    },
  },
} as const
