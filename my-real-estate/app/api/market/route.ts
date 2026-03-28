import { supabase } from "@/app/lib/supabase"
import { NextResponse } from "next/server"

export async function GET() {
    const {data, error} = await supabase.from('property_market_info').select('*')
    return NextResponse.json({data, error})
}