import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { action, payload } = await req.json();

    // =========================
    // HISTORIAL
    // =========================
    if (action === "get_historial_ventas") {
      const { data, error } = await supabase
  .from("ventas")
  .select(`
    id,
    correlativo,
    subtotal,
    igv,
    total,
    metodo_pago,
    estado,
    fecha,
    ventas_detalle (
      id,
      cantidad,
      precio_unitario,
      subtotal,
      combustible_id,
      combustibles (
        id,
        nombre
      )
    )
  `)
  .order("fecha", { ascending: false });

      if (error) throw error;

      return new Response(
        JSON.stringify({
          success: true,
          data: data ?? [],
        }),
        {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // =========================
    // CREAR VENTA
    // =========================
    if (action === "add_venta_completa") {
      const { venta, detalle } = payload;

      const correlativo = `TKT-${Date.now()}`;

      const subtotalVenta = Number((Number(venta.total) / 1.18).toFixed(2));
      const igvVenta = Number((Number(venta.total) - subtotalVenta).toFixed(2));

      const { data: nuevaVenta, error: errorVenta } = await supabase
        .from("ventas")
        .insert({
          correlativo,
          total: Number(venta.total),
          subtotal: subtotalVenta,
          igv: igvVenta,
          metodo_pago: venta.metodo_pago,
          estado: "pagado",
          fecha: new Date().toISOString(),
        })
        .select()
        .single();

      if (errorVenta) throw errorVenta;

      const subtotalDetalle =
        Number(detalle.cantidad) * Number(detalle.precio_unitario);

      const { error: errorDetalle } = await supabase
        .from("ventas_detalle")
        .insert({
          venta_id: nuevaVenta.id,
          combustible_id: detalle.combustible_id,
          cantidad: Number(detalle.cantidad),
          precio_unitario: Number(detalle.precio_unitario),
          subtotal: Number(subtotalDetalle.toFixed(2)),
        });

      if (errorDetalle) throw errorDetalle;

      const { data: combustible } = await supabase
        .from("combustibles")
        .select("stock")
        .eq("id", detalle.combustible_id)
        .single();

      const nuevoStock =
        Number(combustible?.stock ?? 0) - Number(detalle.cantidad);

      await supabase
        .from("combustibles")
        .update({ stock: nuevoStock })
        .eq("id", detalle.combustible_id);

      return new Response(
        JSON.stringify({ success: true, id: nuevaVenta.id }),
        {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // =========================
    // DELETE
    // =========================
    if (action === "delete_venta") {
      const { venta_id } = payload;

      const { data: detalles } = await supabase
        .from("ventas_detalle")
        .select("combustible_id, cantidad")
        .eq("venta_id", venta_id);

      for (const d of detalles ?? []) {
        const { data: combustible } = await supabase
          .from("combustibles")
          .select("stock")
          .eq("id", d.combustible_id)
          .single();

        await supabase
          .from("combustibles")
          .update({
            stock: Number(combustible?.stock ?? 0) + Number(d.cantidad),
          })
          .eq("id", d.combustible_id);
      }

      await supabase.from("ventas_detalle").delete().eq("venta_id", venta_id);
      await supabase.from("ventas").delete().eq("id", venta_id);

      return new Response(
        JSON.stringify({ success: true }),
        {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: "Acción inválida" }),
      {
        status: 400,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json",
        },
      }
    );
  }
});