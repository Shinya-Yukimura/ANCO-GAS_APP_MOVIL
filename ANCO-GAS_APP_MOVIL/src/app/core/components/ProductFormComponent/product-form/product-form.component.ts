import { Component, OnInit, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { IonicModule, ModalController, ToastController } from '@ionic/angular';
import { InventarioService } from '../../../services/inventario.service';

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule]
})
export class ProductFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private inventarioService = inject(InventarioService);

  @Input() producto: any = null; 

  productForm!: FormGroup;
  modoEdicion = false;

  ngOnInit() {
    this.modoEdicion = !!this.producto;
    this.initForm();
  }

  initForm() {
      this.productForm = this.fb.group({
        codigo: [this.producto?.codigo || '', [Validators.required, Validators.maxLength(10)]],
        nombre: [this.producto?.nombre || '', [Validators.required]],
        tipo: [this.producto?.tipo || 'Gasolina', [Validators.required]],
        octanaje: [this.producto?.octanaje || null],
        unidad_medida: [this.producto?.unidad_medida || 'Galones', [Validators.required]],
        stock_actual: [this.producto?.stock_actual ? parseFloat(this.producto.stock_actual) : 0, [Validators.required, Validators.min(0)]],
        stock_minimo: [this.producto?.stock_minimo ? parseFloat(this.producto.stock_minimo) : 0, [Validators.required, Validators.min(0)]],
        precio_compra: [this.producto?.precio_compra ? parseFloat(this.producto.precio_compra) : 0, [Validators.required, Validators.min(0)]],
        precio_venta: [this.producto?.precio_venta ? parseFloat(this.producto.precio_venta) : 0, [Validators.required, Validators.min(0)]],
      });

      if (this.modoEdicion) {
        this.productForm.get('codigo')?.disable();
        this.productForm.get('stock_actual')?.disable();
      }
    }

  cambiarTipo(event: any) {
    const tipoSeleccionado = event.detail.value;
    const octanajeControl = this.productForm.get('octanaje');
    if (tipoSeleccionado === 'Diésel') {
      octanajeControl?.setValue(null);
    }
  }

async guardar() {
    if (this.productForm.invalid) return;

    const formValues = this.productForm.getRawValue();
    
    const payload: any = {
      codigo: formValues.codigo,
      nombre: formValues.nombre,
      tipo: formValues.tipo,
      octanaje: formValues.tipo === 'Diésel' ? null : (formValues.octanaje ? parseInt(formValues.octanaje, 10) : null),
      unidad_medida: formValues.unidad_medida,
      stock_actual: Number(formValues.stock_actual),
      stock_minimo: Number(formValues.stock_minimo),
      precio_compra: Number(formValues.precio_compra),
      precio_venta: Number(formValues.precio_venta),
      activo: this.modoEdicion ? this.producto.activo : true
    };

    try {
      if (this.modoEdicion) {
        await this.inventarioService.updateCombustible(this.producto.id, payload);
        this.showToast('Producto actualizado correctamente');
      } else {
        await this.inventarioService.addCombustible(payload);
        this.showToast('Producto registrado correctamente');
      }
      this.modalCtrl.dismiss(true);
    } catch (error: any) {
      console.error('Detalle completo del error del servidor:', error);
      this.showToast('Error al guardar en el servidor');
    }
  }

  cerrar() {
    this.modalCtrl.dismiss(false);
  }

  async showToast(msg: string) {
    const toast = await this.toastCtrl.create({ message: msg, duration: 2000, position: 'bottom' });
    toast.present();
  }
}