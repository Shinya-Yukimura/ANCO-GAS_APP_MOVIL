import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { IonicModule } from '@ionic/angular';

import { addIcons } from 'ionicons';
import { eyeOutline, eyeOffOutline, personAddOutline, saveOutline } from 'ionicons/icons';

interface UserFormModel {
  id?: string | null;
  nombre?: string;
  apellidos?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  rol_id?: string | null;
  turno_asignado?: string | null;
}

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.scss']
})
export class UserFormComponent {

  @Input() isOpen = false;
  @Input() modoEdicion = false;
  @Input() roles: any[] = [];

  @Input() form: UserFormModel = {
    nombre: '',
    apellidos: '',
    email: '',
    password: '',
    confirmPassword: '',
    rol_id: null,
    turno_asignado: null
  };

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  public verPassword = false;

  constructor() {
    addIcons({
      'eye-outline': eyeOutline,
      'eye-off-outline': eyeOffOutline,
      'person-add-outline': personAddOutline,
      'save-outline': saveOutline
    });
  }

  cerrar() {
    this.verPassword = false;
    this.close.emit();
  }

  formularioValido(): boolean {
    const camposBasicosValidos = !!(this.form?.nombre?.trim() && this.form?.email?.trim() && this.form?.rol_id);

    if (this.modoEdicion) {
      return camposBasicosValidos;
    } else {
      const passwordValido = !!(this.form?.password && this.form.password.length >= 6);
      const coinciden = this.form?.password === this.form?.confirmPassword;
      
      return camposBasicosValidos && passwordValido && coinciden;
    }
  }

  confirmarGuardar() {
    if (!this.formularioValido()) return;

    const datosFinales = {
      ...this.form,
      nombre: this.form.nombre?.trim(),
      apellidos: this.form.apellidos?.trim() || null,
      email: this.form.email?.trim().toLowerCase(),
      turno_asignado: this.form.turno_asignado || null,
      rol_id: this.form.rol_id || null
    };

    delete datosFinales.confirmPassword;

    this.save.emit(datosFinales);
    this.verPassword = false;
  }
}