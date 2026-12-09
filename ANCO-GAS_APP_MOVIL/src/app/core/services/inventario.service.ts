import { Injectable } from '@angular/core';
import { supabase } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class InventarioService {

  private async callEdgeFunction(action: string, id: any = null, payload: any = null) {
    const { data, error } = await supabase.functions.invoke('gestion-inventario', {
      body: { action, id, payload }
    });

    if (error) throw error;
    if (!data.success) throw new Error(data.error);
    return data.data;
  }

  async getCombustibles() {
    return this.callEdgeFunction('get_combustibles');
  }

  async addCombustible(payload: any) {
    return this.callEdgeFunction('add_combustible', null, payload);
  }

  async updateCombustible(id: any, payload: any) {
    return this.callEdgeFunction('update_combustible', id, payload);
  }

  async deleteCombustible(id: any) {
    return this.callEdgeFunction('delete_combustible', id);
  }

  async getMovimientos() {
    return this.callEdgeFunction('get_movimientos');
  }

  async addMovimientoInventario(payload: any) {
    return this.callEdgeFunction('add_movimiento_inventario', null, payload);
  }
}