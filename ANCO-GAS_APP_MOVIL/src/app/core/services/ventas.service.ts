import { Injectable } from '@angular/core';
import { supabase } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class VentasService {

  async getHistorialVentas() {

    const { data, error } = await supabase.functions.invoke(
      'gestion-ventas',
      {
        body: {
          action: 'get_historial_ventas'
        }
      }
    );

    if (error) {
      console.error('Error obteniendo historial:', error);
      throw error;
    }

    return (data?.data ?? []).map((v: any) => ({
      id: v.id,
      correlativo: v.correlativo ?? 'TKT-NUEVO',
      subtotal: Number(v.subtotal ?? 0),
      igv: Number(v.igv ?? 0),
      total: Number(v.total ?? 0),
      metodo_pago: v.metodo_pago ?? 'Efectivo',
      estado: v.estado ?? 'pagado',
      fecha: v.fecha,

      ventas_detalle: (v.ventas_detalle ?? []).map((d: any) => ({
        id: d.id,
        cantidad: Number(d.cantidad ?? 0),
        precio_unitario: Number(d.precio_unitario ?? 0),
        subtotal: Number(d.subtotal ?? 0),

        combustibles: {
          nombre: d.combustibles?.nombre ?? 'Combustible'
        }
      }))
    }));
  }
}