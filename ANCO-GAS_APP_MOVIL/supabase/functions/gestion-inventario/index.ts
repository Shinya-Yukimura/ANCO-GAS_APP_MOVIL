import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { action, id, payload } = await req.json()

    let result;
    let error;

    switch (action) {
      case 'get_combustibles':
        ({ data: result, error } = await supabaseClient
          .from('combustibles')
          .select('*')
          .eq('activo', true)
          .order('nombre'));
        break;

      case 'get_movimientos':
        ({ data: result, error } = await supabaseClient
          .from('movimientos_inventario')
          .select('*, combustibles(nombre)')
          .order('fecha', { ascending: false })
          .limit(20));
        break;

      case 'add_combustible':
        ({ data: result, error } = await supabaseClient
          .from('combustibles')
          .insert(payload)
          .select());
        break;

      case 'update_combustible':
        if (!id) throw new Error("ID requerido para actualizar");
        ({ data: result, error } = await supabaseClient
          .from('combustibles')
          .update(payload)
          .eq('id', id)
          .select());
        break;

      case 'delete_combustible':
        if (!id) throw new Error("ID requerido para eliminar");
        ({ data: result, error } = await supabaseClient
          .from('combustibles')
          .update({ activo: false })
          .eq('id', id)
          .select());
        break;

      case 'add_movimiento_inventario': {
        if (!payload) throw new Error("Payload requerido para registrar el movimiento");

        const { data: prodData, error: prodGetError } = await supabaseClient
          .from('combustibles')
          .select('stock_actual')
          .eq('id', payload.combustible_id)
          .single();

        if (prodGetError) throw new Error(`Error al verificar producto: ${prodGetError.message}`);

        const { data: movData, error: movError } = await supabaseClient
          .from('movimientos_inventario')
          .insert([payload])
          .select()
          .single();

        if (movError) throw new Error(`Error al registrar movimiento: ${movError.message}`);

        const nuevoStock = Number(prodData.stock_actual) + Number(payload.cantidad);

        const { error: prodUpdError } = await supabaseClient
          .from('combustibles')
          .update({ stock_actual: nuevoStock })
          .eq('id', payload.combustible_id);

        if (prodUpdError) throw new Error(`Error al actualizar stock maestro: ${prodUpdError.message}`);

        result = movData;
        break;
      }

      default:
        throw new Error(`Acción no reconocida: ${action}`);
    }

    if (error) throw error;

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    )

  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    )
  }
})