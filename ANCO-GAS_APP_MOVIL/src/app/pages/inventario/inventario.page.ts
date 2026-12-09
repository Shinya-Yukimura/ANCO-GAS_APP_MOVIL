import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { IonicModule, AlertController, ToastController, ModalController } from '@ionic/angular';
import { InventarioService } from '../../core/services/inventario.service';
import { ProductFormComponent } from '../../core/components/ProductFormComponent/product-form/product-form.component';
import { MovementFormComponent } from '../../core/components/movement-form/movement-form.component';
import { addIcons } from 'ionicons';
import { refreshOutline, eyeOutline, createOutline, trashOutline, addOutline, swapHorizontalOutline } from 'ionicons/icons';

@Component({
  selector: 'app-inventario',
  templateUrl: './inventario.page.html',
  styleUrls: ['./inventario.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule, DatePipe]
})
export class InventarioPage implements OnInit {
  private fb = inject(FormBuilder);
  private inventarioService = inject(InventarioService);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private modalCtrl = inject(ModalController);

  refreshIcon = refreshOutline;
  eyeIcon = eyeOutline;
  createIcon = createOutline;
  trashIcon = trashOutline;
  addIcon = addOutline;
  swapIcon = swapHorizontalOutline;

  combustibles: any[] = [];
  movimientos: any[] = [];
  vistaActual: 'combustibles' | 'movimientos' = 'combustibles';
  
  isModalFormOpen = false;
  isModalDetalleOpen = false;
  modalTitle = '';
  modoEdicion = false;
  detalleSeleccionado: any = null;
  combustibleForm!: FormGroup;

  constructor() {
    addIcons({ refreshOutline, eyeOutline, createOutline, trashOutline, addOutline, swapHorizontalOutline });
    this.initForm();
  }

  ngOnInit() {
    this.loadData();
  }

  initForm() {
    this.combustibleForm = this.fb.group({
      id: [null],
      nombre: ['', [Validators.required]],
      precio_venta: [0, [Validators.required, Validators.min(0)]],
      descripcion: ['']
    });
  }

  async loadData() {
    try {
      this.combustibles = await this.inventarioService.getCombustibles() || [];
      this.movimientos = await this.inventarioService.getMovimientos() || [];
    } catch (err: any) {
      this.showToast('Error al cargar datos: ' + err.message);
    }
  }

  async abrirModalCrear() {
    const modal = await this.modalCtrl.create({
      component: ProductFormComponent,
      componentProps: { producto: null },
      cssClass: 'tech-modal-compact'
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data) {
      this.loadData();
    }
  }

  async abrirModalEditar(combustible: any) {
    const modal = await this.modalCtrl.create({
      component: ProductFormComponent,
      componentProps: { producto: combustible },
      cssClass: 'tech-modal-compact'
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data) {
      this.loadData();
    }
  }

  async abrirModalMovimiento(combustible: any) {
    const modal = await this.modalCtrl.create({
      component: MovementFormComponent,
      componentProps: { combustible: combustible },
      cssClass: 'tech-modal-compact'
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data) {
      this.loadData();
    }
  }

  async guardarCombustible() {
    if (this.combustibleForm.invalid) return;

    const datos = this.combustibleForm.value;
    const payload = {
      nombre: datos.nombre,
      precio_venta: parseFloat(datos.precio_venta),
      descripcion: datos.descripcion
    };

    try {
      if (this.modoEdicion) {
        await this.inventarioService.updateCombustible(datos.id, payload);
        this.showToast('Producto actualizado con éxito');
      } else {
        await this.inventarioService.addCombustible({ ...payload, activo: true });
        this.showToast('Producto registrado con éxito');
      }
      this.isModalFormOpen = false;
      this.loadData();
    } catch (e: any) {
      this.showToast('Error al guardar cambios');
    }
  }

  async eliminarCombustible(id: any) {
    const alert = await this.alertCtrl.create({
      header: '¿Confirmar Baja?',
      message: 'El producto dejará de mostrarse en el inventario activo.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Dar de Baja',
          role: 'destructive',
          handler: async () => {
            try {
              await this.inventarioService.deleteCombustible(id);
              this.showToast('Producto dado de baja');
              this.loadData();
            } catch (e) {
              this.showToast('Error al eliminar');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  verDetalleCompleto(item: any, tipo: 'combustible' | 'movimiento') {
    this.detalleSeleccionado = { ...item, tipoView: tipo };
    this.isModalDetalleOpen = true;
  }

  async showToast(msg: string) {
    const toast = await this.toastCtrl.create({ message: msg, duration: 2000, position: 'bottom' });
    toast.present();
  }
}