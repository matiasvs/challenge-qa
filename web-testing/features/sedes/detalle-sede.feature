# language: es
@web @sedes
Característica: Ficha pública de detalle de sede
  Como visitante interesado en una sede específica de SportClub
  Quiero ingresar a su ficha individual por slug
  Para consultar su categoría, dirección, servicios, actividades y ubicación en mapa

  @smoke
  Escenario: Acceder desde el buscador a la ficha de SportClub Hípico Alemán y validar su contenido
    Dado que ingreso directamente al directorio público de sedes
    Cuando selecciono la categoría "Total" en el filtro de sedes
    Y busco sedes con el texto "Palermo" capturando la respuesta de la API
    Y abro la ficha de la sede "SportClub Hípico Alemán" con slug "hipico-aleman"
    Entonces la ficha debe mostrar el título "SPORTCLUB HÍPICO ALEMÁN", la categoría "Total" y la dirección "Av Cnel Manuel Dorrego 4045"
    Y deben estar visibles las secciones Servicios, Actividades, Información del Club y el mapa embebido

