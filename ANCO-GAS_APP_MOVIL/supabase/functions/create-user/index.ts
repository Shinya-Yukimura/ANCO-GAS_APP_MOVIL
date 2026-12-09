import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: `Método ${req.method} no permitido.` }),
      {
        status: 405,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  try {
    const body = await req.json();

    if (!body.email || !body.password) {
      return new Response(
        JSON.stringify({
          error: "Email y contraseña son requeridos.",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: body.email.trim().toLowerCase(),
        password: body.password,
        email_confirm: true,
      });

    if (authError) {
      console.error("AUTH ERROR:", authError);

      return new Response(
        JSON.stringify({
          error: authError.message,
          details: authError,
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: authData.user.id,
        nombre: body.nombre && body.nombre.trim() !== "" ? body.nombre.trim() : "Nuevo Usuario",
        apellidos: body.apellidos?.trim() || null,
        email: body.email.trim().toLowerCase(),
        estado: true,
        rol_id: body.rol_id || null,
        turno_asignado: body.turno_asignado?.trim() || null,
      });

    if (profileError) {
      console.error("PROFILE ERROR:", profileError);

      await supabase.auth.admin.deleteUser(authData.user.id);

      return new Response(
        JSON.stringify({
          error: profileError.message,
          details: profileError,
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: authData.user,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (err: any) {
    console.error("UNEXPECTED ERROR:", err);

    return new Response(
      JSON.stringify({
        error: err.message,
        details: err,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});