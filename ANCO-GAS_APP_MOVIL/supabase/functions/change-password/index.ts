import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export default {
  async fetch(req: Request) {
    // 🔥 CORS preflight
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    try {
      const { id, password } = await req.json();

      if (!id || !password) {
        return new Response(
          JSON.stringify({ success: false, error: "Datos incompletos" }),
          {
            status: 400,
            headers: corsHeaders,
          }
        );
      }

      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const { error } = await supabase.auth.admin.updateUserById(id, {
        password,
      });

      if (error) {
        return new Response(
          JSON.stringify({ success: false, error: error.message }),
          {
            status: 400,
            headers: corsHeaders,
          }
        );
      }

      return new Response(
        JSON.stringify({ success: true }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );

    } catch (err) {
      return new Response(
        JSON.stringify({ success: false, error: String(err) }),
        {
          status: 500,
          headers: corsHeaders,
        }
      );
    }
  },
};
};