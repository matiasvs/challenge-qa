# language: es
@web @sedes
Característica: Directorio y buscador público de sedes de SportClub
  Como visitante que busca una sede cercana en /sedes/
  Quiero filtrar por categoría de plan y zona geográfica
  Para encontrar sedes disponibles y verificar la respuesta real del servicio de sedes

  @smoke
  Escenario: Filtrar el directorio por categoría Total y zona Palermo verificando la API real
    Dado que abro la landing pública de SportClub
    Cuando navego al directorio público de sedes desde el menú principal
    Y selecciono la categoría "Total" en el filtro de sedes
    Y busco sedes con el texto "Palermo" capturando la respuesta de la API
    Entonces la API pública de sedes debe responder con estado HTTP 200 y al menos 1 resultado
    Y debo visualizar la sede "SportClub Hípico Alemán" apuntando al slug "hipico-aleman"

  Escenario: Consultar una búsqueda sin coincidencias validando total cero en la API
    Dado que ingreso directamente al directorio público de sedes
    Cuando busco sedes con el texto "zzzz_inexistente_999" capturando la respuesta de la API
    Entonces la API pública de sedes debe responder con estado HTTP 200 y 0 resultados
    Y debe permanecer visible el botón para limpiar filtros

