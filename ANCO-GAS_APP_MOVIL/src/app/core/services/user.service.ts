import { Injectable } from '@angular/core';
import { supabase } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  async getUsers() {

    try {

      const session = await supabase.auth.getSession();

      console.log(
        'TOKEN:',
        session.data.session?.access_token
      );

      const { data, error } =
        await supabase.functions.invoke('get-users');

      console.log('GET USERS RESPONSE:', data);

      if (error) throw error;

      return {
        success: true,
        data
      };

    } catch (error: any) {

      console.error('GET USERS ERROR:', error);

      return {
        success: false,
        error: error.message || 'Error getting users'
      };

    }
  }

 async createUser(payload: any) {
  try {
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;

    if (!token) {
      throw new Error('No existe una sesión activa.');
    }

    const { data, error } = await supabase.functions.invoke(
      'create-user',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: payload
      }
    );

    console.log('CREATE USER DATA:', data);
    console.log('CREATE USER ERROR:', error);

    if (error) {
      console.error('ERROR COMPLETO:', error);
      console.error('MENSAJE:', error.message);
      console.error('CONTEXTO:', error.context);

    if (error.context && typeof error.context.json === 'function') {
      try {
        const response = await error.context.json();
        console.error('RESPUESTA EDGE FUNCTION:', response);

        return {
          success: false,
          error: response.error || error.message,
          details: response
        };
      } catch (e) {
        console.error('No se pudo leer la respuesta de la función:', e);
      }
    }

      throw error;
    }

    return {
      success: true,
      data
    };

  } catch (error: any) {
    console.error('CREATE USER ERROR EN SERVICIO:', error);

    return {
      success: false,
      error: error.message || 'Error creating user',
      details: error
    };
  }
}

  async updateUser(payload: any) {

    try {

      const { data, error } =
        await supabase.functions.invoke(
          'update-user',
          {
            body: payload
          }
        );

      if (error) throw error;

      return {
        success: true,
        data
      };

    } catch (error: any) {

      return {
        success: false,
        error: error.message || 'Error updating user'
      };

    }
  }

  async deleteUser(id: string) {

    try {

      const { data, error } =
        await supabase.functions.invoke(
          'delete-user',
          {
            body: { id }
          }
        );

      if (error) throw error;

      return {
        success: true,
        data
      };

    } catch (error: any) {

      return {
        success: false,
        error: error.message || 'Error deleting user'
      };

    }
  }
}