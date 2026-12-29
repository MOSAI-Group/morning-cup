
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "access_sessions": {
                  Row: {
                    "device": string | null,"id": number,"last_seen_at": string,"member_id": string,"signed_in": boolean,"started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "device"?: string | null,"id"?: never,"last_seen_at"?: string,"member_id": string,"signed_in"?: boolean,"started_at"?: string
                  }
                  Update: {
                    "device"?: string | null,"id"?: never,"last_seen_at"?: string,"member_id"?: string,"signed_in"?: boolean,"started_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "access_sessions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_sessions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_posts": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"from_admin": boolean,"id": number,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"from_admin": boolean,"id"?: never,"thread_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"from_admin"?: boolean,"id"?: never,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_posts_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "admin_threads"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_threads": {
                  Row: {
                    "admin_read_at": string | null,"allow_replies": boolean,"created_at": string,"created_by": string | null,"id": string,"last_at": string,"member_id": string,"member_read_at": string | null,"subject": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_read_at"?: string | null,"allow_replies"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: string,"last_at"?: string,"member_id": string,"member_read_at"?: string | null,"subject": string
                  }
                  Update: {
                    "admin_read_at"?: string | null,"allow_replies"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: string,"last_at"?: string,"member_id"?: string,"member_read_at"?: string | null,"subject"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_threads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_threads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_threads_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_threads_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"application_notes": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"id": number,"member_id": string,"tagged": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"id"?: never,"member_id": string,"tagged"?: (string)[]
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: never,"member_id"?: string,"tagged"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "application_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "application_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "application_notes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "application_notes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"asks": {
                  Row: {
                    "body": string,"created_at": string,"featured": boolean,"id": string,"member_id": string,"removed_at": string | null,"removed_by": string | null,"removed_reason": string | null,"sent_on": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"featured"?: boolean,"id"?: string,"member_id": string,"removed_at"?: string | null,"removed_by"?: string | null,"removed_reason"?: string | null,"sent_on"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"featured"?: boolean,"id"?: string,"member_id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"removed_reason"?: string | null,"sent_on"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "asks_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asks_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asks_removed_by_fkey"
      columns: ["removed_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asks_removed_by_fkey"
      columns: ["removed_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "about": string | null,"brand_color": string | null,"created_at": string,"id": string,"ideal_referral": string | null,"industry_id": number | null,"logo_path": string | null,"member_id": string,"name": string,"photos": (string)[],"position": number,"services": (string)[],"slug": string,"socials": NonNullable<Json>,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string | null,"brand_color"?: string | null,"created_at"?: string,"id"?: string,"ideal_referral"?: string | null,"industry_id"?: number | null,"logo_path"?: string | null,"member_id": string,"name": string,"photos"?: (string)[],"position"?: number,"services"?: (string)[],"slug": string,"socials"?: NonNullable<Json>,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "about"?: string | null,"brand_color"?: string | null,"created_at"?: string,"id"?: string,"ideal_referral"?: string | null,"industry_id"?: number | null,"logo_path"?: string | null,"member_id"?: string,"name"?: string,"photos"?: (string)[],"position"?: number,"services"?: (string)[],"slug"?: string,"socials"?: NonNullable<Json>,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "businesses_industry_id_fkey"
      columns: ["industry_id"]
isOneToOne: false
      referencedRelation: "industries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "businesses_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "businesses_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "created_at": string,"email": string,"handled_at": string | null,"handled_by": string | null,"id": string,"message": string,"name": string,"topic": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"message": string,"name": string,"topic"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"message"?: string,"name"?: string,"topic"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_messages_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contact_messages_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"conversation_states": {
                  Row: {
                    "archived_at": string | null,"conversation_id": string,"deleted_at": string | null,"marked_unread": boolean,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"conversation_id": string,"deleted_at"?: string | null,"marked_unread"?: boolean,"member_id": string
                  }
                  Update: {
                    "archived_at"?: string | null,"conversation_id"?: string,"deleted_at"?: string | null,"marked_unread"?: boolean,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_states_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_states_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_states_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "created_at": string,"id": string,"last_message_at": string,"member_a": string,"member_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_message_at"?: string,"member_a": string,"member_b": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_message_at"?: string,"member_a"?: string,"member_b"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_member_a_fkey"
      columns: ["member_a"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_member_a_fkey"
      columns: ["member_a"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_member_b_fkey"
      columns: ["member_b"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_member_b_fkey"
      columns: ["member_b"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"email_contents": {
                  Row: {
                    "created_at": string,"html": string,"id": string,"subject": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"html": string,"id"?: string,"subject": string
                  }
                  Update: {
                    "created_at"?: string,"html"?: string,"id"?: string,"subject"?: string
                  }
                  Relationships: [
                    
                  ]
                },"email_log": {
                  Row: {
                    "brevo_message_id": string | null,"content_id": string | null,"created_at": string,"id": number,"status": string,"template": string,"to_email": string,"to_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "brevo_message_id"?: string | null,"content_id"?: string | null,"created_at"?: string,"id"?: never,"status": string,"template": string,"to_email": string,"to_name"?: string | null
                  }
                  Update: {
                    "brevo_message_id"?: string | null,"content_id"?: string | null,"created_at"?: string,"id"?: never,"status"?: string,"template"?: string,"to_email"?: string,"to_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_log_content_id_fkey"
      columns: ["content_id"]
isOneToOne: false
      referencedRelation: "email_contents"
      referencedColumns: ["id"]
    }
                  ]
                },"email_prefs": {
                  Row: {
                    "member_id": string,"monday_reminder": boolean,"new_message": boolean,"new_referral": boolean,"referral_updates": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "member_id": string,"monday_reminder"?: boolean,"new_message"?: boolean,"new_referral"?: boolean,"referral_updates"?: boolean
                  }
                  Update: {
                    "member_id"?: string,"monday_reminder"?: boolean,"new_message"?: boolean,"new_referral"?: boolean,"referral_updates"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_prefs_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "email_prefs_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"error_log": {
                  Row: {
                    "created_at": string,"detail": NonNullable<Json>,"digest": string | null,"emailed": boolean,"id": number,"looked_at": string | null,"member_id": string | null,"message": string,"page": string | null,"source": string,"what": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail"?: NonNullable<Json>,"digest"?: string | null,"emailed"?: boolean,"id"?: never,"looked_at"?: string | null,"member_id"?: string | null,"message": string,"page"?: string | null,"source": string,"what": string
                  }
                  Update: {
                    "created_at"?: string,"detail"?: NonNullable<Json>,"digest"?: string | null,"emailed"?: boolean,"id"?: never,"looked_at"?: string | null,"member_id"?: string | null,"message"?: string,"page"?: string | null,"source"?: string,"what"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "error_log_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "error_log_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"guidelines": {
                  Row: {
                    "body": string,"id": number,"position": number,"section": string,"short_title": string | null,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"id"?: never,"position"?: number,"section": string,"short_title"?: string | null,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: string,"id"?: never,"position"?: number,"section"?: string,"short_title"?: string | null,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "guidelines_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guidelines_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"industries": {
                  Row: {
                    "id": number,"name": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string,"position"?: number
                  }
                  Update: {
                    "id"?: never,"name"?: string,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"inquiries": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"deleted_at": string | null,"email": string,"id": string,"member_id": string,"message": string,"name": string,"phone": string | null,"read_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email": string,"id"?: string,"member_id": string,"message": string,"name": string,"phone"?: string | null,"read_at"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string,"id"?: string,"member_id"?: string,"message"?: string,"name"?: string,"phone"?: string | null,"read_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiries_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiries_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"listing_changes": {
                  Row: {
                    "before": NonNullable<Json>,"changes": NonNullable<Json>,"created_at": string,"decided_at": string | null,"decided_by": string | null,"dismissed_at": string | null,"id": string,"kind": string,"member_id": string,"note": string | null,"proposed_by": string | null,"status": Database["public"]['Enums']["change_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "before": NonNullable<Json>,"changes": NonNullable<Json>,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"dismissed_at"?: string | null,"id"?: string,"kind": string,"member_id": string,"note"?: string | null,"proposed_by"?: string | null,"status"?: Database["public"]['Enums']["change_status"],"updated_at"?: string
                  }
                  Update: {
                    "before"?: NonNullable<Json>,"changes"?: NonNullable<Json>,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"dismissed_at"?: string | null,"id"?: string,"kind"?: string,"member_id"?: string,"note"?: string | null,"proposed_by"?: string | null,"status"?: Database["public"]['Enums']["change_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listing_changes_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_changes_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_changes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_changes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_changes_proposed_by_fkey"
      columns: ["proposed_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_changes_proposed_by_fkey"
      columns: ["proposed_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"listing_edits": {
                  Row: {
                    "actor_id": string | null,"after": Json | null,"before": Json | null,"business_id": string | null,"created_at": string,"field": string,"id": number,"member_id": string,"undone_at": string | null,"undone_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"business_id"?: string | null,"created_at"?: string,"field": string,"id"?: never,"member_id": string,"undone_at"?: string | null,"undone_by"?: string | null
                  }
                  Update: {
                    "actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"business_id"?: string | null,"created_at"?: string,"field"?: string,"id"?: never,"member_id"?: string,"undone_at"?: string | null,"undone_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "listing_edits_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_edits_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_edits_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_edits_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_edits_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_edits_undone_by_fkey"
      columns: ["undone_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_edits_undone_by_fkey"
      columns: ["undone_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"member_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": number,"member_id": string,"note": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"member_id": string,"note"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"member_id"?: string,"note"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "member_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "member_events_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "member_events_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "admin_note": string | null,"approved_at": string | null,"approved_by": string | null,"city": string | null,"deleted_at": string | null,"email": string,"first_name": string,"headshot_path": string | null,"id": string,"joined_at": string,"last_name": string,"layout": Database["public"]['Enums']["listing_layout"],"name_removed_at": string | null,"onepagerr_url": string | null,"phone": string | null,"pronouns": string | null,"pronunciation": string | null,"role": Database["public"]['Enums']["member_role"],"service_area": string | null,"slug": string,"status": Database["public"]['Enums']["member_status"],"submitted_at": string | null,"title": string | null,"updated_at": string,"user_id": string | null,"wording_flags": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_note"?: string | null,"approved_at"?: string | null,"approved_by"?: string | null,"city"?: string | null,"deleted_at"?: string | null,"email": string,"first_name": string,"headshot_path"?: string | null,"id"?: string,"joined_at"?: string,"last_name": string,"layout"?: Database["public"]['Enums']["listing_layout"],"name_removed_at"?: string | null,"onepagerr_url"?: string | null,"phone"?: string | null,"pronouns"?: string | null,"pronunciation"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"service_area"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["member_status"],"submitted_at"?: string | null,"title"?: string | null,"updated_at"?: string,"user_id"?: string | null,"wording_flags"?: (string)[]
                  }
                  Update: {
                    "admin_note"?: string | null,"approved_at"?: string | null,"approved_by"?: string | null,"city"?: string | null,"deleted_at"?: string | null,"email"?: string,"first_name"?: string,"headshot_path"?: string | null,"id"?: string,"joined_at"?: string,"last_name"?: string,"layout"?: Database["public"]['Enums']["listing_layout"],"name_removed_at"?: string | null,"onepagerr_url"?: string | null,"phone"?: string | null,"pronouns"?: string | null,"pronunciation"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"service_area"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["member_status"],"submitted_at"?: string | null,"title"?: string | null,"updated_at"?: string,"user_id"?: string | null,"wording_flags"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "members_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "members_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"conversation_id": string,"created_at": string,"id": number,"read_at": string | null,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"conversation_id": string,"created_at"?: string,"id"?: never,"read_at"?: string | null,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: never,"read_at"?: string | null,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"question_of_the_day": {
                  Row: {
                    "credit_member_id": string | null,"id": boolean,"question": string,"sent_at": string | null,"sent_for": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "credit_member_id"?: string | null,"id"?: boolean,"question"?: string,"sent_at"?: string | null,"sent_for"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "credit_member_id"?: string | null,"id"?: boolean,"question"?: string,"sent_at"?: string | null,"sent_for"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_of_the_day_credit_member_id_fkey"
      columns: ["credit_member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "question_of_the_day_credit_member_id_fkey"
      columns: ["credit_member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "question_of_the_day_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "question_of_the_day_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"referral_events": {
                  Row: {
                    "actor_id": string | null,"amount_cents": number | null,"created_at": string,"from_status": Database["public"]['Enums']["referral_status"] | null,"id": number,"referral_id": string,"to_status": Database["public"]['Enums']["referral_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"amount_cents"?: number | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["referral_status"] | null,"id"?: never,"referral_id": string,"to_status": Database["public"]['Enums']["referral_status"]
                  }
                  Update: {
                    "actor_id"?: string | null,"amount_cents"?: number | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["referral_status"] | null,"id"?: never,"referral_id"?: string,"to_status"?: Database["public"]['Enums']["referral_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "referral_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referral_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referral_events_referral_id_fkey"
      columns: ["referral_id"]
isOneToOne: false
      referencedRelation: "referrals"
      referencedColumns: ["id"]
    }
                  ]
                },"referrals": {
                  Row: {
                    "amount_cents": number | null,"amount_confirmed_by": string | null,"amount_flagged": boolean,"contact_company": string | null,"contact_email": string | null,"contact_name": string,"contact_phone": string | null,"created_at": string,"from_member_id": string,"id": string,"need": string,"status": Database["public"]['Enums']["referral_status"],"status_changed_at": string,"thanked_at": string | null,"to_business_id": string | null,"to_member_id": string,"warm_intro": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents"?: number | null,"amount_confirmed_by"?: string | null,"amount_flagged"?: boolean,"contact_company"?: string | null,"contact_email"?: string | null,"contact_name": string,"contact_phone"?: string | null,"created_at"?: string,"from_member_id": string,"id"?: string,"need": string,"status"?: Database["public"]['Enums']["referral_status"],"status_changed_at"?: string,"thanked_at"?: string | null,"to_business_id"?: string | null,"to_member_id": string,"warm_intro"?: boolean
                  }
                  Update: {
                    "amount_cents"?: number | null,"amount_confirmed_by"?: string | null,"amount_flagged"?: boolean,"contact_company"?: string | null,"contact_email"?: string | null,"contact_name"?: string,"contact_phone"?: string | null,"created_at"?: string,"from_member_id"?: string,"id"?: string,"need"?: string,"status"?: Database["public"]['Enums']["referral_status"],"status_changed_at"?: string,"thanked_at"?: string | null,"to_business_id"?: string | null,"to_member_id"?: string,"warm_intro"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "referrals_amount_confirmed_by_fkey"
      columns: ["amount_confirmed_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_amount_confirmed_by_fkey"
      columns: ["amount_confirmed_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_from_member_id_fkey"
      columns: ["from_member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_from_member_id_fkey"
      columns: ["from_member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_to_business_id_fkey"
      columns: ["to_business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_to_member_id_fkey"
      columns: ["to_member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_to_member_id_fkey"
      columns: ["to_member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "admin_id": string,"created_at": string,"id": number,"member_id": string,"quarter": string,"seen": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id": string,"created_at"?: string,"id"?: never,"member_id": string,"quarter": string,"seen": boolean
                  }
                  Update: {
                    "admin_id"?: string,"created_at"?: string,"id"?: never,"member_id"?: string,"quarter"?: string,"seen"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"share_images": {
                  Row: {
                    "key": string,"member_id": string,"path": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"member_id": string,"path": string,"updated_at"?: string
                  }
                  Update: {
                    "key"?: string,"member_id"?: string,"path"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "share_images_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "share_images_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"site_settings": {
                  Row: {
                    "ad_enabled": boolean,"ad_min_run_weeks": number | null,"ad_price_cents": number | null,"ad_spots": number | null,"address": string,"amount_flag_threshold_cents": number,"id": boolean,"max_businesses": number,"meeting_day": string,"meeting_end": string,"meeting_start": string,"no_meeting_dates": (string)[],"review_due_date": string | null,"timezone": string,"updated_at": string,"updated_by": string | null,"venue": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ad_enabled"?: boolean,"ad_min_run_weeks"?: number | null,"ad_price_cents"?: number | null,"ad_spots"?: number | null,"address"?: string,"amount_flag_threshold_cents"?: number,"id"?: boolean,"max_businesses"?: number,"meeting_day"?: string,"meeting_end"?: string,"meeting_start"?: string,"no_meeting_dates"?: (string)[],"review_due_date"?: string | null,"timezone"?: string,"updated_at"?: string,"updated_by"?: string | null,"venue"?: string
                  }
                  Update: {
                    "ad_enabled"?: boolean,"ad_min_run_weeks"?: number | null,"ad_price_cents"?: number | null,"ad_spots"?: number | null,"address"?: string,"amount_flag_threshold_cents"?: number,"id"?: boolean,"max_businesses"?: number,"meeting_day"?: string,"meeting_end"?: string,"meeting_start"?: string,"no_meeting_dates"?: (string)[],"review_due_date"?: string | null,"timezone"?: string,"updated_at"?: string,"updated_by"?: string | null,"venue"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "site_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                },"slug_redirects": {
                  Row: {
                    "created_at": string,"member_id": string,"old_slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"member_id": string,"old_slug": string
                  }
                  Update: {
                    "created_at"?: string,"member_id"?: string,"old_slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "slug_redirects_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "slug_redirects_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "public_directory"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "public_directory": {
                  Row: {
                    "businesses": NonNullable<Json>,"city": string | null,"first_name": string,"headshot_path": string | null,"id": string,"joined_at": string,"last_name": string,"layout": Database["public"]['Enums']["listing_layout"],"onepagerr_url": string | null,"pronouns": string | null,"pronunciation": string | null,"service_area": string | null,"slug": string,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "businesses"?: never,"city"?: string | null,"first_name"?: string | null,"headshot_path"?: string | null,"id"?: string | null,"joined_at"?: string | null,"last_name"?: string | null,"layout"?: Database["public"]['Enums']["listing_layout"] | null,"onepagerr_url"?: string | null,"pronouns"?: string | null,"pronunciation"?: string | null,"service_area"?: string | null,"slug"?: string | null,"title"?: string | null
                         }
                        Update: {
                           "businesses"?: never,"city"?: string | null,"first_name"?: string | null,"headshot_path"?: string | null,"id"?: string | null,"joined_at"?: string | null,"last_name"?: string | null,"layout"?: Database["public"]['Enums']["listing_layout"] | null,"onepagerr_url"?: string | null,"pronouns"?: string | null,"pronunciation"?: string | null,"service_area"?: string | null,"slug"?: string | null,"title"?: string | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "add_application_note":
{ Args: { "p_body": string,"p_member_id": string,"p_tagged"?: (string)[] }; Returns: number
                           },
"admin_edit_history":
{ Args: { "p_limit"?: number,"p_offset"?: number }; Returns: {
              "decided_at": string,"decided_by": string,"edited_at": string,"edited_by": string,"fields": number,"member_id": string,"member_name": string,"member_slug": string,"note": string,"outcome": string,"self_edit": boolean,"total": number
            }[]
                           },
"admin_referral_summary":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_send_notification":
{ Args: { "p_allow_replies": boolean,"p_body": string,"p_member_ids": (string)[] }; Returns: {
              "email": string,"first_name": string,"member_id": string,"thread_id": string
            }[]
                           },
"admin_thread_unread":
{ Args: Record<PropertyKey, never>; Returns: {
              "for_admins": number,"mine": number
            }[]
                           },
"approve_listing":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"approve_listing_change":
{ Args: { "p_id": string }; Returns: undefined
                           },
"change_member_slug":
{ Args: { "p_member_id": string,"p_new_slug": string }; Returns: undefined
                           },
"confirm_amount":
{ Args: { "p_amount_cents"?: number,"p_referral_id": string }; Returns: undefined
                           },
"decide_listing_changes":
{ Args: { "p_decision": string,"p_member_id": string,"p_note"?: string,"p_proposed_by": string,"p_seen"?: string }; Returns: string
                           },
"decline_listing":
{ Args: { "p_member_id": string,"p_note"?: string }; Returns: undefined
                           },
"delete_my_ask":
{ Args: { "p_id"?: string }; Returns: undefined
                           },
"delete_own_profile":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"dismiss_sent_back_changes":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"former_member_referral_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "member_id": string,"referrals": number
            }[]
                           },
"homepage_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_member_count": number,"referral_count": number,"won_total_cents": number
            }[]
                           },
"mark_conversation_read":
{ Args: { "p_conversation_id": string }; Returns: undefined
                           },
"mark_inquiry_read":
{ Args: { "p_id": string }; Returns: undefined
                           },
"member_contact":
{ Args: { "p_slug": string }; Returns: {
              "email": string,"phone": string
            }[]
                           },
"my_conversations":
{ Args: Record<PropertyKey, never>; Returns: {
              "box": string,"cleared_at": string,"id": string,"last_body": string,"last_from_me": boolean,"last_message_at": string,"marked_unread": boolean,"other_active": boolean,"other_id": string,"other_name": string,"other_photo": string,"other_slug": string,"unread": number
            }[]
                           },
"pause_listings":
{ Args: { "p_member_ids": (string)[] }; Returns: string[]
                           },
"propose_listing_change":
{ Args: { "p_changes": Json,"p_kind": string,"p_member_id": string }; Returns: string
                           },
"read_admin_thread":
{ Args: { "p_thread_id": string }; Returns: undefined
                           },
"record_activity":
{ Args: { "p_device"?: string,"p_signed_in"?: boolean }; Returns: undefined
                           },
"referral_week":
{ Args: { "p_since": string }; Returns: {
              "amount_cents": number,"passed": number,"won": number
            }[]
                           },
"reinstate_member":
{ Args: { "p_member_id": string,"p_note": string }; Returns: undefined
                           },
"reject_listing_change":
{ Args: { "p_id": string,"p_note"?: string }; Returns: {
              "before": NonNullable<Json>,
"changes": NonNullable<Json>,
"created_at": string,
"decided_at": string | null,
"decided_by": string | null,
"dismissed_at": string | null,
"id": string,
"kind": string,
"member_id": string,
"note": string | null,
"proposed_by": string | null,
"status": Database["public"]['Enums']["change_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "listing_changes"
        isOneToOne: true
        isSetofReturn: false
      } },
"remove_ask":
{ Args: { "p_id": string,"p_reason": string }; Returns: undefined
                           },
"remove_former_member_name":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"remove_member":
{ Args: { "p_member_id": string,"p_reason": string }; Returns: undefined
                           },
"remove_sample_members":
{ Args: Record<PropertyKey, never>; Returns: {
              "kept_super_admin": boolean,"removed": number
            }[]
                           },
"reply_admin_thread":
{ Args: { "p_body": string,"p_thread_id": string }; Returns: {
              "allow_replies": boolean,"from_admin": boolean,"member_email": string,"member_first_name": string,"member_name": string,"subject": string
            }[]
                           },
"restore_listing":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"run_retention":
{ Args: Record<PropertyKey, never>; Returns: {
              "removed": number,"what": string
            }[]
                           },
"save_my_ask":
{ Args: { "p_body": string }; Returns: string
                           },
"send_back_listing":
{ Args: { "p_member_id": string,"p_note": string }; Returns: undefined
                           },
"send_inquiry":
{ Args: { "p_email": string,"p_message": string,"p_name": string,"p_phone": string,"p_slug": string }; Returns: {
              "inquiry_id": string,"member_email": string,"member_first_name": string
            }[]
                           },
"send_message":
{ Args: { "p_body": string,"p_to": string }; Returns: {
              "conversation_id": string,"notify": boolean,"recipient_email": string,"recipient_first_name": string
            }[]
                           },
"send_week_asks":
{ Args: { "p_feature"?: number,"p_on": string }; Returns: {
              "body": string,"featured": boolean,"id": string,"member_id": string
            }[]
                           },
"set_admin_thread_replies":
{ Args: { "p_allow": boolean,"p_thread_id": string }; Returns: undefined
                           },
"set_member_role":
{ Args: { "p_member_id": string,"p_role": Database["public"]['Enums']["member_role"] }; Returns: undefined
                           },
"submit_listing":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["member_status"]
                           },
"super_access_log":
{ Args: { "p_limit"?: number,"p_member"?: string,"p_offset"?: number }; Returns: {
              "device": string,"id": number,"last_seen_at": string,"member_id": string,"member_name": string,"member_role": string,"member_slug": string,"signed_in": boolean,"started_at": string,"total": number
            }[]
                           },
"super_access_people":
{ Args: Record<PropertyKey, never>; Returns: {
              "last_device": string,"last_seen_at": string,"member_id": string,"member_name": string,"member_role": string,"member_slug": string,"sign_ins_30d": number,"visits_30d": number
            }[]
                           },
"super_conversation_messages":
{ Args: { "p_id": string }; Returns: {
              "body": string,"created_at": string,"id": string,"read_at": string,"sender_name": string,"sender_slug": string
            }[]
                           },
"super_conversations":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string }; Returns: {
              "id": string,"last_at": string,"last_body": string,"member_a_name": string,"member_a_slug": string,"member_b_name": string,"member_b_slug": string,"message_count": number,"total": number
            }[]
                           },
"super_email":
{ Args: { "p_id": number }; Returns: {
              "created_at": string,"html": string,"id": number,"status": string,"subject": string,"template": string,"to_email": string,"to_name": string
            }[]
                           },
"super_email_log":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string }; Returns: {
              "created_at": string,"has_copy": boolean,"id": number,"status": string,"subject": string,"template": string,"to_email": string,"to_name": string,"total": number
            }[]
                           },
"super_inquiries":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string }; Returns: {
              "created_at": string,"deleted_at": string,"email": string,"id": string,"member_name": string,"member_slug": string,"message": string,"name": string,"phone": string,"read_at": string,"total": number
            }[]
                           },
"thank_referrer":
{ Args: { "p_body": string,"p_referral_id": string }; Returns: {
              "conversation_id": string,"notify": boolean,"recipient_email": string,"recipient_first_name": string
            }[]
                           },
"transfer_super_admin":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"undo_listing_edit":
{ Args: { "p_edit_id": number }; Returns: undefined
                           },
"unread_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "inquiries": number,"messages": number
            }[]
                           },
"update_mailbox":
{ Args: { "p_action": string,"p_conversations": (string)[],"p_inquiries": (string)[] }; Returns: undefined
                           },
"withdraw_listing_change":
{ Args: { "p_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "change_status": "pending"|"approved"|"rejected"|"sent_back"|"withdrawn","listing_layout": "tabs"|"stacked"|"combined","member_role": "member"|"admin"|"super_admin","member_status": "draft"|"pending"|"active"|"sent_back"|"paused"|"archived"|"declined"|"removed","referral_status": "new"|"contacted"|"meeting"|"won"|"not_a_fit"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "change_status": ["pending", "approved", "rejected", "sent_back", "withdrawn"],"listing_layout": ["tabs", "stacked", "combined"],"member_role": ["member", "admin", "super_admin"],"member_status": ["draft", "pending", "active", "sent_back", "paused", "archived", "declined", "removed"],"referral_status": ["new", "contacted", "meeting", "won", "not_a_fit"]
          }
        }
} as const
