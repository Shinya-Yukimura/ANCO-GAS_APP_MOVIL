import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  refreshOutline,
  addOutline,
  receiptOutline
} from 'ionicons/icons';

import { supabase } from '../../core/services/supabase.service';
import { VentaFormComponent } from '../../core/components/venta-form/venta-form.component';

@Component({
  selector: 'app-ventas',
  templateUrl: './ventas.page.html',
  styleUrls: ['./ventas.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class VentasPage implements OnInit {

  private modalCtrl = inject(ModalController);

  listaVentas: any[] = [];
  cargando = false;

  constructor() {
    addIcons({
      refreshOutline,
      addOutline,
      receiptOutline
    });
  }

  ngOnInit(): void {
    this.cargarHistorialVentas();
  }

  async cargarHistorialVentas(): Promise<void> {

    this.cargando = true;

    try {

      const { data, error } = await supabase
        .from('ventas')
        .select(`
          *,
          ventas_detalle(
            *,
            combustibles(*)
          )
        `)
        .order('fecha', { ascending: false });

      console.log('================================');
      console.log('ERROR');
      console.log(error);
      console.log('================================');

      console.log('================================');
      console.log('DATA ORIGINAL');
      console.log(JSON.stringify(data, null, 2));
      console.log('================================');

      if (error) {
        throw error;
      }

      this.listaVentas = (data ?? []).map((venta: any) => ({

        id: venta.id,
        correlativo: venta.correlativo,
        subtotal: Number(venta.subtotal ?? 0),
        igv: Number(venta.igv ?? 0),
        total: Number(venta.total ?? 0),
        metodo_pago: venta.metodo_pago,
        estado: venta.estado,
        fecha: venta.fecha,

        ventas_detalle: (venta.ventas_detalle ?? []).map((detalle: any) => ({
          id: detalle.id,
          cantidad: Number(detalle.cantidad ?? 0),
          precio_unitario: Number(detalle.precio_unitario ?? 0),
          subtotal: Number(detalle.subtotal ?? 0),
          combustibles: {
            nombre: detalle.combustibles?.nombre ?? ''
          }
        }))

      }));

      console.log('================================');
      console.log('DATA FINAL');
      console.log(JSON.stringify(this.listaVentas, null, 2));
      console.log('================================');

    } catch (err) {

      console.error('ERROR GENERAL');
      console.error(err);

      this.listaVentas = [];

    } finally {

      this.cargando = false;

    }
  }

  async abrirFormularioVenta(): Promise<void> {

    const modal = await this.modalCtrl.create({
      component: VentaFormComponent,
      cssClass: 'modal-venta-tech'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      await this.cargarHistorialVentas();
    }
  }

}