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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      advisors: {
        Row: {
          calendly_link: string | null
          created_at: string | null
          email: string | null
          fireberry_user_id: string | null
          full_name: string
          google_calendar_email: string | null
          id: string
          is_active: boolean | null
          max_daily_zooms: number | null
          notes: string | null
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          calendly_link?: string | null
          created_at?: string | null
          email?: string | null
          fireberry_user_id?: string | null
          full_name: string
          google_calendar_email?: string | null
          id?: string
          is_active?: boolean | null
          max_daily_zooms?: number | null
          notes?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          calendly_link?: string | null
          created_at?: string | null
          email?: string | null
          fireberry_user_id?: string | null
          full_name?: string
          google_calendar_email?: string | null
          id?: string
          is_active?: boolean | null
          max_daily_zooms?: number | null
          notes?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      agent_advisors: {
        Row: {
          advisor_id: string | null
          agent_id: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          priority: number | null
        }
        Insert: {
          advisor_id?: string | null
          agent_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          priority?: number | null
        }
        Update: {
          advisor_id?: string | null
          agent_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          priority?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_advisors_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "advisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_advisors_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          brand_color: string | null
          created_at: string | null
          created_by: string | null
          crm_warming_enabled: boolean
          description: string | null
          display_name: string
          first_touch_delay_minutes: number
          first_touch_template_language: string
          fireberry_product_id: string | null
          first_touch_template_name: string | null
          first_touch_template_variables_template: Json
          icon_url: string | null
          id: string
          is_paused: boolean
          meeting_check_enabled: boolean
          meeting_check_url: string | null
          meeting_duration_minutes: number
          meeting_type_id: string | null
          mooz_product_code: string | null
          name: string
          operator_alert_phones: string[]
          primary_goal: string | null
          product_info: Json | null
          quiet_hours_end_il: number | null
          quiet_hours_start_il: number | null
          source_funnels: string[] | null
          status: Database["public"]["Enums"]["agent_status_enum"] | null
          updated_at: string | null
          warming_context_days: number
          warming_daily_cap: number
          warming_min_gap_seconds: number
          warming_template_language: string
          warming_template_name: string | null
          whatsapp_number: string | null
          whatsapp_phone_number_id: string | null
          whatsapp_provider: string | null
        }
        Insert: {
          brand_color?: string | null
          created_at?: string | null
          created_by?: string | null
          crm_warming_enabled?: boolean
          description?: string | null
          display_name: string
          first_touch_delay_minutes?: number
          first_touch_template_language?: string
          fireberry_product_id?: string | null
          first_touch_template_name?: string | null
          first_touch_template_variables_template?: Json
          icon_url?: string | null
          id?: string
          is_paused?: boolean
          meeting_check_enabled?: boolean
          meeting_check_url?: string | null
          meeting_duration_minutes?: number
          meeting_type_id?: string | null
          mooz_product_code?: string | null
          name: string
          operator_alert_phones?: string[]
          primary_goal?: string | null
          product_info?: Json | null
          quiet_hours_end_il?: number | null
          quiet_hours_start_il?: number | null
          source_funnels?: string[] | null
          status?: Database["public"]["Enums"]["agent_status_enum"] | null
          updated_at?: string | null
          warming_context_days?: number
          warming_daily_cap?: number
          warming_min_gap_seconds?: number
          warming_template_language?: string
          warming_template_name?: string | null
          whatsapp_number?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_provider?: string | null
        }
        Update: {
          brand_color?: string | null
          created_at?: string | null
          created_by?: string | null
          crm_warming_enabled?: boolean
          description?: string | null
          display_name?: string
          first_touch_delay_minutes?: number
          first_touch_template_language?: string
          fireberry_product_id?: string | null
          first_touch_template_name?: string | null
          first_touch_template_variables_template?: Json
          icon_url?: string | null
          id?: string
          is_paused?: boolean
          meeting_check_enabled?: boolean
          meeting_check_url?: string | null
          meeting_duration_minutes?: number
          meeting_type_id?: string | null
          mooz_product_code?: string | null
          name?: string
          operator_alert_phones?: string[]
          primary_goal?: string | null
          product_info?: Json | null
          quiet_hours_end_il?: number | null
          quiet_hours_start_il?: number | null
          source_funnels?: string[] | null
          status?: Database["public"]["Enums"]["agent_status_enum"] | null
          updated_at?: string | null
          warming_context_days?: number
          warming_daily_cap?: number
          warming_min_gap_seconds?: number
          warming_template_language?: string
          warming_template_name?: string | null
          whatsapp_number?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_provider?: string | null
        }
        Relationships: []
      }
      ai_outages: {
        Row: {
          affected_conversations: number | null
          error_message: string | null
          id: string
          provider: string | null
          resolved_at: string | null
          started_at: string | null
        }
        Insert: {
          affected_conversations?: number | null
          error_message?: string | null
          id?: string
          provider?: string | null
          resolved_at?: string | null
          started_at?: string | null
        }
        Update: {
          affected_conversations?: number | null
          error_message?: string | null
          id?: string
          provider?: string | null
          resolved_at?: string | null
          started_at?: string | null
        }
        Relationships: []
      }
      app_users: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      brain_documents: {
        Row: {
          agent_id: string
          ai_description: string | null
          ai_title: string | null
          description: string | null
          extracted_text: string | null
          extraction_error: string | null
          extraction_status: Database["public"]["Enums"]["brain_extraction_status"]
          file_size_bytes: number | null
          id: string
          is_active: boolean
          page_count: number | null
          shared_across_agents: boolean
          source_kind: string
          storage_path: string | null
          tags: string[]
          title: string
          token_count: number | null
          updated_at: string
          uploaded_at: string
          uploaded_by: string
        }
        Insert: {
          agent_id: string
          ai_description?: string | null
          ai_title?: string | null
          description?: string | null
          extracted_text?: string | null
          extraction_error?: string | null
          extraction_status?: Database["public"]["Enums"]["brain_extraction_status"]
          file_size_bytes?: number | null
          id?: string
          is_active?: boolean
          page_count?: number | null
          shared_across_agents?: boolean
          source_kind: string
          storage_path?: string | null
          tags?: string[]
          title: string
          token_count?: number | null
          updated_at?: string
          uploaded_at?: string
          uploaded_by: string
        }
        Update: {
          agent_id?: string
          ai_description?: string | null
          ai_title?: string | null
          description?: string | null
          extracted_text?: string | null
          extraction_error?: string | null
          extraction_status?: Database["public"]["Enums"]["brain_extraction_status"]
          file_size_bytes?: number | null
          id?: string
          is_active?: boolean
          page_count?: number | null
          shared_across_agents?: boolean
          source_kind?: string
          storage_path?: string | null
          tags?: string[]
          title?: string
          token_count?: number | null
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "brain_documents_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      brain_usage_log: {
        Row: {
          brain_document_ids: string[]
          coach_message_id: string
          created_at: string
          id: string
        }
        Insert: {
          brain_document_ids?: string[]
          coach_message_id: string
          created_at?: string
          id?: string
        }
        Update: {
          brain_document_ids?: string[]
          coach_message_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brain_usage_log_coach_message_id_fkey"
            columns: ["coach_message_id"]
            isOneToOne: false
            referencedRelation: "coach_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcast_templates: {
        Row: {
          agent_id: string
          body_preview: string | null
          button_actions: Json | null
          created_at: string
          id: string
          is_active: boolean
          label: string
          language: string
          name: string
          reply_instructions: string | null
          variable_count: number
        }
        Insert: {
          agent_id: string
          body_preview?: string | null
          button_actions?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          language?: string
          name: string
          reply_instructions?: string | null
          variable_count?: number
        }
        Update: {
          agent_id?: string
          body_preview?: string | null
          button_actions?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          language?: string
          name?: string
          reply_instructions?: string | null
          variable_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_templates_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcasts: {
        Row: {
          agent_id: string
          created_at: string
          created_by: string | null
          id: string
          include_zoom_leads: boolean
          scheduled_for: string | null
          status: Database["public"]["Enums"]["broadcast_status_enum"]
          suppressed_breakdown: Json
          suppressed_count: number
          template_language: string
          template_name: string
          template_variables: Json
          title: string
          total_recipients: number
          updated_at: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          include_zoom_leads?: boolean
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["broadcast_status_enum"]
          suppressed_breakdown?: Json
          suppressed_count?: number
          template_language?: string
          template_name: string
          template_variables?: Json
          title: string
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          include_zoom_leads?: boolean
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["broadcast_status_enum"]
          suppressed_breakdown?: Json
          suppressed_count?: number
          template_language?: string
          template_name?: string
          template_variables?: Json
          title?: string
          total_recipients?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcasts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "broadcasts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_messages: {
        Row: {
          agent_id: string
          applied_at: string | null
          applied_by: string | null
          applied_prompt_id: string | null
          attachment_url: string | null
          content: string
          created_at: string
          id: string
          proposed_prompt_content: string | null
          referenced_conversation_id: string | null
          role: string
          user_id: string
        }
        Insert: {
          agent_id: string
          applied_at?: string | null
          applied_by?: string | null
          applied_prompt_id?: string | null
          attachment_url?: string | null
          content: string
          created_at?: string
          id?: string
          proposed_prompt_content?: string | null
          referenced_conversation_id?: string | null
          role: string
          user_id: string
        }
        Update: {
          agent_id?: string
          applied_at?: string | null
          applied_by?: string | null
          applied_prompt_id?: string | null
          attachment_url?: string | null
          content?: string
          created_at?: string
          id?: string
          proposed_prompt_content?: string | null
          referenced_conversation_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_messages_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_messages_applied_prompt_id_fkey"
            columns: ["applied_prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_messages_referenced_conversation_id_fkey"
            columns: ["referenced_conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          agent_id: string | null
          agent_lock_taken_at: string | null
          ai_provider_used:
            | Database["public"]["Enums"]["ai_provider_enum"]
            | null
          assigned_advisor_id: string | null
          button_reply_claimed_at: string | null
          button_reply_claimed_key: string | null
          consent_given_at: string | null
          consent_text_version: string | null
          created_at: string | null
          crm_last_warmed_at: string | null
          crm_rep_note: string | null
          crm_status_event_at: string | null
          crm_status_main: number | null
          crm_status_sub: number | null
          crm_warming_reason: string | null
          crm_warming_replied_at: string | null
          crm_warming_status:
            | Database["public"]["Enums"]["crm_warming_status_enum"]
            | null
          current_tag: Database["public"]["Enums"]["tag_enum"] | null
          detected_language: string | null
          estimated_age: number | null
          experiment_variant: string | null
          fb_account_id: string | null
          fb_last_opportunity_at: string | null
          fb_status_main: number | null
          fb_status_main_name: string | null
          fb_status_sub: number | null
          fb_status_sub_name: string | null
          fb_status_synced_at: string | null
          fireberry_lead_id: string | null
          funnel_stage: Database["public"]["Enums"]["funnel_stage_enum"] | null
          id: string
          last_inbound_at: string | null
          last_interaction_at: string | null
          lead_name: string | null
          lead_phone: string
          manual_mode_by: string | null
          manual_mode_since: string | null
          needs_attention: string | null
          needs_attention_alerted_at: string | null
          needs_attention_at: string | null
          primary_objection:
            | Database["public"]["Enums"]["objection_enum"]
            | null
          prompt_version_used: string | null
          qualifies_zoom_basic: boolean | null
          qualifies_zoom_premium: boolean | null
          quality_score: number | null
          re_engaged_at: string | null
          secondary_objections: string[] | null
          source_campaign: string | null
          source_funnel: string | null
          status: Database["public"]["Enums"]["conversation_status_enum"] | null
          tag_subtype: string | null
          updated_at: string | null
          watched_series_stage: number | null
          zoom_booked_by: string | null
          zoom_scheduled_at: string | null
        }
        Insert: {
          agent_id?: string | null
          agent_lock_taken_at?: string | null
          ai_provider_used?:
            | Database["public"]["Enums"]["ai_provider_enum"]
            | null
          assigned_advisor_id?: string | null
          button_reply_claimed_at?: string | null
          button_reply_claimed_key?: string | null
          consent_given_at?: string | null
          consent_text_version?: string | null
          created_at?: string | null
          crm_last_warmed_at?: string | null
          crm_rep_note?: string | null
          crm_status_event_at?: string | null
          crm_status_main?: number | null
          crm_status_sub?: number | null
          crm_warming_reason?: string | null
          crm_warming_replied_at?: string | null
          crm_warming_status?:
            | Database["public"]["Enums"]["crm_warming_status_enum"]
            | null
          current_tag?: Database["public"]["Enums"]["tag_enum"] | null
          detected_language?: string | null
          estimated_age?: number | null
          experiment_variant?: string | null
          fb_account_id?: string | null
          fb_last_opportunity_at?: string | null
          fb_status_main?: number | null
          fb_status_main_name?: string | null
          fb_status_sub?: number | null
          fb_status_sub_name?: string | null
          fb_status_synced_at?: string | null
          fireberry_lead_id?: string | null
          funnel_stage?: Database["public"]["Enums"]["funnel_stage_enum"] | null
          id?: string
          last_inbound_at?: string | null
          last_interaction_at?: string | null
          lead_name?: string | null
          lead_phone: string
          manual_mode_by?: string | null
          manual_mode_since?: string | null
          needs_attention?: string | null
          needs_attention_alerted_at?: string | null
          needs_attention_at?: string | null
          primary_objection?:
            | Database["public"]["Enums"]["objection_enum"]
            | null
          prompt_version_used?: string | null
          qualifies_zoom_basic?: boolean | null
          qualifies_zoom_premium?: boolean | null
          quality_score?: number | null
          re_engaged_at?: string | null
          secondary_objections?: string[] | null
          source_campaign?: string | null
          source_funnel?: string | null
          status?:
            | Database["public"]["Enums"]["conversation_status_enum"]
            | null
          tag_subtype?: string | null
          updated_at?: string | null
          watched_series_stage?: number | null
          zoom_booked_by?: string | null
          zoom_scheduled_at?: string | null
        }
        Update: {
          agent_id?: string | null
          agent_lock_taken_at?: string | null
          ai_provider_used?:
            | Database["public"]["Enums"]["ai_provider_enum"]
            | null
          assigned_advisor_id?: string | null
          button_reply_claimed_at?: string | null
          button_reply_claimed_key?: string | null
          consent_given_at?: string | null
          consent_text_version?: string | null
          created_at?: string | null
          crm_last_warmed_at?: string | null
          crm_rep_note?: string | null
          crm_status_event_at?: string | null
          crm_status_main?: number | null
          crm_status_sub?: number | null
          crm_warming_reason?: string | null
          crm_warming_replied_at?: string | null
          crm_warming_status?:
            | Database["public"]["Enums"]["crm_warming_status_enum"]
            | null
          current_tag?: Database["public"]["Enums"]["tag_enum"] | null
          detected_language?: string | null
          estimated_age?: number | null
          experiment_variant?: string | null
          fb_account_id?: string | null
          fb_last_opportunity_at?: string | null
          fb_status_main?: number | null
          fb_status_main_name?: string | null
          fb_status_sub?: number | null
          fb_status_sub_name?: string | null
          fb_status_synced_at?: string | null
          fireberry_lead_id?: string | null
          funnel_stage?: Database["public"]["Enums"]["funnel_stage_enum"] | null
          id?: string
          last_inbound_at?: string | null
          last_interaction_at?: string | null
          lead_name?: string | null
          lead_phone?: string
          manual_mode_by?: string | null
          manual_mode_since?: string | null
          needs_attention?: string | null
          needs_attention_alerted_at?: string | null
          needs_attention_at?: string | null
          primary_objection?:
            | Database["public"]["Enums"]["objection_enum"]
            | null
          prompt_version_used?: string | null
          qualifies_zoom_basic?: boolean | null
          qualifies_zoom_premium?: boolean | null
          quality_score?: number | null
          re_engaged_at?: string | null
          secondary_objections?: string[] | null
          source_campaign?: string | null
          source_funnel?: string | null
          status?:
            | Database["public"]["Enums"]["conversation_status_enum"]
            | null
          tag_subtype?: string | null
          updated_at?: string | null
          watched_series_stage?: number | null
          zoom_booked_by?: string | null
          zoom_scheduled_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_assigned_advisor_id_fkey"
            columns: ["assigned_advisor_id"]
            isOneToOne: false
            referencedRelation: "advisors"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_status_rules: {
        Row: {
          agent_id: string
          clears_zoom_state: boolean
          cooldown_days: number
          created_at: string
          delay_hours: number
          id: string
          is_active: boolean
          objection_key: string
          release_priority: number
          status_label: string
          status_sub: number
          updated_at: string
          warming_instructions: string
        }
        Insert: {
          agent_id: string
          clears_zoom_state?: boolean
          cooldown_days?: number
          created_at?: string
          delay_hours?: number
          id?: string
          is_active?: boolean
          objection_key: string
          release_priority?: number
          status_label: string
          status_sub: number
          updated_at?: string
          warming_instructions: string
        }
        Update: {
          agent_id?: string
          clears_zoom_state?: boolean
          cooldown_days?: number
          created_at?: string
          delay_hours?: number
          id?: string
          is_active?: boolean
          objection_key?: string
          release_priority?: number
          status_label?: string
          status_sub?: number
          updated_at?: string
          warming_instructions?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_status_rules_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      error_logs: {
        Row: {
          agent_id: string | null
          context: Json
          conversation_id: string | null
          created_at: string
          error_type: string
          id: string
          level: string
          message: string
          source: string
        }
        Insert: {
          agent_id?: string | null
          context?: Json
          conversation_id?: string | null
          created_at?: string
          error_type: string
          id?: string
          level?: string
          message: string
          source: string
        }
        Update: {
          agent_id?: string | null
          context?: Json
          conversation_id?: string | null
          created_at?: string
          error_type?: string
          id?: string
          level?: string
          message?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "error_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "error_logs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      experiments: {
        Row: {
          agent_id: string | null
          description: string | null
          ended_at: string | null
          id: string
          is_active: boolean | null
          name: string
          started_at: string | null
          variants: Json | null
        }
        Insert: {
          agent_id?: string | null
          description?: string | null
          ended_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          started_at?: string | null
          variants?: Json | null
        }
        Update: {
          agent_id?: string | null
          description?: string | null
          ended_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          started_at?: string | null
          variants?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "experiments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      failed_messages: {
        Row: {
          agent_id: string | null
          conversation_id: string | null
          created_at: string
          error_detail: string | null
          error_type: string
          id: string
          last_retry_at: string | null
          payload: Json
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          retry_count: number
          source: string
        }
        Insert: {
          agent_id?: string | null
          conversation_id?: string | null
          created_at?: string
          error_detail?: string | null
          error_type: string
          id?: string
          last_retry_at?: string | null
          payload?: Json
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          retry_count?: number
          source: string
        }
        Update: {
          agent_id?: string | null
          conversation_id?: string | null
          created_at?: string
          error_detail?: string | null
          error_type?: string
          id?: string
          last_retry_at?: string | null
          payload?: Json
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          retry_count?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "failed_messages_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "failed_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      fireberry_sync_state: {
        Row: {
          cursor_ids: string[]
          cursor_modified_on: string | null
          full_sync_done_at: string | null
          last_error: string | null
          last_run_at: string | null
          product_id: string
          updated_at: string
        }
        Insert: {
          cursor_ids?: string[]
          cursor_modified_on?: string | null
          full_sync_done_at?: string | null
          last_error?: string | null
          last_run_at?: string | null
          product_id: string
          updated_at?: string
        }
        Update: {
          cursor_ids?: string[]
          cursor_modified_on?: string | null
          full_sync_done_at?: string | null
          last_error?: string | null
          last_run_at?: string | null
          product_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      instagram_inbox_contacts: {
        Row: {
          account_id: string
          active_channel: string | null
          blotato_conversation_id: string
          callback_consent_at: string | null
          classification: string
          created_at: string
          desired_outcome: string | null
          display_name: string | null
          entry_intent: string | null
          experiment_id: string | null
          fireberry_lead_id: string | null
          fireberry_outcome: string | null
          fireberry_outcome_at: string | null
          fireberry_synced_at: string | null
          followup_count: number
          id: string
          last_inbound_at: string | null
          last_outbound_at: string | null
          lead_route: string | null
          manychat_compared_at: string | null
          manychat_contact_id: string | null
          metadata: Json
          need_summary: string | null
          next_action: string | null
          next_action_at: string | null
          outbound_history_complete: boolean
          owner: string
          paused_reason: string | null
          phone: string | null
          platform: string
          platform_contact_id: string | null
          script_version: string
          stage: string
          updated_at: string
          username: string | null
          variant: string
          web_series_status: string
        }
        Insert: {
          account_id: string
          active_channel?: string | null
          blotato_conversation_id: string
          callback_consent_at?: string | null
          classification?: string
          created_at?: string
          desired_outcome?: string | null
          display_name?: string | null
          entry_intent?: string | null
          experiment_id?: string | null
          fireberry_lead_id?: string | null
          fireberry_outcome?: string | null
          fireberry_outcome_at?: string | null
          fireberry_synced_at?: string | null
          followup_count?: number
          id?: string
          last_inbound_at?: string | null
          last_outbound_at?: string | null
          lead_route?: string | null
          manychat_compared_at?: string | null
          manychat_contact_id?: string | null
          metadata?: Json
          need_summary?: string | null
          next_action?: string | null
          next_action_at?: string | null
          outbound_history_complete?: boolean
          owner?: string
          paused_reason?: string | null
          phone?: string | null
          platform: string
          platform_contact_id?: string | null
          script_version?: string
          stage?: string
          updated_at?: string
          username?: string | null
          variant?: string
          web_series_status?: string
        }
        Update: {
          account_id?: string
          active_channel?: string | null
          blotato_conversation_id?: string
          callback_consent_at?: string | null
          classification?: string
          created_at?: string
          desired_outcome?: string | null
          display_name?: string | null
          entry_intent?: string | null
          experiment_id?: string | null
          fireberry_lead_id?: string | null
          fireberry_outcome?: string | null
          fireberry_outcome_at?: string | null
          fireberry_synced_at?: string | null
          followup_count?: number
          id?: string
          last_inbound_at?: string | null
          last_outbound_at?: string | null
          lead_route?: string | null
          manychat_compared_at?: string | null
          manychat_contact_id?: string | null
          metadata?: Json
          need_summary?: string | null
          next_action?: string | null
          next_action_at?: string | null
          outbound_history_complete?: boolean
          owner?: string
          paused_reason?: string | null
          phone?: string | null
          platform?: string
          platform_contact_id?: string | null
          script_version?: string
          stage?: string
          updated_at?: string
          username?: string | null
          variant?: string
          web_series_status?: string
        }
        Relationships: []
      }
      instagram_inbox_events: {
        Row: {
          actor: string
          contact_id: string
          created_at: string
          event_type: string
          id: number
          payload: Json
        }
        Insert: {
          actor: string
          contact_id: string
          created_at?: string
          event_type: string
          id?: never
          payload?: Json
        }
        Update: {
          actor?: string
          contact_id?: string
          created_at?: string
          event_type?: string
          id?: never
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "instagram_inbox_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "instagram_inbox_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_inbox_experiments: {
        Row: {
          changed_variable: string
          control_version: string
          created_at: string
          decision: string | null
          eligible_count: number
          ended_at: string | null
          entry_intent: string
          hypothesis: string | null
          id: string
          lead_route: string
          minimum_sample: number
          profile_key: string
          result: Json
          rollback_reason: string | null
          started_at: string | null
          status: string
          updated_at: string
          variant: string
        }
        Insert: {
          changed_variable: string
          control_version: string
          created_at?: string
          decision?: string | null
          eligible_count?: number
          ended_at?: string | null
          entry_intent: string
          hypothesis?: string | null
          id?: string
          lead_route: string
          minimum_sample?: number
          profile_key: string
          result?: Json
          rollback_reason?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          variant: string
        }
        Update: {
          changed_variable?: string
          control_version?: string
          created_at?: string
          decision?: string | null
          eligible_count?: number
          ended_at?: string | null
          entry_intent?: string
          hypothesis?: string | null
          id?: string
          lead_route?: string
          minimum_sample?: number
          profile_key?: string
          result?: Json
          rollback_reason?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          variant?: string
        }
        Relationships: []
      }
      instagram_inbox_messages: {
        Row: {
          blotato_message_id: string | null
          contact_id: string
          created_at: string
          direction: string
          id: string
          raw: Json
          sent_at: string
          source: string
          status: string | null
          text: string | null
        }
        Insert: {
          blotato_message_id?: string | null
          contact_id: string
          created_at?: string
          direction: string
          id?: string
          raw?: Json
          sent_at: string
          source: string
          status?: string | null
          text?: string | null
        }
        Update: {
          blotato_message_id?: string | null
          contact_id?: string
          created_at?: string
          direction?: string
          id?: string
          raw?: Json
          sent_at?: string
          source?: string
          status?: string | null
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "instagram_inbox_messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "instagram_inbox_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_inbox_optimization_runs: {
        Row: {
          created_at: string
          decision_summary: string | null
          fireberry_sync: Json
          id: number
          metrics: Json
          period_end: string | null
          period_start: string | null
          run_type: string
        }
        Insert: {
          created_at?: string
          decision_summary?: string | null
          fireberry_sync?: Json
          id?: never
          metrics?: Json
          period_end?: string | null
          period_start?: string | null
          run_type: string
        }
        Update: {
          created_at?: string
          decision_summary?: string | null
          fireberry_sync?: Json
          id?: never
          metrics?: Json
          period_end?: string | null
          period_start?: string | null
          run_type?: string
        }
        Relationships: []
      }
      lead_memory: {
        Row: {
          conversation_id: string
          conversation_summary: string | null
          created_at: string | null
          last_meaningful_moment: string | null
          meeting_consented_at: string | null
          notes_for_advisor: string | null
          promises_made: string[] | null
          q1_age: number | null
          q2_motivation: string | null
          q3_dream_change: string | null
          q4_blocker: string | null
          q5_urgency: string | null
          q6_investment: string | null
          q7_email: string | null
          question_version:
            | Database["public"]["Enums"]["question_version_enum"]
            | null
          red_flags: string[] | null
          updated_at: string | null
        }
        Insert: {
          conversation_id: string
          conversation_summary?: string | null
          created_at?: string | null
          last_meaningful_moment?: string | null
          meeting_consented_at?: string | null
          notes_for_advisor?: string | null
          promises_made?: string[] | null
          q1_age?: number | null
          q2_motivation?: string | null
          q3_dream_change?: string | null
          q4_blocker?: string | null
          q5_urgency?: string | null
          q6_investment?: string | null
          q7_email?: string | null
          question_version?:
            | Database["public"]["Enums"]["question_version_enum"]
            | null
          red_flags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          conversation_id?: string
          conversation_summary?: string | null
          created_at?: string | null
          last_meaningful_moment?: string | null
          meeting_consented_at?: string | null
          notes_for_advisor?: string | null
          promises_made?: string[] | null
          q1_age?: number | null
          q2_motivation?: string | null
          q3_dream_change?: string | null
          q4_blocker?: string | null
          q5_urgency?: string | null
          q6_investment?: string | null
          q7_email?: string | null
          question_version?:
            | Database["public"]["Enums"]["question_version_enum"]
            | null
          red_flags?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_memory_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: true
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          ai_processing_time_ms: number | null
          content: string | null
          conversation_id: string | null
          cost_usd: number | null
          direction: Database["public"]["Enums"]["message_direction_enum"]
          id: string
          langfuse_trace_id: string | null
          message_type: Database["public"]["Enums"]["message_type_enum"] | null
          meta_message_id: string | null
          prompt_version_id: string | null
          raw_media_url: string | null
          timestamp: string | null
          tokens_input: number | null
          tokens_output: number | null
          tokens_used: number | null
        }
        Insert: {
          ai_processing_time_ms?: number | null
          content?: string | null
          conversation_id?: string | null
          cost_usd?: number | null
          direction: Database["public"]["Enums"]["message_direction_enum"]
          id?: string
          langfuse_trace_id?: string | null
          message_type?: Database["public"]["Enums"]["message_type_enum"] | null
          meta_message_id?: string | null
          prompt_version_id?: string | null
          raw_media_url?: string | null
          timestamp?: string | null
          tokens_input?: number | null
          tokens_output?: number | null
          tokens_used?: number | null
        }
        Update: {
          ai_processing_time_ms?: number | null
          content?: string | null
          conversation_id?: string | null
          cost_usd?: number | null
          direction?: Database["public"]["Enums"]["message_direction_enum"]
          id?: string
          langfuse_trace_id?: string | null
          message_type?: Database["public"]["Enums"]["message_type_enum"] | null
          meta_message_id?: string | null
          prompt_version_id?: string | null
          raw_media_url?: string | null
          timestamp?: string | null
          tokens_input?: number | null
          tokens_output?: number | null
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      mooz_webhook_events: {
        Row: {
          event: string
          id: number
          idempotency_key: string
          mooz_booking_id: string
          received_at: string
        }
        Insert: {
          event: string
          id?: number
          idempotency_key: string
          mooz_booking_id: string
          received_at?: string
        }
        Update: {
          event?: string
          id?: number
          idempotency_key?: string
          mooz_booking_id?: string
          received_at?: string
        }
        Relationships: []
      }
      opt_outs: {
        Row: {
          id: string
          lead_phone: string
          opted_out_at: string | null
          reason: string | null
        }
        Insert: {
          id?: string
          lead_phone: string
          opted_out_at?: string | null
          reason?: string | null
        }
        Update: {
          id?: string
          lead_phone?: string
          opted_out_at?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      prompts: {
        Row: {
          agent_id: string | null
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          notes: string | null
          prompt_type: string
          version: string
        }
        Insert: {
          agent_id?: string | null
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          prompt_type: string
          version: string
        }
        Update: {
          agent_id?: string | null
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          prompt_type?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_messages: {
        Row: {
          agent_id: string
          attempts: number
          broadcast_id: string | null
          claimed_at: string | null
          conversation_id: string | null
          created_at: string
          delivered_at: string | null
          id: string
          kind: string
          last_error: string | null
          lead_name: string | null
          lead_phone: string
          meta_error_code: number | null
          meta_failed_at: string | null
          meta_message_id: string | null
          read_at: string | null
          scheduled_for: string
          sent_at: string | null
          source_campaign: string | null
          source_funnel: string | null
          status: Database["public"]["Enums"]["scheduled_message_status"]
          template_language: string
          template_name: string
          template_variables: Json
          updated_at: string
        }
        Insert: {
          agent_id: string
          attempts?: number
          broadcast_id?: string | null
          claimed_at?: string | null
          conversation_id?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          lead_name?: string | null
          lead_phone: string
          meta_error_code?: number | null
          meta_failed_at?: string | null
          meta_message_id?: string | null
          read_at?: string | null
          scheduled_for: string
          sent_at?: string | null
          source_campaign?: string | null
          source_funnel?: string | null
          status?: Database["public"]["Enums"]["scheduled_message_status"]
          template_language?: string
          template_name: string
          template_variables?: Json
          updated_at?: string
        }
        Update: {
          agent_id?: string
          attempts?: number
          broadcast_id?: string | null
          claimed_at?: string | null
          conversation_id?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          lead_name?: string | null
          lead_phone?: string
          meta_error_code?: number | null
          meta_failed_at?: string | null
          meta_message_id?: string | null
          read_at?: string | null
          scheduled_for?: string
          sent_at?: string | null
          source_campaign?: string | null
          source_funnel?: string | null
          status?: Database["public"]["Enums"]["scheduled_message_status"]
          template_language?: string
          template_name?: string
          template_variables?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_messages_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_messages_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "broadcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_fireberry_statuses: {
        Args: { p_agent_id: string; p_rows: Json }
        Returns: number
      }
      broadcast_status_counts: {
        Args: {
          p_agent_id: string
          p_registered_before?: string | null
          p_registered_from?: string | null
        }
        Returns: {
          code: number | null
          kind: string
          leads: number
          name: string | null
        }[]
      }
      claim_scheduled_messages: {
        Args: { p_claim_grace_seconds?: number; p_limit: number; p_now: string }
        Returns: {
          agent_id: string
          agent_is_paused: boolean
          agent_quiet_hours_end_il: number
          agent_quiet_hours_start_il: number
          attempts: number
          conversation_current_tag: string
          conversation_id: string
          conversation_status: string
          id: string
          lead_name: string
          lead_phone: string
          template_language: string
          template_name: string
          template_variables: Json
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      reconcile_stage8a_historical_receipt_due: {
        Args: {
          p_candidate_key: string
          p_due_action_id: string
          p_receipt_id: string
        }
        Returns: string
      }
      template_funnel: {
        Args: {
          p_agent_id: string
          p_broadcast_id?: string
          p_from?: string
          p_to?: string
        }
        Returns: {
          agent_zoom: number
          agent_zoom_per_answered_pct: number
          agent_zoom_per_sent_pct: number
          answered: number
          answered_rate_pct: number
          consent_handoff: number
          delivered: number
          delivered_rate_pct: number
          failed: number
          legacy_zoom: number
          read: number
          read_rate_pct: number
          refused: number
          refused_marketing_limit: number
          refused_rate_pct: number
          self_zoom: number
          sent: number
          template_name: string
        }[]
      }
    }
    Enums: {
      agent_status_enum: "active" | "paused" | "archived"
      ai_provider_enum: "claude" | "gpt" | "pending" | "manual"
      app_role: "admin" | "user"
      brain_extraction_status: "pending" | "ready" | "failed"
      broadcast_status_enum:
        | "draft"
        | "queued"
        | "sending"
        | "completed"
        | "cancelled"
      conversation_status_enum: "active" | "paused" | "completed" | "opted_out"
      crm_warming_status_enum:
        | "warming"
        | "warming_stopped"
        | "warming_converted"
      funnel_stage_enum: "cold" | "mid" | "done"
      message_direction_enum: "inbound" | "outbound"
      message_type_enum:
        | "text"
        | "audio"
        | "image"
        | "sticker"
        | "video"
        | "document"
      objection_enum:
        | "action"
        | "trust"
        | "belonging"
        | "timing"
        | "money"
        | "analytical"
        | "negative"
        | "unknown"
      question_version_enum: "A" | "B" | "C"
      scheduled_message_status: "pending" | "sent" | "failed" | "cancelled"
      tag_enum:
        | "not_hotlist"
        | "hotlist"
        | "hotlist_plus"
        | "questionnaire"
        | "zoom_scheduled"
        | "ghosted"
        | "opted_out"
        | "requires_human"
        | "underage"
        | "block_risk"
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
    Enums: {
      agent_status_enum: ["active", "paused", "archived"],
      ai_provider_enum: ["claude", "gpt", "pending", "manual"],
      app_role: ["admin", "user"],
      brain_extraction_status: ["pending", "ready", "failed"],
      broadcast_status_enum: [
        "draft",
        "queued",
        "sending",
        "completed",
        "cancelled",
      ],
      conversation_status_enum: ["active", "paused", "completed", "opted_out"],
      crm_warming_status_enum: [
        "warming",
        "warming_stopped",
        "warming_converted",
      ],
      funnel_stage_enum: ["cold", "mid", "done"],
      message_direction_enum: ["inbound", "outbound"],
      message_type_enum: [
        "text",
        "audio",
        "image",
        "sticker",
        "video",
        "document",
      ],
      objection_enum: [
        "action",
        "trust",
        "belonging",
        "timing",
        "money",
        "analytical",
        "negative",
        "unknown",
      ],
      question_version_enum: ["A", "B", "C"],
      scheduled_message_status: ["pending", "sent", "failed", "cancelled"],
      tag_enum: [
        "not_hotlist",
        "hotlist",
        "hotlist_plus",
        "questionnaire",
        "zoom_scheduled",
        "ghosted",
        "opted_out",
        "requires_human",
        "underage",
        "block_risk",
      ],
    },
  },
} as const
