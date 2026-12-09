import { Component, OnInit, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { IonicModule, ModalController, ToastController } from '@ionic/angular';
import { InventarioService } from '../../services/inventario.service';
import { AuthService } from '../../services/auth.service';
import { supabase } from '../../services/supabase.service';

@Component({
  selector: 'app-movement-form',
  templateUrl: './movement-form.component.html',
  styleUrls: ['./movement-form.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule]
})
export class MovementFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private inventarioService = inject(InventarioService);
  private authService = inject(AuthService);

  @Input() combustible: any;

  movementForm!: FormGroup;

  ngOnInit() {
    this.initForm();
  }

  initForm() {
    this.movementForm = this.fb.group({
      tipo: ['INGRESO', [Validators.required]],
      cantidad: [0, [Validators.required, Validators.min(0.01)]],
      precio_unitario: [this.combustible?.precio_compra ? parseFloat(this.combustible.precio_compra) : 0, [Validators.min(0)]],
      motivo: ['COMPRA', [Validators.required]],
      observacion: [''],
      turno: ['TURNO_1', [Validators.required]]
    });
  }

async guardar() {
  if (this.movementForm.invalid) return;

  const formValues = this.movementForm.value;
  const cant = parseFloat(formValues.cantidad);
  const precio = parseFloat(formValues.precio_unitario || 0);

  try {
    const { data: { user } } = await supabase.auth.getUser();
    const usuarioActivoId = user?.id || null;

    const payload: any = {
      combustible_id: this.combustible.id,
      tipo: formValues.tipo,
      cantidad: formValues.tipo === 'SALIDA' ? -cant : cant,
      precio_unitario: precio,
      total: cant * precio,
      motivo: formValues.motivo,
      observacion: formValues.observacion || null,
      turno: formValues.turno,
      usuario_id: usuarioActivoId
    };

    await this.inventarioService.addMovimientoInventario(payload);
    this.showToast('Movimiento registrado con éxito');
    this.modalCtrl.dismiss(true);
  } catch (error: any) {
    console.error(error);
    this.showToast('Error al procesar el movimiento');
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