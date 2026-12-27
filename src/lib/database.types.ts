// Gerado a partir do schema do Supabase (supabase gen types typescript).
// Regenerar após cada migração: npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type InviteRow = {
  created_at: string;
  expires_at: string;
  id: string;
  label: string | null;
  personal_id: string;
  revoked_at: string | null;
  token: string;
  used_at: string | null;
  used_by: string | null;
};

type TransferRow = {
  created_at: string;
  from_personal_id: string;
  id: string;
  kind: Database["public"]["Enums"]["transfer_kind"];
  responded_at: string | null;
  status: Database["public"]["Enums"]["transfer_status"];
  student_id: string;
  to_personal_id: string;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "14.18" };
  public: {
    Tables: {
      equipment: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          image_credit: string | null;
          image_path: string | null;
          image_updated_at: string | null;
          image_updated_by: string | null;
          image_url: string | null;
          intensity_unit: "velocidade" | "nivel" | null;
          is_bodyweight: boolean;
          is_default: boolean;
          locked: boolean;
          muscle_group: Database["public"]["Enums"]["muscle_group"];
          name: string;
          updated_at: string;
        };
        Insert: {
          // Exercício do catálogo padrão (só o admin, pelo service role) não tem dono.
          created_by: string | null;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          intensity_unit?: "velocidade" | "nivel" | null;
          is_bodyweight?: boolean;
          muscle_group: Database["public"]["Enums"]["muscle_group"];
          name: string;
          // Só pelo admin (service role):
          is_default?: boolean;
        };
        Update: {
          description?: string | null;
          image_path?: string | null;
          intensity_unit?: "velocidade" | "nivel" | null;
          is_bodyweight?: boolean;
          muscle_group?: Database["public"]["Enums"]["muscle_group"];
          name?: string;
          // Só pelo admin (service role):
          locked?: boolean;
          image_credit?: string | null;
          image_updated_by?: string | null;
          image_updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "equipment_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      invites: {
        Row: InviteRow;
        Insert: Partial<InviteRow> & { expires_at: string; personal_id: string };
        Update: Partial<InviteRow>;
        Relationships: [
          {
            foreignKeyName: "invites_personal_id_fkey";
            columns: ["personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invites_used_by_fkey";
            columns: ["used_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          created_at: string;
        };
        Insert: { user_id: string; endpoint: string; p256dh: string; auth: string; user_agent?: string | null };
        Update: never;
        Relationships: [];
      };
      notifications: {
        Row: {
          pushed_at: string | null;
          body: string | null;
          created_at: string;
          id: string;
          link: string | null;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link?: string | null;
          read_at?: string | null;
          title: string;
          user_id: string;
        };
        Update: { read_at?: string | null; pushed_at?: string | null };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_students: {
        Row: {
          archived_at: string | null;
          created_at: string;
          ended_at: string | null;
          id: string;
          personal_id: string;
          role: Database["public"]["Enums"]["link_role"];
          status: Database["public"]["Enums"]["link_status"];
          student_id: string;
        };
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          personal_id: string;
          role: Database["public"]["Enums"]["link_role"];
          status?: Database["public"]["Enums"]["link_status"];
          student_id: string;
        };
        Update: { archived_at?: string | null };
        Relationships: [
          {
            foreignKeyName: "personal_students_personal_id_fkey";
            columns: ["personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personal_students_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          birth_date: string | null;
          catalog_blocked: boolean;
          created_at: string;
          directory_listed: boolean;
          email: string;
          full_name: string;
          id: string;
          /** Logo do Personal (bucket avatars). Ausente antes da migração de marca. */
          logo_path?: string | null;
          phone: string | null;
          role: Database["public"]["Enums"]["user_role"];
          /** Cidades de atendimento do Personal (códigos IBGE do RS). */
          service_cities?: number[];
          terms_accepted_at: string | null;
          updated_at: string;
        };
        Insert: {
          birth_date?: string | null;
          email: string;
          full_name: string;
          id: string;
          phone?: string | null;
          role: Database["public"]["Enums"]["user_role"];
          terms_accepted_at?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          directory_listed?: boolean;
          birth_date?: string | null;
          full_name?: string;
          phone?: string | null;
          logo_path?: string | null;
          service_cities?: number[];
          // Só pelo admin (service role):
          catalog_blocked?: boolean;
          email?: string;
        };
        Relationships: Rel[];
      };
      student_transfers: {
        Row: TransferRow;
        Insert: Partial<TransferRow> & {
          from_personal_id: string;
          kind: Database["public"]["Enums"]["transfer_kind"];
          student_id: string;
          to_personal_id: string;
        };
        Update: Partial<TransferRow>;
        Relationships: [
          {
            foreignKeyName: "student_transfers_from_personal_id_fkey";
            columns: ["from_personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_transfers_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_transfers_to_personal_id_fkey";
            columns: ["to_personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_plans: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          goal: string | null;
          id: string;
          is_template: boolean;
          name: string;
          notes: string | null;
          student_id: string | null;
          updated_at: string;
          valid_until: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "workout_plans_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_plans_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_plan_items: {
        Row: {
          equipment_id: string;
          id: string;
          notes: string | null;
          plan_id: string;
          position: number;
          reps_max: number | null;
          reps_min: number | null;
          rest_seconds: number;
          sets: number;
          suggested_load: number | null;
          /** Substituto indicado pelo Personal ("aparelho ocupado"). */
          substitute_equipment_id?: string | null;
          technique: "biset" | "triset" | "dropset" | "restpause" | "piramide" | "cluster" | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "workout_plan_items_equipment_id_fkey";
            columns: ["equipment_id"];
            isOneToOne: false;
            referencedRelation: "equipment";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_plan_items_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "workout_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sessions: {
        Row: {
          client_id: string;
          created_at: string;
          duration_seconds: number;
          finished_at: string;
          id: string;
          kind: Database["public"]["Enums"]["session_kind"];
          logged_by: string | null;
          notes: string | null;
          plan_id: string | null;
          plan_name: string | null;
          started_at: string;
          student_id: string;
          effort: number | null;
          pain: boolean;
          feedback: string | null;
          rated_at: string | null;
          /** Treino importado de outro app (Health Connect). */
          imported_from?: "health_connect" | null;
          source_app?: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "workout_sessions_logged_by_fkey";
            columns: ["logged_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sessions_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "workout_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sessions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_session_energy: {
        Row: {
          /** Calorias ativas estimadas (inteiro), calculadas pelo banco ao salvar o treino. */
          kcal: number;
          /** Versão da conta usada (para recalcular um dia, se preciso). */
          formula: number;
          computed_at: string;
          session_id: string;
          student_id: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "workout_session_energy_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: true;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_session_energy_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      session_sets: {
        Row: {
          distance_km: number | null;
          done: boolean;
          duration_min: number | null;
          equipment_id: string;
          exercise_order: number;
          id: string;
          incline_pct: number | null;
          is_pr: boolean;
          level: number | null;
          load_kg: number;
          /** Exercício da ficha que esta série substituiu (aparelho ocupado). */
          replaced_equipment_id?: string | null;
          reps: number;
          session_id: string;
          set_number: number;
          speed_kmh: number | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "session_sets_equipment_id_fkey";
            columns: ["equipment_id"];
            isOneToOne: false;
            referencedRelation: "equipment";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_sets_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      // Só pelo servidor (service role): o app lê conquistas por my_achievements().
      achievements: {
        Row: {
          audience: "aluno" | "personal";
          category: string;
          code: string;
          description: string;
          emoji: string;
          hidden: boolean;
          metric: string;
          sort: number;
          threshold: number;
          tier: "bronze" | "prata" | "ouro" | "platina";
          title: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      student_achievements: {
        Row: { code: string; student_id: string; unlocked_at: string };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "student_achievements_code_fkey";
            columns: ["code"];
            isOneToOne: false;
            referencedRelation: "achievements";
            referencedColumns: ["code"];
          },
        ];
      };
      health_forms: {
        Row: {
          activity_level: string | null;
          clearance_path: string | null;
          conditions: string[];
          created_at: string;
          experience: string | null;
          goals: string[];
          injury_regions: string[];
          medications: string[];
          mobility_regions: string[];
          muscle_pain: string[];
          notes: string | null;
          pain_regions: string[];
          parq_yes: string[];
          sleep: string | null;
          smoker: boolean | null;
          student_id: string;
          surgeries: string[];
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      pix_settings: {
        Row: {
          city: string;
          holder_name: string;
          key_type: "cpf" | "cnpj" | "email" | "telefone" | "aleatoria";
          payment_link: string | null;
          personal_id: string;
          pix_key: string;
          updated_at: string;
        };
        Insert: {
          city: string;
          holder_name: string;
          key_type: "cpf" | "cnpj" | "email" | "telefone" | "aleatoria";
          payment_link?: string | null;
          personal_id?: string;
          pix_key: string;
          updated_at?: string;
        };
        Update: {
          city?: string;
          holder_name?: string;
          key_type?: "cpf" | "cnpj" | "email" | "telefone" | "aleatoria";
          payment_link?: string | null;
          pix_key?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_tokens: {
        Row: {
          created_at: string;
          id: string;
          label: string;
          last_exported: number | null;
          last_imported: number | null;
          last_sync_at: string | null;
          token_hash: string;
          user_id: string;
        };
        Insert: { token_hash: string; label?: string; user_id?: string };
        Update: { last_sync_at?: string | null; last_imported?: number | null; last_exported?: number | null };
        Relationships: [];
      };
      watch_pairings: {
        Row: {
          code: string;
          secret_hash: string;
          user_id: string | null;
          access_token: string | null;
          refresh_token: string | null;
          created_at: string;
          expires_at: string;
        };
        Insert: { code: string; secret_hash: string; user_id?: string | null; access_token?: string | null; refresh_token?: string | null; expires_at?: string };
        Update: { user_id?: string | null; access_token?: string | null; refresh_token?: string | null };
        Relationships: [];
      };
      exercise_media: {
        Row: {
          created_at: string;
          created_by: string | null;
          credit: string | null;
          equipment_id: string;
          error: string | null;
          id: string;
          kind: "gif" | "video";
          operation: string | null;
          path: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          source: "banco_publico" | "ia" | "importado";
          status: "gerando" | "rascunho" | "aprovado" | "rejeitado" | "erro";
        };
        Insert: {
          created_by?: string | null;
          credit?: string | null;
          equipment_id: string;
          error?: string | null;
          kind: "gif" | "video";
          operation?: string | null;
          path?: string | null;
          source: "banco_publico" | "ia" | "importado";
          status?: "gerando" | "rascunho" | "aprovado" | "rejeitado" | "erro";
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Update: {
          error?: string | null;
          operation?: string | null;
          path?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: "gerando" | "rascunho" | "aprovado" | "rejeitado" | "erro";
        };
        Relationships: [
          {
            foreignKeyName: "exercise_media_equipment_id_fkey";
            columns: ["equipment_id"];
            isOneToOne: false;
            referencedRelation: "equipment";
            referencedColumns: ["id"];
          },
        ];
      };
      exercise_requests: {
        Row: {
          created_at: string;
          equipment_id: string | null;
          id: string;
          name: string;
          name_key: string;
          note: string | null;
          requested_by: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: "aberto" | "adicionado" | "descartado";
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      session_comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          session_id: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "session_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cardio_goals: {
        Row: {
          kind: "minutos" | "distancia" | "intenso";
          min_level: number | null;
          min_speed_kmh: number | null;
          set_by: string | null;
          student_id: string;
          target: number;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      onboarding_emails: {
        Row: { user_id: string; kind: string; sent_at: string };
        Insert: { user_id: string; kind: string; sent_at?: string };
        Update: { sent_at?: string };
        Relationships: [];
      };
      weekly_reports: {
        Row: {
          ai_used: boolean;
          content: Json;
          created_at: string;
          emailed_at: string | null;
          id: string;
          personal_id: string;
          preferred_source: string | null;
          updated_at: string;
          week_start: string;
        };
        Insert: {
          ai_used?: boolean;
          content: Json;
          emailed_at?: string | null;
          personal_id: string;
          updated_at?: string;
          week_start: string;
        };
        Update: { ai_used?: boolean; content?: Json; emailed_at?: string | null; preferred_source?: string | null; updated_at?: string };
        Relationships: [];
      };
      student_settings: {
        Row: {
          student_id: string;
          updated_at: string;
          weigh_in_frequency: Database["public"]["Enums"]["weigh_in_frequency"];
          weight_visible_to_personal: boolean;
          weekly_goal: number | null;
          personal_edits_plans: boolean;
          training_reminders: boolean;
        };
        Insert: {
          student_id: string;
          weigh_in_frequency?: Database["public"]["Enums"]["weigh_in_frequency"];
          weight_visible_to_personal?: boolean;
          weekly_goal?: number | null;
          personal_edits_plans?: boolean;
          training_reminders?: boolean;
        };
        Update: {
          weigh_in_frequency?: Database["public"]["Enums"]["weigh_in_frequency"];
          weight_visible_to_personal?: boolean;
          weekly_goal?: number | null;
          personal_edits_plans?: boolean;
          training_reminders?: boolean;
        };
        Relationships: [];
      };
      starter_workouts: {
        Row: { id: string; level: "iniciante" | "intermediario" | "avancado"; position: number; name: string; goal: string | null; notes: string | null };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      starter_workout_items: {
        Row: {
          id: string;
          starter_id: string;
          position: number;
          equipment_id: string;
          sets: number;
          reps_min: number | null;
          reps_max: number | null;
          rest_seconds: number;
          notes: string | null;
          technique: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          { foreignKeyName: "starter_workout_items_starter_id_fkey"; columns: ["starter_id"]; isOneToOne: false; referencedRelation: "starter_workouts"; referencedColumns: ["id"] },
          { foreignKeyName: "starter_workout_items_equipment_id_fkey"; columns: ["equipment_id"]; isOneToOne: false; referencedRelation: "equipment"; referencedColumns: ["id"] },
        ];
      };
      water_settings: {
        Row: { user_id: string; daily_ml: number; reminders: boolean; updated_at: string };
        Insert: { user_id: string; daily_ml: number; reminders?: boolean; updated_at?: string };
        Update: { daily_ml?: number; reminders?: boolean; updated_at?: string };
        Relationships: [];
      };
      water_logs: {
        Row: { id: string; user_id: string; ml: number; logged_at: string };
        Insert: { id?: string; user_id: string; ml: number; logged_at?: string };
        Update: { ml?: number; logged_at?: string };
        Relationships: [];
      };
      body_weights: {
        Row: {
          created_at: string;
          id: string;
          measured_on: string;
          student_id: string;
          weight_kg: number;
        };
        Insert: {
          measured_on?: string;
          student_id: string;
          weight_kg: number;
        };
        Update: { weight_kg?: number };
        Relationships: [];
      };
      class_schedules: {
        Row: {
          created_at: string;
          duration_minutes: number;
          ends_on: string | null;
          id: string;
          notes: string | null;
          personal_id: string;
          start_time: string;
          starts_on: string;
          student_id: string;
          weekday: number;
        };
        Insert: {
          duration_minutes?: number;
          ends_on?: string | null;
          notes?: string | null;
          personal_id: string;
          start_time: string;
          starts_on?: string;
          student_id: string;
          weekday: number;
        };
        Update: { start_time?: string; duration_minutes?: number; ends_on?: string | null; notes?: string | null };
        Relationships: [
          {
            foreignKeyName: "class_schedules_personal_id_fkey";
            columns: ["personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_schedules_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      link_requests: {
        Row: {
          created_at: string;
          id: string;
          personal_id: string;
          responded_at: string | null;
          status: "pendente" | "aceito" | "recusado" | "cancelado";
          student_id: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "link_requests_personal_id_fkey";
            columns: ["personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "link_requests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_packages: {
        Row: {
          classes_per_week: number | null;
          created_at: string;
          id: string;
          kind: "por_aula" | "mensal";
          name: string;
          personal_id: string;
          price: number;
        };
        Insert: { classes_per_week?: number | null; kind: "por_aula" | "mensal"; name: string; price: number };
        Update: { classes_per_week?: number | null; kind?: "por_aula" | "mensal"; name?: string; price?: number };
        Relationships: [];
      };
      student_billing: {
        Row: {
          amount: number;
          due_day: number;
          kind: "por_aula" | "mensal";
          label: string;
          package_id: string | null;
          personal_id: string;
          starts_on: string;
          student_id: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payments: {
        Row: {
          amount: number;
          classes: number | null;
          created_at: string;
          description: string;
          due_on: string;
          id: string;
          last_reminder_on: string | null;
          month: string;
          paid_at: string | null;
          personal_id: string;
          /** Aluno avisou "Já paguei" (aguarda o Personal confirmar). */
          reported_paid_at?: string | null;
          student_id: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "payments_personal_id_fkey";
            columns: ["personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_exceptions: {
        Row: {
          created_at: string;
          id: string;
          on_date: string;
          reason: string | null;
          rescheduled_to: string | null;
          schedule_id: string;
        };
        Insert: { on_date: string; reason?: string | null; schedule_id: string };
        Update: never;
        Relationships: [];
      };
      class_change_requests: {
        Row: {
          answered_at: string | null;
          created_at: string;
          id: string;
          new_date: string;
          new_time: string;
          note: string | null;
          on_date: string;
          personal_id: string;
          reply: string | null;
          schedule_id: string;
          status: "pendente" | "aceito" | "recusado" | "cancelado";
          student_id: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "class_change_requests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_change_requests_personal_id_fkey";
            columns: ["personal_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_change_requests_schedule_id_fkey";
            columns: ["schedule_id"];
            isOneToOne: false;
            referencedRelation: "class_schedules";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      cancel_student_transfer: { Args: { p_transfer: string }; Returns: undefined };
      create_invite: {
        Args: { p_days?: number; p_label?: string };
        Returns: InviteRow;
        SetofOptions: { from: "*"; to: "invites"; isOneToOne: true; isSetofReturn: false };
      };
      can_train_self: { Args: Record<string, never>; Returns: boolean };
      current_role_is: {
        Args: { r: Database["public"]["Enums"]["user_role"] };
        Returns: boolean;
      };
      find_personal_by_email: {
        Args: { p_email: string };
        Returns: { full_name: string; id: string }[];
      };
      get_invite_public: {
        Args: { p_token: string };
        Returns: { expires_at: string; personal_name: string; status: string }[];
      };
      knows_personal: { Args: { p: string }; Returns: boolean };
      is_linked_personal: { Args: { p_student: string }; Returns: boolean };
      is_responsible_personal: { Args: { p_student: string }; Returns: boolean };
      request_student_transfer: {
        Args: {
          p_kind: Database["public"]["Enums"]["transfer_kind"];
          p_student: string;
          p_to_personal: string;
        };
        Returns: TransferRow;
        SetofOptions: {
          from: "*";
          to: "student_transfers";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      respond_student_transfer: {
        Args: { p_accept: boolean; p_transfer: string };
        Returns: undefined;
      };
      revoke_invite: { Args: { p_invite: string }; Returns: undefined };
      revoke_student_share: {
        Args: { p_personal: string; p_student: string };
        Returns: undefined;
      };
      daily_class_reminders: {
        Args: { p_date: string };
        Returns: {
          personal_id: string;
          personal_name: string;
          personal_email: string;
          classes: Json;
          notified: boolean;
        }[];
      };
      apply_plans_to_students: {
        Args: { p_plans: string[]; p_students: string[]; p_archive_current?: boolean };
        Returns: Json;
      };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      catalog_blocked: { Args: Record<string, never>; Returns: boolean };
      delete_own_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      training_summary: {
        Args: { p_student: string };
        Returns: Json;
      };
      /** Retrospectiva do ano de quem está logado (stories). */
      year_review: {
        Args: { p_year: number };
        Returns: Json;
      };
      training_overview: {
        Args: { p_since: string };
        Returns: Json;
      };
      set_equipment_image: {
        Args: { p_equipment: string; p_image_path: string | null };
        Returns: undefined;
      };
      weigh_in_status: {
        Args: { p_student: string };
        Returns: {
          frequency: Database["public"]["Enums"]["weigh_in_frequency"];
          last_measured_on: string | null;
          due_on: string | null;
          overdue: boolean;
        }[];
      };
      can_view_weight: { Args: { p_student: string }; Returns: boolean };
      save_workout_session: {
        Args: { p: Json };
        Returns: Json;
      };
      inactivity_nudges: { Args: Record<string, never>; Returns: number };
      accept_invite: { Args: { p_token: string }; Returns: string };
      report_payment: { Args: { p_payment: string }; Returns: undefined };
      reject_payment_report: { Args: { p_payment: string }; Returns: undefined };
      add_session_comment: { Args: { p_session: string; p_body: string }; Returns: string };
      save_health_form: { Args: { p: Json }; Returns: undefined };
      set_health_clearance: { Args: { p_path: string | null }; Returns: undefined };
      set_cardio_goal: {
        Args: { p_student: string; p_kind: string; p_target: number; p_min_speed?: number | null; p_min_level?: number | null };
        Returns: undefined;
      };
      clear_cardio_goal: { Args: { p_student: string }; Returns: undefined };
      cardio_week: { Args: { p_student: string; p_day?: string }; Returns: Json };
      my_achievements: {
        Args: { p_student?: string | null; p_audience?: string };
        Returns: {
          code: string;
          title: string | null;
          description: string | null;
          emoji: string;
          category: string;
          tier: "bronze" | "prata" | "ouro" | "platina";
          hidden: boolean;
          unlocked_at: string | null;
          progress: number | null;
          threshold: number | null;
          sort: number;
        }[];
      };
      my_personal_logo: {
        Args: Record<string, never>;
        Returns: { personal_id: string; full_name: string; logo_path: string }[];
      };
      personal_directory: {
        Args: { p_city?: number | null };
        Returns: {
          id: string;
          full_name: string;
          avatar_path: string | null;
          age: number | null;
          phone: string;
          packages: { name: string; kind: "por_aula" | "mensal"; classes_per_week: number | null; price: number }[];
          min_class_price: number | null;
          cities?: number[];
        }[];
      };
      find_student_for_link: {
        Args: { p_query: string };
        Returns: { id: string; full_name: string; avatar_path: string | null; linked: boolean; pending: boolean }[];
      };
      request_student_link: { Args: { p_student: string }; Returns: string };
      respond_link_request: { Args: { p_request: string; p_accept: boolean }; Returns: undefined };
      cancel_link_request: { Args: { p_request: string }; Returns: undefined };
      ensure_month_charges: { Args: { p_month: string }; Returns: number };
      set_student_billing: {
        Args: {
          p_student: string;
          p_package: string | null;
          p_label: string | null;
          p_kind: string | null;
          p_amount: number | null;
          p_due_day: number;
        };
        Returns: undefined;
      };
      remove_student_billing: { Args: { p_student: string }; Returns: undefined };
      set_payment_paid: { Args: { p_payment: string; p_paid: boolean }; Returns: undefined };
      set_payment_amount: { Args: { p_payment: string; p_amount: number }; Returns: undefined };
      payment_reminders: { Args: { p_date: string }; Returns: number };
      request_class_change: {
        Args: { p_schedule: string; p_date: string; p_new_date: string; p_new_time: string; p_note?: string | null };
        Returns: string;
      };
      cancel_class_change: { Args: { p_request: string }; Returns: undefined };
      answer_class_change: { Args: { p_request: string; p_accept: boolean; p_reply?: string | null }; Returns: undefined };
      reschedule_class_once: {
        Args: { p_schedule: string; p_date: string; p_new_date: string; p_new_time: string };
        Returns: string;
      };
      reschedule_class_series: {
        Args: { p_schedule: string; p_from: string; p_weekday: number; p_time: string };
        Returns: string;
      };
      rate_workout_session: {
        Args: { p_session: string; p_effort: number; p_pain: boolean; p_feedback: string | null };
        Returns: undefined;
      };
      can_view_session: { Args: { p_session: string }; Returns: boolean };
      import_health_sessions: { Args: { p_student: string; p_items: Json }; Returns: number };
      my_app_token_count: { Args: Record<string, never>; Returns: number };
      save_my_plan: {
        Args: { p_plan: string | null; p_name: string; p_goal: string | null; p_notes: string | null; p_items: Json };
        Returns: string;
      };
      request_exercise: { Args: { p_name: string; p_note?: string | null }; Returns: string };
      add_requested_exercise: {
        Args: {
          p_key: string;
          p_name: string;
          p_group: Database["public"]["Enums"]["muscle_group"];
          p_bodyweight?: boolean;
          p_description?: string | null;
          p_intensity?: string | null;
        };
        Returns: string;
      };
      link_requested_exercise: { Args: { p_key: string; p_equipment: string }; Returns: number };
      dismiss_exercise_request: { Args: { p_key: string }; Returns: number };
      save_workout_plan: {
        Args: {
          p_plan: string | null;
          p_student: string | null;
          p_name: string;
          p_goal: string | null;
          p_notes: string | null;
          p_valid_until: string | null;
          p_items: Json;
        };
        Returns: string;
      };
      duplicate_workout_plan: {
        Args: { p_plan: string; p_student: string | null; p_name?: string | null };
        Returns: string;
      };
      adopt_starter_workouts: {
        Args: { p_level: string; p_as_templates?: boolean };
        Returns: number;
      };
      admin_delete_equipment: {
        Args: { p_equipment: string; p_replacement?: string | null };
        Returns: Json;
      };
      renew_workout_plan: {
        Args: { p_plan: string };
        Returns: string;
      };
      set_workout_plan_archived: {
        Args: { p_plan: string; p_archived: boolean };
        Returns: undefined;
      };
      can_view_plan: { Args: { p_plan: string }; Returns: boolean };
      can_edit_plan: { Args: { p_plan: string }; Returns: boolean };
      student_allows_plan_edit: { Args: { p_student: string }; Returns: boolean };
      set_student_archived: {
        Args: { p_archived: boolean; p_student: string };
        Returns: undefined;
      };
    };
    Enums: {
      link_role: "responsavel" | "compartilhado";
      session_kind: "ficha" | "livre";
      weigh_in_frequency: "semanal" | "quinzenal";
      muscle_group:
        | "peito"
        | "costas"
        | "ombros"
        | "biceps"
        | "triceps"
        | "antebraco"
        | "quadriceps"
        | "posterior"
        | "gluteos"
        | "adutores"
        | "panturrilha"
        | "abdomen"
        | "cardio"
        | "corpo_inteiro";
      link_status: "ativo" | "revogado";
      transfer_kind: "compartilhamento" | "transferencia";
      transfer_status: "pendente" | "aceito" | "recusado" | "cancelado";
      user_role: "personal" | "aluno" | "admin";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
