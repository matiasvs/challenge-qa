# language: es
@web @navegacion
Característica: Navegación principal y manejo de rutas inexistentes (404)
  Como visitante de la landing pública de SportClub
  Quiero navegar entre secciones públicas y recuperarme ante URLs inexistentes
  Para garantizar continuidad de navegación y retorno seguro al inicio

  @smoke
  Escenario: Verificar carga HTTP 200 de la Home pública y barra de navegación principal
    Dado que abro la landing pública de SportClub
    Entonces el documento principal de la Home debe responder con estado HTTP 200
    Y la barra de navegación principal debe mostrar enlaces activos incluyendo "Conocé las sedes"

  Escenario: Mostrar pantalla de página no encontrada ante URL inexistente y retornar al inicio
    Dado que navego a la ruta pública inexistente "/pagina-inexistente-qa-404"
    Entonces debo visualizar el mensaje de error de página no encontrada
    Cuando presiono el botón para volver al inicio de SportClub
    Entonces debo regresar a la landing principal de SportClub

