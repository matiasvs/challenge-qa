# language: es
@auth-users
Característica: Bloque A - Autenticación y Gestión de Sesión en DummyJSON (Auth / Users)
  Como QA Engineer evaluando los endpoints de autenticación de DummyJSON
  Quiero validar login, consulta de usuario autenticado, renovación de token y casos negativos
  Para certificar el ciclo completo de autenticación JWT y manejo de errores

  @auth-users
  Escenario: Autenticar un usuario válido y obtener tokens JWT sin exponer la contraseña
    Dado que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON
    Cuando ejecuto el inicio de sesión en POST "/auth/login" con sus credenciales válidas
    Entonces la respuesta HTTP debe ser 200 en formato JSON dentro del SLA
    Y el cuerpo debe contener accessToken, refreshToken y los datos del usuario sin exponer el campo password

  @auth-users
  Escenario: Consultar el perfil del usuario autenticado usando el Bearer token obtenido en el login
    Dado que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON
    Y realizo login válido obteniendo un accessToken activo
    Cuando consulto GET "/auth/me" en un contexto limpio enviando el header Authorization Bearer
    Entonces la respuesta HTTP debe ser 200 en formato JSON dentro del SLA
    Y los datos del usuario autenticado deben coincidir exactamente con el usuario del login

  @auth-users
  Escenario: Renovar la sesión con refreshToken y reutilizar el nuevo accessToken en /auth/me
    Dado que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON
    Y realizo login válido obteniendo un accessToken y refreshToken activos
    Cuando renuevo la sesión mediante POST "/auth/refresh" con el refreshToken obtenido
    Entonces la respuesta HTTP de refresh debe ser 200 devolviendo nuevos accessToken y refreshToken válidos
    Y al consultar GET "/auth/me" con el accessToken renovado el servicio responde 200 manteniendo la identidad del usuario

  @auth-users
  Escenario: Rechazar el inicio de sesión con credenciales inválidas
    Dado que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON
    Cuando intento iniciar sesión en POST "/auth/login" con una contraseña incorrecta
    Entonces el servicio debe rechazar el login con estado HTTP 400 y mensaje "Invalid credentials" sin emitir tokens

  @auth-users
  Escenario: Rechazar acceso sin token a /auth/me y refresh con token inválido
    Dado que dispongo de un cliente HTTP limpio sin sesión ni cookies
    Cuando consulto GET "/auth/me" sin header de autorización
    Entonces el servicio debe responder con estado HTTP 401 y mensaje "Access Token is required"
    Cuando intento renovar la sesión en POST "/auth/refresh" con un refreshToken inválido
    Entonces el servicio debe responder con estado HTTP 403 y mensaje "Invalid refresh token"

