import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, AlertController, ToastController } from '@ionic/angular';

import { supabase } from '../../core/services/supabase.service';
import { UserService } from '../../core/services/user.service';
import { UserFormComponent } from '../../core/components/user-form/user-form.component/user-form.component';

@Component({
  selector: 'app-usuarios',
  templateUrl: './usuarios.page.html',
  styleUrls: ['./usuarios.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    UserFormComponent
  ]
})
export class UsuariosPage implements OnInit {

  usuarios: any[] = [];
  usuariosFiltrados: any[] = [];
  rolesDisponibles: any[] = [];

  buscarTexto = '';
  rolSeleccionado = 'todos';
  estadoSeleccionado = 'todos';

  totalUsuarios = 0;
  usuariosActivos = 0;
  supervisores = 0;
  superAdmins = 0;

  modalAbierto = false;
  modoEdicion = false;

  form: any = {
    id: null,
    nombre: '',
    apellidos: '',
    email: '',
    password: '',
    confirmPassword: '',
    rol_id: null,
    turno_asignado: null,
    estado: true
  };

  constructor(
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private userService: UserService
  ) {}

  ngOnInit() {}

  ionViewWillEnter() {
    this.cargarDatos();
  }

  async cargarDatos() {
    try {
      console.log('Cargando usuarios...');
      const respuesta = await this.userService.getUsers();
      console.log('GET USERS RESPONSE:', respuesta);

      if (!respuesta.success) {
        throw new Error(respuesta.error);
      }

      const perfiles = respuesta.data || [];

      const { data: roles, error: rolesError } = await supabase
        .from('roles')
        .select('*')
        .order('nombre');

      if (rolesError) {
        throw rolesError;
      }

      this.rolesDisponibles = roles || [];

      const mapaRoles: any = {};
      this.rolesDisponibles.forEach((rol: any) => {
        mapaRoles[rol.id] = rol.nombre;
      });

      this.usuarios = perfiles.map((usuario: any) => ({
        ...usuario,
        role: mapaRoles[usuario.rol_id] || 'Sin Rol',
        correo: usuario.email || '',
        estado: usuario.estado ?? true
      }));

      console.log('USUARIOS FORMATEADOS:', this.usuarios);

      this.calcularEstadisticas();
      this.aplicarFiltros();

    } catch (error: any) {
      console.error('ERROR CARGANDO USUARIOS:', error);
      await this.mostrarToast(error.message || 'Error cargando usuarios', 'danger');
    }
  }

  calcularEstadisticas() {
    this.totalUsuarios = this.usuarios.length;
    this.usuariosActivos = this.usuarios.filter(u => u.estado).length;
    this.supervisores = this.usuarios.filter(u => u.role === 'Supervisor').length;
    this.superAdmins = this.usuarios.filter(u => u.role === 'SuperAdmin').length;
  }

  aplicarFiltros() {
    const texto = this.buscarTexto.toLowerCase().trim();

    this.usuariosFiltrados = this.usuarios.filter(usuario => {
      const nombreCompleto = `${usuario.nombre || ''} ${usuario.apellidos || ''}`.toLowerCase();
      const correo = (usuario.correo || '').toLowerCase();

      const cumpleBusqueda = nombreCompleto.includes(texto) || correo.includes(texto);
      const cumpleRol = this.rolSeleccionado === 'todos' || usuario.role === this.rolSeleccionado;
      
      const cumpleEstado = this.estadoSeleccionado === 'todos' ||
        (this.estadoSeleccionado === 'activo' && usuario.estado) ||
        (this.estadoSeleccionado === 'inactivo' && !usuario.estado);

      return cumpleBusqueda && cumpleRol && cumpleEstado;
    });
  }

  abrirModalNuevoUsuario() {
    this.modoEdicion = false;
    this.form = {
      id: null,
      nombre: '',
      apellidos: '',
      email: '',
      password: '',
      confirmPassword: '',
      rol_id: null,
      turno_asignado: null,
      estado: true
    };
    this.modalAbierto = true;
  }

  editarUsuario(usuario: any) {
    this.modoEdicion = true;
    this.form = {
      id: usuario.id,
      nombre: usuario.nombre,
      apellidos: usuario.apellidos,
      email: usuario.correo,
      password: '',
      confirmPassword: '',
      rol_id: usuario.rol_id,
      turno_asignado: usuario.turno_asignado,
      estado: usuario.estado
    };
    this.modalAbierto = true;
  }

  cerrarModal() {
    this.modalAbierto = false;
  }

 async guardarUsuario(datosUsuario: any) {
  try {
    let resultado: any;

    const payload = {
      ...datosUsuario,
      email: datosUsuario.email ? datosUsuario.email.trim().toLowerCase().replace('ñ', 'n') : '',
      rol_id: datosUsuario.rol_id && datosUsuario.rol_id !== '' ? datosUsuario.rol_id : null,
      turno_asignado: datosUsuario.turno_asignado && datosUsuario.turno_asignado !== '' ? datosUsuario.turno_asignado : null
    };

    if (!this.modoEdicion) {
      delete payload.id;
    }

    if (this.modoEdicion) {
      resultado = await this.userService.updateUser(payload);
    } else {
      resultado = await this.userService.createUser(payload);
    }

    if (!resultado.success) {
      throw new Error(resultado.error);
    }

    await this.mostrarToast(
      this.modoEdicion ? 'Usuario actualizado con éxito' : 'Usuario creado con éxito',
      'success'
    );

    this.modalAbierto = false;
    await this.cargarDatos(); 
  } catch (error: any) {
    console.error('ERROR AL GUARDAR:', error);
    await this.mostrarToast(error.message || 'Error guardando usuario', 'danger');
  }
}

  async confirmarEliminar(usuario: any) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar Usuario',
      message: `¿Estás completamente seguro de eliminar a ${usuario.nombre} ${usuario.apellidos}? Esta acción no se puede deshacer.`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            try {
              const resultado = await this.userService.deleteUser(usuario.id);

              if (!resultado.success) {
                throw new Error(resultado.error);
              }

              await this.mostrarToast('Usuario eliminado con éxito', 'success');
              await this.cargarDatos();

            } catch (error: any) {
              console.error('ERROR AL ELIMINAR:', error);
              await this.mostrarToast(error.message || 'Error eliminando usuario', 'danger');
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async mostrarToast(message: string, color: 'success' | 'danger') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2500,
      color,
      position: 'top'
    });
    await toast.present();
  }
}