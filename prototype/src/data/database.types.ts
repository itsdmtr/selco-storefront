
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "account_prices": {
                  Row: {
                    "price_ex_vat": number,"product_id": string,"trade_account_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "price_ex_vat": number,"product_id": string,"trade_account_id": string
                  }
                  Update: {
                    "price_ex_vat"?: number,"product_id"?: string,"trade_account_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "account_prices_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "account_prices_trade_account_id_fkey"
      columns: ["trade_account_id"]
isOneToOne: false
      referencedRelation: "trade_accounts"
      referencedColumns: ["id"]
    }
                  ]
                },"basket_lines": {
                  Row: {
                    "basket_id": string,"branch_id": string,"fulfilment_method": string,"id": string,"product_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "basket_id": string,"branch_id": string,"fulfilment_method": string,"id"?: string,"product_id": string,"quantity": number
                  }
                  Update: {
                    "basket_id"?: string,"branch_id"?: string,"fulfilment_method"?: string,"id"?: string,"product_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "basket_lines_basket_id_fkey"
      columns: ["basket_id"]
isOneToOne: false
      referencedRelation: "baskets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "basket_lines_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "basket_lines_fulfilment_method_fkey"
      columns: ["fulfilment_method"]
isOneToOne: false
      referencedRelation: "fulfilment_methods"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "basket_lines_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"baskets": {
                  Row: {
                    "customer_id": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "customer_id": string,"id"?: string,"updated_at"?: string
                  }
                  Update: {
                    "customer_id"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "baskets_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: true
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"branch_range": {
                  Row: {
                    "branch_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"product_id": string
                  }
                  Update: {
                    "branch_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "branch_range_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "branch_range_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"branches": {
                  Row: {
                    "address_line1": string,"code": string,"created_at": string,"delivery_lead_time_days": number | null,"id": string,"is_trade_counter": boolean,"latitude": number,"longitude": number,"name": string,"opening_hours": NonNullable<Json>,"postcode": string,"services": (string)[],"town": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line1": string,"code": string,"created_at"?: string,"delivery_lead_time_days"?: number | null,"id"?: string,"is_trade_counter"?: boolean,"latitude": number,"longitude": number,"name": string,"opening_hours"?: NonNullable<Json>,"postcode": string,"services"?: (string)[],"town": string
                  }
                  Update: {
                    "address_line1"?: string,"code"?: string,"created_at"?: string,"delivery_lead_time_days"?: number | null,"id"?: string,"is_trade_counter"?: boolean,"latitude"?: number,"longitude"?: number,"name"?: string,"opening_hours"?: NonNullable<Json>,"postcode"?: string,"services"?: (string)[],"town"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "id": string,"name": string,"parent_id": string | null,"position": number,"url_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"parent_id"?: string | null,"position"?: number,"url_key": string
                  }
                  Update: {
                    "id"?: string,"name"?: string,"parent_id"?: string | null,"position"?: number,"url_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"customer_type": Database["public"]['Enums']["customer_type"],"default_collection_branch_id": string | null,"default_delivery_postcode": string | null,"display_name": string,"id": string,"trade_account_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_type": Database["public"]['Enums']["customer_type"],"default_collection_branch_id"?: string | null,"default_delivery_postcode"?: string | null,"display_name": string,"id": string,"trade_account_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"customer_type"?: Database["public"]['Enums']["customer_type"],"default_collection_branch_id"?: string | null,"default_delivery_postcode"?: string | null,"display_name"?: string,"id"?: string,"trade_account_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_default_collection_branch_id_fkey"
      columns: ["default_collection_branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customers_trade_account_id_fkey"
      columns: ["trade_account_id"]
isOneToOne: false
      referencedRelation: "trade_accounts"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_coverage": {
                  Row: {
                    "branch_id": string,"outward_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"outward_code": string
                  }
                  Update: {
                    "branch_id"?: string,"outward_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_coverage_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_coverage_outward_code_fkey"
      columns: ["outward_code"]
isOneToOne: true
      referencedRelation: "postcode_districts"
      referencedColumns: ["outward_code"]
    }
                  ]
                },"fulfilment_methods": {
                  Row: {
                    "code": string,"label": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"label": string,"sort_order"?: number
                  }
                  Update: {
                    "code"?: string,"label"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"order_lines": {
                  Row: {
                    "branch_id": string,"fulfilment_method": string,"id": string,"order_id": string,"product_id": string,"quantity": number,"unit_price_ex_vat": number,"vat_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"fulfilment_method": string,"id"?: string,"order_id": string,"product_id": string,"quantity": number,"unit_price_ex_vat": number,"vat_rate": number
                  }
                  Update: {
                    "branch_id"?: string,"fulfilment_method"?: string,"id"?: string,"order_id"?: string,"product_id"?: string,"quantity"?: number,"unit_price_ex_vat"?: number,"vat_rate"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_lines_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_lines_fulfilment_method_fkey"
      columns: ["fulfilment_method"]
isOneToOne: false
      referencedRelation: "fulfilment_methods"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "order_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_lines_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "channel": string,"customer_id": string,"id": string,"placed_at": string,"reference": string,"status": Database["public"]['Enums']["order_status"],"subtotal_ex_vat": number,"total_inc_vat": number,"vat_total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "channel"?: string,"customer_id": string,"id"?: string,"placed_at"?: string,"reference": string,"status"?: Database["public"]['Enums']["order_status"],"subtotal_ex_vat": number,"total_inc_vat": number,"vat_total": number
                  }
                  Update: {
                    "channel"?: string,"customer_id"?: string,"id"?: string,"placed_at"?: string,"reference"?: string,"status"?: Database["public"]['Enums']["order_status"],"subtotal_ex_vat"?: number,"total_inc_vat"?: number,"vat_total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"postcode_districts": {
                  Row: {
                    "latitude": number,"longitude": number,"outward_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "latitude": number,"longitude": number,"outward_code": string
                  }
                  Update: {
                    "latitude"?: number,"longitude"?: number,"outward_code"?: string
                  }
                  Relationships: [
                    
                  ]
                },"prices": {
                  Row: {
                    "branch_id": string | null,"id": string,"list_price_ex_vat": number,"product_id": string,"promotion_label": string | null,"vat_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"id"?: string,"list_price_ex_vat": number,"product_id": string,"promotion_label"?: string | null,"vat_rate"?: number
                  }
                  Update: {
                    "branch_id"?: string | null,"id"?: string,"list_price_ex_vat"?: number,"product_id"?: string,"promotion_label"?: string | null,"vat_rate"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "prices_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "prices_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "alt_uom": string | null,"alt_uom_per_unit": number | null,"always_available_for_delivery": boolean,"attributes": NonNullable<Json>,"badge": string | null,"buffer_stock": number,"calculator": string | null,"category_id": string,"description": string | null,"id": string,"image_placeholder": string,"is_age_restricted": boolean,"name": string,"pack_size": number,"sku": string,"unit_of_measure": string,"url_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_uom"?: string | null,"alt_uom_per_unit"?: number | null,"always_available_for_delivery"?: boolean,"attributes"?: NonNullable<Json>,"badge"?: string | null,"buffer_stock"?: number,"calculator"?: string | null,"category_id": string,"description"?: string | null,"id"?: string,"image_placeholder"?: string,"is_age_restricted"?: boolean,"name": string,"pack_size"?: number,"sku": string,"unit_of_measure"?: string,"url_key": string
                  }
                  Update: {
                    "alt_uom"?: string | null,"alt_uom_per_unit"?: number | null,"always_available_for_delivery"?: boolean,"attributes"?: NonNullable<Json>,"badge"?: string | null,"buffer_stock"?: number,"calculator"?: string | null,"category_id"?: string,"description"?: string | null,"id"?: string,"image_placeholder"?: string,"is_age_restricted"?: boolean,"name"?: string,"pack_size"?: number,"sku"?: string,"unit_of_measure"?: string,"url_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"project_list_items": {
                  Row: {
                    "product_id": string,"project_list_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "product_id": string,"project_list_id": string,"quantity"?: number
                  }
                  Update: {
                    "product_id"?: string,"project_list_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_list_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_list_items_project_list_id_fkey"
      columns: ["project_list_id"]
isOneToOne: false
      referencedRelation: "project_lists"
      referencedColumns: ["id"]
    }
                  ]
                },"project_lists": {
                  Row: {
                    "created_at": string,"customer_id": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_lists_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"stock": {
                  Row: {
                    "branch_id": string,"fulfilment_method": string,"product_id": string,"quantity": number,"status": Database["public"]['Enums']["stock_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"fulfilment_method": string,"product_id": string,"quantity"?: number,"status": Database["public"]['Enums']["stock_status"],"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string,"fulfilment_method"?: string,"product_id"?: string,"quantity"?: number,"status"?: Database["public"]['Enums']["stock_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_fulfilment_method_fkey"
      columns: ["fulfilment_method"]
isOneToOne: false
      referencedRelation: "fulfilment_methods"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "stock_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"trade_accounts": {
                  Row: {
                    "account_number": string,"company_name": string,"id": string,"loyalty_tier": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_number": string,"company_name": string,"id"?: string,"loyalty_tier"?: string | null
                  }
                  Update: {
                    "account_number"?: string,"company_name"?: string,"id"?: string,"loyalty_tier"?: string | null
                  }
                  Relationships: [
                    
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
            "customer_type": "diy"|"trade","order_status": "placed"|"processing"|"ready"|"dispatched"|"completed"|"cancelled","stock_status": "in_stock"|"low"|"out_of_stock"|"unavailable"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "customer_type": ["diy", "trade"],"order_status": ["placed", "processing", "ready", "dispatched", "completed", "cancelled"],"stock_status": ["in_stock", "low", "out_of_stock", "unavailable"]
          }
        }
} as const
