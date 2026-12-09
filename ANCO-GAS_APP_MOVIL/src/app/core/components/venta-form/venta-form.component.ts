import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonicModule, ModalController } from '@ionic/angular';
import { supabase } from '../../services/supabase.service';

@Component({
  selector: 'app-venta-form',
  templateUrl: './venta-form.component.html',
  styleUrls: ['./venta-form.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IonicModule]
})
export class VentaFormComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  private fb = inject(FormBuilder);

  pasoActual: number = 1; // 1: Cabecera, 2: Despacho
  listaCombustibles: any[] = [];
  ventaForm!: FormGroup;

  // Totales reactivos para la UI
  subtotal: number = 0;
  igv: number = 0;
  total: number = 0;

  ngOnInit() {
    this.initForm();
    this.cargarCombustiblesDesdeInventario();
    this.escucharCambiosCalculo();
  }

  initForm() {
    this.ventaForm = this.fb.group({
      // Paso 1: Cabecera
      surtidor: ['S-01', Validators.required],
      placa: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{3}-?[A-Za-z0-9]{3}$/)]],
      metodoPago: ['Efectivo', Validators.required],
      
      // Paso 2: Despacho
      combustibleId: ['', Validators.required],
      cantidad: [0, [Validators.required, Validators.min(0.01)]],
      precioUnitario: [0, [Validators.required, Validators.min(0.01)]]
    });
  }

  async cargarCombustiblesDesdeInventario() {
    try {
      // 🛠️ CORREGIDO: Se removió 'nombre_comercial' que hacía crashearla consulta
      const { data, error } = await supabase
        .from('combustibles')
        .select('id, nombre, precio_venta') 
        .eq('activo', true);

      if (error) throw error;
      this.listaCombustibles = data || [];
    } catch (err: any) {
      console.error('Error al mapear combustibles:', err.message || err);
    }
  }

  escucharCambiosCalculo() {
    this.ventaForm.valueChanges.subscribe(valores => {
      const cantidad = valores.cantidad || 0;
      const precio = valores.precioUnitario || 0;

      this.total = parseFloat((cantidad * precio).toFixed(2));
      this.subtotal = parseFloat((this.total / 1.18).toFixed(2));
      this.igv = parseFloat((this.total - this.subtotal).toFixed(2));
    });
  }

  onCombustibleChange() {
    const idSeleccionado = this.ventaForm.get('combustibleId')?.value;
    const producto = this.listaCombustibles.find(c => c.id === idSeleccionado);
    if (producto) {
      // Auto-inyecta el precio de venta registrado (ej: 16.5) en el control reactivo
      this.ventaForm.patchValue({
        precioUnitario: producto.precio_venta || 0
      });
    }
  }

  avanzar() {
    if (this.pasoActual === 1) {
      this.pasoActual = 2;
    }
  }

  cambiarPaso(paso: number) {
    this.pasoActual = paso;
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }

  procesarDespachoFinal() {
    if (this.ventaForm.invalid) return;

    const valores = this.ventaForm.value;

    const payloadCompuesto = {
      venta: {
        surtidor: valores.surtidor,
        placa: valores.placa?.toUpperCase(),
        metodo_pago: valores.metodoPago,
        total: this.total
      },
      detalle: {
        combustible_id: valores.combustibleId,
        cantidad: valores.cantidad,
        precio_unitario: valores.precioUnitario
      }
    };

    this.modalCtrl.dismiss(payloadCompuesto);
  }
}