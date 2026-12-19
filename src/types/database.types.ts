
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "created_at": string,"email": string,"failed_login_count": number,"id": string,"is_active": boolean,"last_login_at": string | null,"locked_until": string | null,"name": string,"password_changed_at": string,"password_hash": string,"role": Database["public"]['Enums']["admin_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"failed_login_count"?: number,"id"?: string,"is_active"?: boolean,"last_login_at"?: string | null,"locked_until"?: string | null,"name": string,"password_changed_at"?: string,"password_hash": string,"role"?: Database["public"]['Enums']["admin_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"failed_login_count"?: number,"id"?: string,"is_active"?: boolean,"last_login_at"?: string | null,"locked_until"?: string | null,"name"?: string,"password_changed_at"?: string,"password_hash"?: string,"role"?: Database["public"]['Enums']["admin_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"banners": {
                  Row: {
                    "alt": string,"created_at": string,"cta_href": string | null,"cta_label": string | null,"ends_at": string | null,"id": string,"image_desktop_path": string,"image_mobile_path": string | null,"is_active": boolean,"placement": string,"sort_order": number,"starts_at": string | null,"subtitle": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt": string,"created_at"?: string,"cta_href"?: string | null,"cta_label"?: string | null,"ends_at"?: string | null,"id"?: string,"image_desktop_path": string,"image_mobile_path"?: string | null,"is_active"?: boolean,"placement": string,"sort_order"?: number,"starts_at"?: string | null,"subtitle"?: string | null,"title": string
                  }
                  Update: {
                    "alt"?: string,"created_at"?: string,"cta_href"?: string | null,"cta_label"?: string | null,"ends_at"?: string | null,"id"?: string,"image_desktop_path"?: string,"image_mobile_path"?: string | null,"is_active"?: boolean,"placement"?: string,"sort_order"?: number,"starts_at"?: string | null,"subtitle"?: string | null,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"collections": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"image_path": string | null,"is_active": boolean,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "address_line": string,"city": string,"created_at": string,"district": string,"email": string | null,"first_order_at": string,"id": string,"last_order_at": string,"name": string,"notes": string | null,"notes_updated_at": string | null,"notes_updated_by": string | null,"phone_e164": string,"tags": (string)[],"updated_at": string,"whatsapp_e164": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line": string,"city": string,"created_at"?: string,"district": string,"email"?: string | null,"first_order_at": string,"id"?: string,"last_order_at": string,"name": string,"notes"?: string | null,"notes_updated_at"?: string | null,"notes_updated_by"?: string | null,"phone_e164": string,"tags"?: (string)[],"updated_at"?: string,"whatsapp_e164"?: string | null
                  }
                  Update: {
                    "address_line"?: string,"city"?: string,"created_at"?: string,"district"?: string,"email"?: string | null,"first_order_at"?: string,"id"?: string,"last_order_at"?: string,"name"?: string,"notes"?: string | null,"notes_updated_at"?: string | null,"notes_updated_by"?: string | null,"phone_e164"?: string,"tags"?: (string)[],"updated_at"?: string,"whatsapp_e164"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_notes_updated_by_fkey"
      columns: ["notes_updated_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_zones": {
                  Row: {
                    "district": string,"estimated_days": string,"fee_lkr": number,"flash_available": boolean,"id": string,"is_active": boolean,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "district": string,"estimated_days": string,"fee_lkr": number,"flash_available"?: boolean,"id"?: string,"is_active"?: boolean,"sort_order"?: number
                  }
                  Update: {
                    "district"?: string,"estimated_days"?: string,"fee_lkr"?: number,"flash_available"?: boolean,"id"?: string,"is_active"?: boolean,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"newsletter_subscribers": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"source": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"source"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"source"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"notes": {
                  Row: {
                    "id": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"slug": string
                  }
                  Update: {
                    "id"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"offer_collections": {
                  Row: {
                    "collection_id": string,"offer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collection_id": string,"offer_id": string
                  }
                  Update: {
                    "collection_id"?: string,"offer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offer_collections_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offer_collections_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    }
                  ]
                },"offer_products": {
                  Row: {
                    "offer_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "offer_id": string,"product_id": string
                  }
                  Update: {
                    "offer_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offer_products_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offer_products_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"offers": {
                  Row: {
                    "created_at": string,"discount_type": string,"discount_value": number,"ends_at": string,"id": string,"is_active": boolean,"scope": string,"show_in_bar": boolean,"slug": string,"sort_order": number,"starts_at": string | null,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"discount_type": string,"discount_value": number,"ends_at": string,"id"?: string,"is_active"?: boolean,"scope": string,"show_in_bar"?: boolean,"slug": string,"sort_order"?: number,"starts_at"?: string | null,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"discount_type"?: string,"discount_value"?: number,"ends_at"?: string,"id"?: string,"is_active"?: boolean,"scope"?: string,"show_in_bar"?: boolean,"slug"?: string,"sort_order"?: number,"starts_at"?: string | null,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "offers_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"order_events": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"note": string | null,"order_id": string,"status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"note"?: string | null,"order_id": string,"status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"note"?: string | null,"order_id"?: string,"status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_events_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": string,"line_total_lkr": number | null,"list_price_lkr": number | null,"offer_id": string | null,"offer_title": string | null,"order_id": string,"product_name": string,"product_slug": string | null,"quantity": number,"sku": string | null,"unit_price_lkr": number,"variant_id": string | null,"variant_label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"line_total_lkr"?: never,"list_price_lkr"?: number | null,"offer_id"?: string | null,"offer_title"?: string | null,"order_id": string,"product_name": string,"product_slug"?: string | null,"quantity": number,"sku"?: string | null,"unit_price_lkr": number,"variant_id"?: string | null,"variant_label": string
                  }
                  Update: {
                    "id"?: string,"line_total_lkr"?: never,"list_price_lkr"?: number | null,"offer_id"?: string | null,"offer_title"?: string | null,"order_id"?: string,"product_name"?: string,"product_slug"?: string | null,"quantity"?: number,"sku"?: string | null,"unit_price_lkr"?: number,"variant_id"?: string | null,"variant_label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address_line": string,"city": string,"code": string,"created_at": string,"customer_id": string | null,"customer_name": string,"delivery_fee_lkr": number,"delivery_method": Database["public"]['Enums']["delivery_method"],"discount_lkr": number,"district": string,"email": string | null,"handling_fee_lkr": number,"id": string,"idempotency_key": string | null,"notes": string | null,"payment_method": Database["public"]['Enums']["payment_method"],"payment_slip_path": string | null,"payment_status": Database["public"]['Enums']["payment_status"],"phone_e164": string,"review_requested_at": string | null,"review_requested_by": string | null,"status": Database["public"]['Enums']["order_status"],"subtotal_lkr": number,"total_lkr": number,"updated_at": string,"whatsapp_e164": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line": string,"city": string,"code"?: string,"created_at"?: string,"customer_id"?: string | null,"customer_name": string,"delivery_fee_lkr": number,"delivery_method"?: Database["public"]['Enums']["delivery_method"],"discount_lkr"?: number,"district": string,"email"?: string | null,"handling_fee_lkr"?: number,"id"?: string,"idempotency_key"?: string | null,"notes"?: string | null,"payment_method": Database["public"]['Enums']["payment_method"],"payment_slip_path"?: string | null,"payment_status"?: Database["public"]['Enums']["payment_status"],"phone_e164": string,"review_requested_at"?: string | null,"review_requested_by"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"subtotal_lkr": number,"total_lkr": number,"updated_at"?: string,"whatsapp_e164"?: string | null
                  }
                  Update: {
                    "address_line"?: string,"city"?: string,"code"?: string,"created_at"?: string,"customer_id"?: string | null,"customer_name"?: string,"delivery_fee_lkr"?: number,"delivery_method"?: Database["public"]['Enums']["delivery_method"],"discount_lkr"?: number,"district"?: string,"email"?: string | null,"handling_fee_lkr"?: number,"id"?: string,"idempotency_key"?: string | null,"notes"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"],"payment_slip_path"?: string | null,"payment_status"?: Database["public"]['Enums']["payment_status"],"phone_e164"?: string,"review_requested_at"?: string | null,"review_requested_by"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"subtotal_lkr"?: number,"total_lkr"?: number,"updated_at"?: string,"whatsapp_e164"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customer_summaries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_review_requested_by_fkey"
      columns: ["review_requested_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_lkr": number,"id": string,"method": Database["public"]['Enums']["payment_method"],"order_id": string,"received_at": string,"recorded_by": string | null,"reference": string | null,"slip_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_lkr": number,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"order_id": string,"received_at"?: string,"recorded_by"?: string | null,"reference"?: string | null,"slip_path"?: string | null
                  }
                  Update: {
                    "amount_lkr"?: number,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"order_id"?: string,"received_at"?: string,"recorded_by"?: string | null,"reference"?: string | null,"slip_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"product_collections": {
                  Row: {
                    "collection_id": string,"product_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "collection_id": string,"product_id": string,"sort_order"?: number
                  }
                  Update: {
                    "collection_id"?: string,"product_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_collections_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_collections_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"height": number | null,"id": string,"path": string,"product_id": string,"sort_order": number,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt": string,"height"?: number | null,"id"?: string,"path": string,"product_id": string,"sort_order"?: number,"width"?: number | null
                  }
                  Update: {
                    "alt"?: string,"height"?: number | null,"id"?: string,"path"?: string,"product_id"?: string,"sort_order"?: number,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_notes": {
                  Row: {
                    "note_id": string,"product_id": string,"sort_order": number,"tier": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "note_id": string,"product_id": string,"sort_order"?: number,"tier"?: string | null
                  }
                  Update: {
                    "note_id"?: string,"product_id"?: string,"sort_order"?: number,"tier"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_notes_note_id_fkey"
      columns: ["note_id"]
isOneToOne: false
      referencedRelation: "notes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_notes_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "compare_at_lkr": number | null,"created_at": string,"id": string,"is_active": boolean,"label": string,"price_lkr": number,"product_id": string,"sku": string | null,"sort_order": number,"stock": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "compare_at_lkr"?: number | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"label": string,"price_lkr": number,"product_id": string,"sku"?: string | null,"sort_order"?: number,"stock"?: number,"updated_at"?: string
                  }
                  Update: {
                    "compare_at_lkr"?: number | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"label"?: string,"price_lkr"?: number,"product_id"?: string,"sku"?: string | null,"sort_order"?: number,"stock"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "concentration": string | null,"created_at": string,"description": string | null,"freshness": number | null,"gender": string | null,"id": string,"is_active": boolean,"is_featured": boolean,"longevity": string | null,"name": string,"occasions": (string)[],"product_type": Database["public"]['Enums']["product_type"],"projection": number | null,"rating_avg": number,"rating_count": number,"scent_story": string | null,"seasons": (string)[],"short_description": string | null,"slug": string,"sweetness": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "concentration"?: string | null,"created_at"?: string,"description"?: string | null,"freshness"?: number | null,"gender"?: string | null,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"longevity"?: string | null,"name": string,"occasions"?: (string)[],"product_type"?: Database["public"]['Enums']["product_type"],"projection"?: number | null,"rating_avg"?: number,"rating_count"?: number,"scent_story"?: string | null,"seasons"?: (string)[],"short_description"?: string | null,"slug": string,"sweetness"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "concentration"?: string | null,"created_at"?: string,"description"?: string | null,"freshness"?: number | null,"gender"?: string | null,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"longevity"?: string | null,"name"?: string,"occasions"?: (string)[],"product_type"?: Database["public"]['Enums']["product_type"],"projection"?: number | null,"rating_avg"?: number,"rating_count"?: number,"scent_story"?: string | null,"seasons"?: (string)[],"short_description"?: string | null,"slug"?: string,"sweetness"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "admin_user_id": string,"auth": string,"created_at": string,"device": string,"endpoint": string,"id": string,"last_used_at": string | null,"p256dh": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_user_id": string,"auth": string,"created_at"?: string,"device"?: string,"endpoint": string,"id"?: string,"last_used_at"?: string | null,"p256dh": string
                  }
                  Update: {
                    "admin_user_id"?: string,"auth"?: string,"created_at"?: string,"device"?: string,"endpoint"?: string,"id"?: string,"last_used_at"?: string | null,"p256dh"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_admin_user_id_fkey"
      columns: ["admin_user_id"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "count": number,"key": string,"window_end": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count": number,"key": string,"window_end": string
                  }
                  Update: {
                    "count"?: number,"key"?: string,"window_end"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviews": {
                  Row: {
                    "added_by": string | null,"approved_at": string | null,"audio_path": string | null,"audio_seconds": number | null,"body": string,"created_at": string,"customer_name": string,"id": string,"image_path": string | null,"is_verified": boolean,"location": string | null,"moderated_at": string | null,"moderated_by": string | null,"order_id": string | null,"product_id": string | null,"rating": number,"source": string,"status": Database["public"]['Enums']["review_status"],"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"approved_at"?: string | null,"audio_path"?: string | null,"audio_seconds"?: number | null,"body": string,"created_at"?: string,"customer_name": string,"id"?: string,"image_path"?: string | null,"is_verified"?: boolean,"location"?: string | null,"moderated_at"?: string | null,"moderated_by"?: string | null,"order_id"?: string | null,"product_id"?: string | null,"rating": number,"source"?: string,"status"?: Database["public"]['Enums']["review_status"],"title"?: string | null
                  }
                  Update: {
                    "added_by"?: string | null,"approved_at"?: string | null,"audio_path"?: string | null,"audio_seconds"?: number | null,"body"?: string,"created_at"?: string,"customer_name"?: string,"id"?: string,"image_path"?: string | null,"is_verified"?: boolean,"location"?: string | null,"moderated_at"?: string | null,"moderated_by"?: string | null,"order_id"?: string | null,"product_id"?: string | null,"rating"?: number,"source"?: string,"status"?: Database["public"]['Enums']["review_status"],"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_moderated_by_fkey"
      columns: ["moderated_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"site_settings": {
                  Row: {
                    "is_public": boolean,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "is_public"?: boolean,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "is_public"?: boolean,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "customer_summaries": {
                  Row: {
                    "address_line": string,"all_orders": number | null,"city": string,"delivered_orders": number | null,"district": string,"email": string | null,"first_order_at": string,"id": string,"last_delivered_at": string | null,"last_order_at": string,"name": string,"notes": string | null,"notes_updated_at": string | null,"notes_updated_by": string | null,"open_orders": number | null,"phone_e164": string,"spend_lkr": number | null,"tags": (string)[],"whatsapp_e164": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "customers_notes_updated_by_fkey"
      columns: ["notes_updated_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "create_order":
{ Args: { "p_address_line": string,"p_city": string,"p_customer_name": string,"p_delivery_method"?: Database["public"]['Enums']["delivery_method"],"p_district": string,"p_email"?: string,"p_idempotency_key": string,"p_items": Json,"p_notes"?: string,"p_payment_method": Database["public"]['Enums']["payment_method"],"p_phone_e164": string,"p_slip_path"?: string,"p_whatsapp_e164"?: string }; Returns: Json
                           },
"customer_tags_valid":
{ Args: { "p_tags": (string)[] }; Returns: boolean
                           },
"delete_product":
{ Args: { "p_product_id": string }; Returns: Json
                           },
"live_offers":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"offer_apply":
{ Args: { "p_offer": Omit<Database["public"]['Tables']["offers"]['Row'], Database["public"]['Tables']["offers"]['ComputedFields']>,"p_price": number }; Returns: number
                           },
"offer_covers":
{ Args: { "p_offer": Omit<Database["public"]['Tables']["offers"]['Row'], Database["public"]['Tables']["offers"]['ComputedFields']>,"p_product_id": string }; Returns: boolean
                           },
"offer_is_live":
{ Args: { "p_at": string,"p_offer": Omit<Database["public"]['Tables']["offers"]['Row'], Database["public"]['Tables']["offers"]['ComputedFields']> }; Returns: boolean
                           },
"offer_prices":
{ Args: { "p_variant_ids": (string)[] }; Returns: {
              "list_price_lkr": number,"offer_id": string,"offer_title": string,"price_lkr": number,"variant_id": string
            }[]
                           },
"rate_limit_hit":
{ Args: { "p_key": string,"p_limit": number,"p_window_sec": number }; Returns: {
              "ok": boolean,"reset_at": string
            }[]
                           },
"rate_limit_remaining":
{ Args: { "p_key": string,"p_limit": number }; Returns: number
                           },
"rate_limit_reset":
{ Args: { "p_key": string }; Returns: undefined
                           },
"record_admin_login":
{ Args: { "p_admin_id": string,"p_success": boolean }; Returns: undefined
                           },
"record_payment":
{ Args: { "p_amount_lkr": number,"p_method": Database["public"]['Enums']["payment_method"],"p_order_id": string,"p_recorded_by": string,"p_reference"?: string,"p_slip_path"?: string }; Returns: Json
                           },
"save_delivery_settings":
{ Args: { "p_admin_id": string,"p_cod_handling": Json,"p_flash": Json,"p_free_enabled": boolean,"p_free_threshold_lkr": number,"p_free_types": (string)[],"p_zones": Json }; Returns: undefined
                           },
"save_offer":
{ Args: { "p_admin_id": string,"p_collection_ids": (string)[],"p_offer": Json,"p_offer_id": string,"p_product_ids": (string)[] }; Returns: Json
                           },
"save_product":
{ Args: { "p_collection_ids": (string)[],"p_notes": Json,"p_product": Json,"p_product_id": string,"p_variants": Json }; Returns: Json
                           },
"submit_review":
{ Args: { "p_body": string,"p_customer_name": string,"p_location"?: string,"p_order_id": string,"p_product_id": string,"p_rating": number,"p_title"?: string }; Returns: Json
                           },
"top_customers":
{ Args: { "p_limit"?: number,"p_since"?: string }; Returns: {
              "id": string,"name": string,"orders": number,"phone_e164": string,"spend_lkr": number
            }[]
                           },
"update_order_status":
{ Args: { "p_changed_by": string,"p_from": Database["public"]['Enums']["order_status"],"p_note"?: string,"p_order_id": string,"p_to": Database["public"]['Enums']["order_status"] }; Returns: Json
                           }
          }
          Enums: {
            "admin_role": "admin"|"staff","delivery_method": "courier"|"flash"|"pickup","order_status": "pending"|"confirmed"|"packed"|"dispatched"|"delivered"|"cancelled"|"returned","payment_method": "cod"|"bank_transfer","payment_status": "unpaid"|"awaiting_verification"|"paid"|"refunded","product_type": "decant"|"full_bottle"|"miniature"|"pocket","review_status": "pending"|"approved"|"rejected"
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
            "admin_role": ["admin", "staff"],"delivery_method": ["courier", "flash", "pickup"],"order_status": ["pending", "confirmed", "packed", "dispatched", "delivered", "cancelled", "returned"],"payment_method": ["cod", "bank_transfer"],"payment_status": ["unpaid", "awaiting_verification", "paid", "refunded"],"product_type": ["decant", "full_bottle", "miniature", "pocket"],"review_status": ["pending", "approved", "rejected"]
          }
        }
} as const
