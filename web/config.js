/* =====================================================================
   Configuración de conexión a la base de datos (Supabase)

   Copia estos dos valores desde tu proyecto de Supabase:
   botón "Connect" o Project Settings > API.
     - supabaseUrl:     la URL del proyecto (termina en .supabase.co)
     - supabaseAnonKey: la clave pública "anon" o "publishable"

   La clave pública puede estar aquí sin riesgo: la seguridad la dan las
   reglas de la base de datos (esquema.sql). NUNCA pongas aquí la clave
   "service_role" o "secret".

   Si dejas los valores vacíos, la app funciona en modo local: los datos
   se guardan solo en el dispositivo, sin usuarios ni sincronización.
   ===================================================================== */
window.ALGARROBAL_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
